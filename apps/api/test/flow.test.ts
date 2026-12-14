import request from "supertest";
import crypto from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/db";
import { hashPassword } from "../src/lib/tokens";

const app = createApp();
let estateId = "";
let landId = "";
let planId = "";
let plots: { id: string; sizeSqm: number }[] = [];
let adminToken = "";

async function register(email: string, extra: Record<string, string> = {}) {
  const r = await request(app).post("/v1/auth/register").send({ firstName: "Test", lastName: "User", email, phone: "08011112222", password: "Password123", ...extra });
  expect(r.status).toBe(201);
  return r.body as { accessToken: string; refreshToken: string; user: { id: string; referralCode: string } };
}
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  const e = await prisma.estate.create({ data: { slug: "test-estate", name: "Test Estate", location: "Lagos", summary: "s", description: "d", status: "OFF_PLAN" } });
  estateId = e.id;
  landId = (await prisma.propertyType.create({ data: { estateId, slug: "plot", name: "Plot", kind: "LAND", price: 10000 } })).id;
  planId = (await prisma.paymentPlan.create({ data: { estateId, name: "12 months", months: 12, depositPercent: 30, markupPercent: 10 } })).id;
  await prisma.plot.createMany({ data: [1, 2, 3, 4].map((n) => ({ estateId, number: n, sizeSqm: 500 })) });
  plots = await prisma.plot.findMany({ where: { estateId }, orderBy: { number: "asc" } });
  await prisma.user.create({ data: { email: "admin@test.ng", phone: "0800", firstName: "A", lastName: "D", role: "ADMIN", kycStatus: "APPROVED", referralCode: "ADMIN1", passwordHash: await hashPassword("AdminPass123") } });
  adminToken = (await request(app).post("/v1/auth/login").send({ email: "admin@test.ng", password: "AdminPass123" })).body.accessToken;
});

describe("auth", () => {
  it("rejects bad input and duplicate emails", async () => {
    const bad = await request(app).post("/v1/auth/register").send({ email: "nope" });
    expect(bad.status).toBe(422);
    await register("dup@test.ng");
    const again = await request(app).post("/v1/auth/register").send({ firstName: "a", lastName: "b", email: "DUP@test.ng", phone: "08011112222", password: "Password123" });
    expect(again.status).toBe(409);
  });

  it("rotates refresh tokens and revokes all sessions when an old one is reused", async () => {
    const s = await register("rotate@test.ng");
    const r1 = await request(app).post("/v1/auth/refresh").send({ refreshToken: s.refreshToken });
    expect(r1.status).toBe(200);
    const reuse = await request(app).post("/v1/auth/refresh").send({ refreshToken: s.refreshToken });
    expect(reuse.status).toBe(401);
    const r2 = await request(app).post("/v1/auth/refresh").send({ refreshToken: r1.body.refreshToken });
    expect(r2.status).toBe(401);
  });

  it("keeps investors out of admin", async () => {
    const s = await register("nosy@test.ng");
    expect((await request(app).get("/v1/admin/overview").set(auth(s.accessToken))).status).toBe(403);
    expect((await request(app).get("/v1/me/portfolio")).status).toBe(401);
  });
});

describe("investing and paying", () => {
  let inv: Awaited<ReturnType<typeof register>>;
  let holdingId = "";

  it("requires KYC before buying", async () => {
    const ref = await register("referrer@test.ng");
    inv = await register("investor@test.ng", { referralCode: ref.user.referralCode });
    const r = await request(app).post("/v1/me/holdings").set(auth(inv.accessToken)).send({ propertyTypeId: landId, planId, plotId: plots[0].id });
    expect(r.status).toBe(403);
  });

  it("submits KYC and an admin approves it", async () => {
    const png = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex");
    const r = await request(app).post("/v1/me/kyc").set(auth(inv.accessToken)).field("idType", "NIN").field("idNumber", "12345678901").attach("idFile", png, { filename: "id.png", contentType: "image/png" });
    expect(r.status).toBe(201);
    const q = await request(app).get("/v1/admin/kyc").set(auth(adminToken));
    const sub = q.body.submissions.find((s: { user: { id: string } }) => s.user.id === inv.user.id);
    const ok = await request(app).post(`/v1/admin/kyc/${sub.id}/review`).set(auth(adminToken)).send({ decision: "APPROVED" });
    expect(ok.status).toBe(200);
  });

  it("reserves a plot, and a second buyer can't take the same one", async () => {
    const r = await request(app).post("/v1/me/holdings").set(auth(inv.accessToken)).send({ propertyTypeId: landId, planId, plotId: plots[0].id });
    expect(r.status).toBe(201);
    holdingId = r.body.holding.id;
    const other = await register("other@test.ng");
    await prisma.user.update({ where: { id: other.user.id }, data: { kycStatus: "APPROVED" } });
    const clash = await request(app).post("/v1/me/holdings").set(auth(other.accessToken)).send({ propertyTypeId: landId, planId, plotId: plots[0].id });
    expect(clash.status).toBe(409);
    expect((await prisma.plot.findUnique({ where: { id: plots[0].id } }))?.status).toBe("RESERVED");
    const h = await prisma.holding.findUniqueOrThrow({ where: { id: holdingId }, include: { instalments: true } });
    expect(h.purchasePrice).toBe(5_000_000);
    expect(h.totalPayable).toBe(5_500_000);
    expect(h.instalments.length).toBe(13);
    expect(h.instalments.reduce((s, i) => s + i.amount, 0)).toBe(5_500_000);
  });

  it("won't let another investor see this property", async () => {
    const other = await request(app).post("/v1/auth/login").send({ email: "other@test.ng", password: "Password123" });
    expect((await request(app).get(`/v1/me/holdings/${holdingId}`).set(auth(other.body.accessToken))).status).toBe(404);
  });

  it("insists the first payment covers the deposit", async () => {
    const r = await request(app).post("/v1/payments/initialize").set(auth(inv.accessToken)).send({ holdingId, amount: 5000 });
    expect(r.status).toBe(400);
  });

  it("pays the deposit by (mock) card once, even if completed twice", async () => {
    const init = await request(app).post("/v1/payments/initialize").set(auth(inv.accessToken)).send({ holdingId });
    expect(init.status).toBe(201);
    expect(init.body.mock).toBe(true);
    const ref = init.body.reference;
    expect((await request(app).post(`/v1/payments/mock/${ref}/complete`).set(auth(inv.accessToken)).send({})).status).toBe(200);
    await request(app).post(`/v1/payments/mock/${ref}/complete`).set(auth(inv.accessToken)).send({});
    const h = await prisma.holding.findUniqueOrThrow({ where: { id: holdingId } });
    expect(h.amountPaid).toBe(1_650_000);
    expect(h.status).toBe("PAYING");
    expect((await prisma.plot.findUnique({ where: { id: plots[0].id } }))?.status).toBe("SOLD");
    expect(await prisma.referralReward.count({ where: { refereeId: inv.user.id } })).toBe(1);
  });

  it("records a bank transfer that an admin confirms", async () => {
    const t = await request(app).post("/v1/payments/bank-transfer").set(auth(inv.accessToken)).field("holdingId", holdingId).field("amount", "320833").field("bankReference", "GTB-998877");
    expect(t.status).toBe(201);
    const id = t.body.payment.id;
    expect((await request(app).post(`/v1/admin/payments/${id}/confirm`).set(auth(adminToken))).status).toBe(200);
    expect((await request(app).post(`/v1/admin/payments/${id}/confirm`).set(auth(adminToken))).status).toBe(400);
    const h = await prisma.holding.findUniqueOrThrow({ where: { id: holdingId }, include: { instalments: { orderBy: { seq: "asc" } } } });
    expect(h.amountPaid).toBe(1_970_833);
    expect(h.instalments[1].status).toBe("PAID");
  });

  it("shows gain after a new valuation", async () => {
    const v = await request(app).post("/v1/admin/valuations").set(auth(adminToken)).send({ propertyTypeId: landId, value: 12000, effectiveDate: new Date(Date.now() + 1000).toISOString() });
    expect(v.status).toBe(201);
    expect(v.body.affectedHoldings).toBe(1);
    await new Promise((r) => setTimeout(r, 1100));
    const p = await request(app).get("/v1/me/portfolio").set(auth(inv.accessToken));
    expect(p.body.totals.invested).toBe(5_000_000);
    expect(p.body.totals.currentValue).toBe(6_000_000);
    expect(p.body.totals.gainPercent).toBe(20);
  });

  it("holds back the deed until fully paid", async () => {
    const docs = await request(app).get("/v1/me/documents").set(auth(inv.accessToken));
    const deed = docs.body.documents.find((d: { kind: string }) => d.kind === "DEED");
    expect((await request(app).get(`/v1/me/documents/${deed.id}/download`).set(auth(inv.accessToken))).status).toBe(403);
    const offer = docs.body.documents.find((d: { kind: string }) => d.kind === "OFFER_LETTER");
    const o = await request(app).get(`/v1/me/documents/${offer.id}/download`).set(auth(inv.accessToken));
    expect(o.status).toBe(200);
    expect(o.text).toContain("Plot 1");
  });

  it("pays off the balance, releases documents and allows allocation", async () => {
    const h0 = await prisma.holding.findUniqueOrThrow({ where: { id: holdingId } });
    const init = await request(app).post("/v1/payments/initialize").set(auth(inv.accessToken)).send({ holdingId, amount: h0.totalPayable - h0.amountPaid });
    await request(app).post(`/v1/payments/mock/${init.body.reference}/complete`).set(auth(inv.accessToken)).send({});
    const h = await prisma.holding.findUniqueOrThrow({ where: { id: holdingId } });
    expect(h.status).toBe("PAID");
    expect(await prisma.document.count({ where: { holdingId, status: "AWAITING_FULL_PAYMENT" } })).toBe(0);
    expect((await request(app).post(`/v1/admin/holdings/${holdingId}/allocate`).set(auth(adminToken))).status).toBe(200);
    const over = await request(app).post("/v1/payments/initialize").set(auth(inv.accessToken)).send({ holdingId });
    expect(over.status).toBe(400);
  });
});

describe("webhooks and public endpoints", () => {
  it("rejects unsigned Paystack webhooks", async () => {
    const r = await request(app).post("/v1/webhooks/paystack").set("content-type", "application/json").set("x-paystack-signature", crypto.randomBytes(64).toString("hex")).send(JSON.stringify({ event: "charge.success", data: {} }));
    expect(r.status).toBe(401);
  });

  it("lists estates and takes a lead and a site visit", async () => {
    const list = await request(app).get("/v1/estates");
    expect(list.body.estates.some((e: { slug: string }) => e.slug === "test-estate")).toBe(true);
    expect((await request(app).post("/v1/leads").send({ name: "Bola", phone: "08033334444", estateSlug: "test-estate" })).status).toBe(201);
    const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    expect((await request(app).post("/v1/site-visits").send({ name: "Bola", phone: "08033334444", estateSlug: "test-estate", preferredDate: tomorrow })).status).toBe(201);
    expect((await request(app).post("/v1/site-visits").send({ name: "Bola", phone: "08033334444", estateSlug: "test-estate", preferredDate: "2020-01-01" })).status).toBe(400);
  });
});
