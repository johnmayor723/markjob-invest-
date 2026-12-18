import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/db";
import { hashPassword } from "../src/lib/tokens";

const app = createApp();
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const t: Record<string, string> = {};
const id: Record<string, string> = {};
let unitA = "";
let unitB = "";
let planId = "";

async function user(key: string, role: "ADMIN" | "MANAGER" | "STAFF" | "MARKETER", seller?: "STAFF" | "INDEPENDENT") {
  const u = await prisma.user.create({
    data: {
      email: `${key}@appr.test`, phone: "0800", firstName: key, lastName: "Test", role, kycStatus: "APPROVED", referralCode: `AP${key.toUpperCase()}`, passwordHash: await hashPassword("Password123"),
      ...(seller ? { sellerProfile: { create: { type: seller, code: `MJT-${key.toUpperCase()}`, commissionRate: seller === "INDEPENDENT" ? 10 : 0, status: "ACTIVE" } } } : {}),
    },
  });
  id[key] = u.id;
  t[key] = (await request(app).post("/v1/auth/login").send({ email: u.email, password: "Password123" })).body.accessToken;
}
const send = (who: string, body: Record<string, unknown>) => request(app).post("/v1/requests").set(auth(t[who])).send(body);
const decide = (who: string, rid: string, action: string, note?: string) => request(app).post(`/v1/admin/approvals/${rid}/decide`).set(auth(t[who])).send({ action, note });
const md = (rid: string, action: string, note?: string) => request(app).post(`/v1/admin/approvals/${rid}/md`).set(auth(t.md)).send({ action, note });

beforeAll(async () => {
  const e = await prisma.estate.create({ data: { slug: "appr-estate", name: "Approvals Estate", location: "Lagos", summary: "s", description: "d", status: "OFF_PLAN" } });
  const pt = await prisma.propertyType.create({ data: { estateId: e.id, slug: "flat", name: "3-bed flat", kind: "APARTMENT", price: null } });
  planId = (await prisma.paymentPlan.create({ data: { estateId: e.id, name: "12 months", months: 12, depositPercent: 30, markupPercent: 0 } })).id;
  const at = await prisma.assetType.create({ data: { estateId: e.id, code: "FL", name: "Block of flats", propertyTypeId: pt.id, blockSuffix: "Block", unitWord: "Flat", unitsPerBlock: 2, gfaPerBlock: 1320, costPerSqm: 100000 } });
  const b = await prisma.block.create({ data: { estateId: e.id, assetTypeId: at.id, name: "Harmony", code: "FL-01", units: { create: [{ estateId: e.id, number: 1 }, { estateId: e.id, number: 2 }] } }, include: { units: true } });
  [unitA, unitB] = b.units.sort((x, y) => x.number - y.number).map((u) => u.id);
  await user("md", "ADMIN");
  await user("mgr", "MANAGER", "STAFF");
  await user("staff", "STAFF", "STAFF");
  await user("mkt", "MARKETER", "INDEPENDENT");
});

describe("asset register", () => {
  it("shows every dashboard the register, with build costs only for the back office", async () => {
    const m = await request(app).get("/v1/assets").set(auth(t.mkt));
    const type = m.body.types.find((x: { code: string }) => x.code === "FL" && m.body.estate.name === "Approvals Estate") ?? m.body.types[0];
    expect(type.costPerUnit).toBeUndefined();
    const s = await request(app).get("/v1/assets").set(auth(t.staff));
    expect(s.body.types[0].costPerUnit).toBeGreaterThan(0);
    const unit = await request(app).get(`/v1/assets/units/${unitA}`).set(auth(t.mkt));
    expect(unit.body.unit.label).toBe("Harmony Block – Flat 1");
  });

  it("lets only the MD change a status directly", async () => {
    expect((await request(app).patch(`/v1/assets/units/${unitB}`).set(auth(t.mgr)).send({ status: "NOT_RELEASED", note: "Held back" })).status).toBe(403);
    expect((await request(app).patch(`/v1/assets/units/${unitB}`).set(auth(t.md)).send({ status: "NOT_RELEASED", note: "Held back" })).status).toBe(200);
    expect((await request(app).patch(`/v1/assets/units/${unitB}`).set(auth(t.md)).send({ status: "AVAILABLE", note: "Released" })).status).toBe(200);
  });
});

describe("request → manager approval → MD review", () => {
  let clientId = "";
  let saleReq = "";
  let payReq = "";

  it("adds a client only after a manager approves", async () => {
    const r = await send("mkt", { type: "NEW_CLIENT", firstName: "Bisi", lastName: "Client", email: "bisi@appr.test", phone: "08011112222" });
    expect(r.status).toBe(201);
    expect(await prisma.user.findUnique({ where: { email: "bisi@appr.test" } })).toBeNull();
    expect((await decide("mkt", r.body.id, "APPROVE")).status).toBe(403);
    expect((await decide("staff", r.body.id, "APPROVE")).status).toBe(403);
    const ok = await decide("mgr", r.body.id, "APPROVE");
    expect(ok.status).toBe(200);
    expect(ok.body.setPasswordLink).toContain("reset-password");
    const c = await prisma.user.findUniqueOrThrow({ where: { email: "bisi@appr.test" } });
    expect(c.assignedSellerId).toBe(id.mkt);
    clientId = c.id;
    const n = await request(app).get("/v1/notifications").set(auth(t.md));
    expect(n.body.notifications[0].title).toContain("Approved by manager: New client: Bisi Client");
    expect(n.body.notifications[0].link).toBe(`/admin/approvals/${r.body.id}`);
  });

  it("records a sale after a query and resubmission", async () => {
    const bad = await send("mkt", { type: "NEW_SALE", clientId, target: "UNIT", unitId: unitA, planId });
    expect(bad.status).toBe(422); // agreed price needed for building units
    const r = await send("mkt", { type: "NEW_SALE", clientId, target: "UNIT", unitId: unitA, planId, agreedPrice: 40000000 });
    saleReq = r.body.id;
    expect((await decide("mgr", saleReq, "QUERY")).status).toBe(422); // a query needs a note
    expect((await decide("mgr", saleReq, "QUERY", "Confirm the price with the client")).status).toBe(200);
    const mine = await request(app).get(`/v1/requests/${saleReq}`).set(auth(t.mkt));
    expect(mine.body.request.status).toBe("QUERIED");
    expect((await request(app).put(`/v1/requests/${saleReq}`).set(auth(t.mkt)).send({ clientId, target: "UNIT", unitId: unitA, planId, agreedPrice: 42000000, note: "Client confirmed 42m" })).status).toBe(200);
    expect((await decide("mgr", saleReq, "APPROVE")).status).toBe(200);
    const h = await prisma.holding.findFirstOrThrow({ where: { unitId: unitA } });
    expect(h).toMatchObject({ source: "OFFICE", soldById: id.mkt, purchasePrice: 42000000, unitLabel: "Approvals Estate · Harmony Block – Flat 1" });
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: unitA } })).status).toBe("RESERVED");
  });

  it("refuses a second sale of the same unit at approval time", async () => {
    const other = await prisma.user.create({ data: { email: "other@appr.test", phone: "0", firstName: "O", lastName: "C", referralCode: "APOTHER", passwordHash: "x", assignedSellerId: id.staff } });
    expect((await send("staff", { type: "NEW_SALE", clientId: other.id, target: "UNIT", unitId: unitA, planId, agreedPrice: 1 })).status).toBe(409);
  });

  it("confirms a payment, sells the unit and earns commission", async () => {
    const h = await prisma.holding.findFirstOrThrow({ where: { unitId: unitA }, include: { instalments: true } });
    const deposit = h.instalments.find((i) => i.seq === 0)!.amount;
    const noProof = await send("mkt", { type: "PAYMENT", holdingId: h.id, amount: deposit, paidOn: "2026-12-01", method: "BANK_TRANSFER" });
    expect(noProof.status).toBe(422);
    const r = await request(app).post("/v1/requests").set(auth(t.mkt))
      .field("type", "PAYMENT").field("holdingId", h.id).field("amount", String(deposit)).field("paidOn", "2026-12-01").field("method", "BANK_TRANSFER").field("bankReference", "GTB-123")
      .attach("proof", Buffer.from("%PDF-1.4\n"), { filename: "proof.pdf", contentType: "application/pdf" });
    expect(r.status).toBe(201);
    payReq = r.body.id;
    expect((await decide("mgr", payReq, "APPROVE")).status).toBe(200);
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: unitA } })).status).toBe("SOLD");
    const c = await prisma.commission.findFirstOrThrow({ where: { holdingId: h.id } });
    expect(c.amount).toBe(Math.round(deposit * 0.1));
    const sum = await request(app).get("/v1/admin/approvals/summary").set(auth(t.md));
    expect(sum.body.unreviewed).toBeGreaterThanOrEqual(3);
    expect((await md(payReq, "REVIEW")).status).toBe(200);
  });

  it("lets the MD query and then reverse a payment and the sale", async () => {
    expect((await md(saleReq, "QUERY", "Why below list price?")).status).toBe(200);
    expect((await request(app).post(`/v1/requests/${saleReq}/comment`).set(auth(t.mkt)).send({ body: "Bulk buyer discount agreed" })).status).toBe(200);
    // A sale with confirmed payments can't be reversed before its payments
    expect((await md(saleReq, "REVERSE", "Duplicate")).status).toBe(400);
    expect((await md(payReq, "REVERSE", "Transfer bounced")).status).toBe(200);
    const h = await prisma.holding.findFirstOrThrow({ where: { unitId: unitA } });
    expect(h).toMatchObject({ amountPaid: 0, status: "PENDING_DEPOSIT" });
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: unitA } })).status).toBe("RESERVED");
    expect((await prisma.commission.findFirstOrThrow({ where: { holdingId: h.id } })).status).toBe("VOID");
    expect((await md(saleReq, "REVERSE", "Client withdrew")).status).toBe(200);
    expect((await prisma.holding.findUniqueOrThrow({ where: { id: h.id } })).status).toBe("CANCELLED");
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: unitA } })).status).toBe("AVAILABLE");
    const n = await request(app).get("/v1/notifications").set(auth(t.mkt));
    expect(n.body.notifications.some((x: { title: string; link: string }) => x.title.startsWith("Reversed by the MD") && x.link.startsWith("/agent/requests/"))).toBe(true);
  });

  it("sends status changes to the MD after the manager", async () => {
    const r = await send("staff", { type: "STATUS_CHANGE", target: "UNIT", unitId: unitB, toStatus: "NOT_RELEASED", reason: "Kept for the company" });
    expect((await decide("mgr", r.body.id, "APPROVE")).body.status).toBe("AWAITING_MD");
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: unitB } })).status).toBe("AVAILABLE");
    expect((await md(r.body.id, "APPROVE")).body.status).toBe("APPROVED");
    expect((await prisma.unit.findUniqueOrThrow({ where: { id: unitB } })).status).toBe("NOT_RELEASED");
  });

  it("stops a manager approving their own request", async () => {
    const r = await send("mgr", { type: "NEW_CLIENT", firstName: "Own", lastName: "Req", email: "own@appr.test", phone: "08011112223" });
    expect((await decide("mgr", r.body.id, "APPROVE")).status).toBe(403);
    expect((await decide("md", r.body.id, "APPROVE")).status).toBe(200);
  });

  it("closes a reversed client's account", async () => {
    const r = await send("mkt", { type: "NEW_CLIENT", firstName: "Gone", lastName: "Soon", email: "gone@appr.test", phone: "08011112224" });
    await decide("mgr", r.body.id, "APPROVE");
    expect((await md(r.body.id, "REVERSE", "Duplicate of an existing client")).status).toBe(200);
    const u = await prisma.user.findUniqueOrThrow({ where: { email: "gone@appr.test" } });
    expect(u.disabledAt).not.toBeNull();
  });

  it("shows the MD every sale", async () => {
    const r = await request(app).get("/v1/admin/sales").set(auth(t.md));
    expect(r.status).toBe(200);
    expect(r.body.sales.some((s: { source: string }) => s.source === "OFFICE")).toBe(true);
    expect((await request(app).get("/v1/admin/sales").set(auth(t.staff))).status).toBe(403);
  });
});

describe("mobile app support", () => {
  it("verifies a phone number with a one-time code", async () => {
    const reg = await request(app).post("/v1/auth/register").send({ firstName: "Phone", lastName: "User", email: "phone@appr.test", phone: "08012340000", password: "Password123" });
    const tok = reg.body.accessToken;
    expect(reg.body.user.phoneVerified).toBe(false);
    const sent = await request(app).post("/v1/auth/phone/send").set(auth(tok));
    expect(sent.status).toBe(200);
    expect((await request(app).post("/v1/auth/phone/send").set(auth(tok))).status).toBe(429);
    expect((await request(app).post("/v1/auth/phone/verify").set(auth(tok)).send({ code: sent.body.code === "000000" ? "111111" : "000000" })).status).toBe(422);
    expect((await request(app).post("/v1/auth/phone/verify").set(auth(tok)).send({ code: sent.body.code })).status).toBe(200);
    expect((await request(app).get("/v1/auth/me").set(auth(tok))).body.user.phoneVerified).toBe(true);
  });

  it("lists units for sale without owners or costs", async () => {
    await prisma.estate.update({ where: { slug: "appr-estate" }, data: { published: true } });
    const r = await request(app).get("/v1/estates/appr-estate/units");
    expect(r.status).toBe(200);
    const unit = r.body.types[0].blocks[0].units[0];
    expect(unit.label).toBe("Harmony Block – Flat 1");
    expect(JSON.stringify(r.body)).not.toContain("costPerSqm");
  });
});
