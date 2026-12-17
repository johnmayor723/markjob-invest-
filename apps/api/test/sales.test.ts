import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/db";
import { hashPassword } from "../src/lib/tokens";
import { applySuccessfulPayment } from "../src/services/holdings";

const app = createApp();
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
let estateId = "";
let landId = "";
let planId = "";
const tokens: Record<string, string> = {};

async function staffUser(email: string, role: "ADMIN" | "MANAGER" | "STAFF") {
  await prisma.user.create({ data: { email, phone: "0800", firstName: role, lastName: "User", role, kycStatus: "APPROVED", referralCode: `R${role}`, passwordHash: await hashPassword("Password123") } });
  tokens[role] = (await request(app).post("/v1/auth/login").send({ email, password: "Password123" })).body.accessToken;
}
const applyBody = (email: string) => ({ firstName: "Mo", lastName: "Seller", email, phone: "08022223333", password: "Password123", region: "Ikeja" });

beforeAll(async () => {
  const e = await prisma.estate.create({ data: { slug: "sales-estate", name: "Sales Estate", location: "Lagos", summary: "s", description: "d", status: "OFF_PLAN" } });
  estateId = e.id;
  landId = (await prisma.propertyType.create({ data: { estateId, slug: "plot-s", name: "Plot", kind: "LAND", price: 10000 } })).id;
  planId = (await prisma.paymentPlan.create({ data: { estateId, name: "12 months", months: 12, depositPercent: 30, markupPercent: 10 } })).id;
  await prisma.plot.createMany({ data: [101, 102, 103].map((n) => ({ estateId, number: n, sizeSqm: 500 })) });
  await staffUser("s-admin@test.ng", "ADMIN");
  await staffUser("s-manager@test.ng", "MANAGER");
  await staffUser("s-staff@test.ng", "STAFF");
});

describe("roles and permissions", () => {
  it("lets each role reach only its own screens", async () => {
    expect((await request(app).get("/v1/admin/overview").set(auth(tokens.STAFF))).status).toBe(200);
    expect((await request(app).get("/v1/admin/staff").set(auth(tokens.STAFF))).status).toBe(403);
    expect((await request(app).get("/v1/admin/performance").set(auth(tokens.STAFF))).status).toBe(403);
    expect((await request(app).get("/v1/admin/performance").set(auth(tokens.MANAGER))).status).toBe(200);
    expect((await request(app).get("/v1/admin/staff").set(auth(tokens.MANAGER))).status).toBe(403);
    expect((await request(app).get("/v1/admin/jobs").set(auth(tokens.MANAGER))).status).toBe(200);
    expect((await request(app).get("/v1/admin/jobs").set(auth(tokens.STAFF))).status).toBe(403);
    expect((await request(app).get("/v1/admin/audit").set(auth(tokens.ADMIN))).status).toBe(200);
  });

  it("keeps marketers out of the back office", async () => {
    const r = await request(app).post("/v1/marketers/apply").send(applyBody("nosy.marketer@test.ng"));
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe("MARKETER");
    expect((await request(app).get("/v1/admin/overview").set(auth(r.body.accessToken))).status).toBe(403);
    expect((await request(app).get("/v1/admin/investors").set(auth(r.body.accessToken))).status).toBe(403);
    expect((await request(app).get("/v1/agent/me").set(auth(r.body.accessToken))).status).toBe(200);
  });
});

describe("marketer onboarding, attribution, commission and plot audit", () => {
  let marketer: { id: string; token: string; code: string };
  let holdingId = "";

  it("takes a marketer from application to approval", async () => {
    const r = await request(app).post("/v1/marketers/apply").send(applyBody("kemi@test.ng"));
    const token = r.body.accessToken;
    const me = await request(app).get("/v1/agent/me").set(auth(token));
    expect(me.body.seller.sellerProfile.status).toBe("PENDING");
    expect(me.body.onboarding.complete).toBe(false);
    marketer = { id: r.body.user.id, token, code: me.body.seller.sellerProfile.code };

    // Pending marketers can't add clients yet
    expect((await request(app).post("/v1/agent/clients").set(auth(token)).send({ firstName: "A", lastName: "B", email: "early@test.ng", phone: "08033334444" })).status).toBe(403);

    // Approval is refused until onboarding is done
    const early = await request(app).patch(`/v1/admin/sellers/${marketer.id}`).set(auth(tokens.MANAGER)).send({ status: "ACTIVE" });
    expect(early.status).toBe(400);

    const bad = await request(app).put("/v1/agent/onboarding").set(auth(token)).send({ bankName: "GTB", accountName: "Kemi", accountNumber: "123" });
    expect(bad.status).toBe(422);
    expect((await request(app).put("/v1/agent/onboarding").set(auth(token)).send({ bankName: "GTB", accountName: "Kemi", accountNumber: "0123456789", acceptAgreement: true })).status).toBe(200);
    await prisma.user.update({ where: { id: marketer.id }, data: { kycStatus: "APPROVED" } });

    const ok = await request(app).patch(`/v1/admin/sellers/${marketer.id}`).set(auth(tokens.MANAGER)).send({ status: "ACTIVE", commissionRate: 5 });
    expect(ok.status).toBe(200);
    expect((await request(app).get("/v1/agent/me").set(auth(token))).body.onboarding.complete).toBe(true);
  });

  it("links a client who signs up with the marketer's code and credits the sale", async () => {
    const reg = await request(app).post("/v1/auth/register").send({ firstName: "Ada", lastName: "Client", email: "ada.client@test.ng", phone: "08011112222", password: "Password123", agentCode: marketer.code.toLowerCase() });
    expect(reg.status).toBe(201);
    const client = reg.body;
    await prisma.user.update({ where: { id: client.user.id }, data: { kycStatus: "APPROVED" } });
    const plot = await prisma.plot.findFirstOrThrow({ where: { estateId, number: 101 } });
    const h = await request(app).post("/v1/me/holdings").set(auth(client.accessToken)).send({ propertyTypeId: landId, planId, plotId: plot.id });
    expect(h.status).toBe(201);
    holdingId = h.body.holding?.id ?? h.body.id;
    const holding = await prisma.holding.findUniqueOrThrow({ where: { id: holdingId }, include: { instalments: true } });
    expect(holding.soldById).toBe(marketer.id);

    const deposit = holding.instalments.find((i) => i.seq === 0)!;
    const pay = await prisma.payment.create({ data: { reference: "MJP-SALES-1", holdingId, userId: client.user.id, amount: deposit.amount, provider: "MOCK" } });
    await applySuccessfulPayment(pay.id);
    await applySuccessfulPayment(pay.id); // repeated webhook: no second commission

    const comms = await request(app).get("/v1/agent/commissions").set(auth(marketer.token));
    expect(comms.body.commissions).toHaveLength(1);
    expect(comms.body.commissions[0].amount).toBe(Math.round(deposit.amount * 0.05));

    const clients = await request(app).get("/v1/agent/clients").set(auth(marketer.token));
    expect(clients.body.clients.map((c: { email: string }) => c.email)).toContain("ada.client@test.ng");

    const perf = await request(app).get("/v1/admin/performance").set(auth(tokens.MANAGER));
    const row = perf.body.rows.find((r: { id: string }) => r.id === marketer.id);
    expect(row).toMatchObject({ sales: 1, clients: 1, collected: deposit.amount, conversion: 100 });
  });

  it("moves commission through approve and pay with the right permissions", async () => {
    const c = await prisma.commission.findFirstOrThrow({ where: { sellerId: marketer.id } });
    expect((await request(app).post(`/v1/admin/commissions/${c.id}/approve`).set(auth(tokens.STAFF))).status).toBe(403);
    expect((await request(app).post(`/v1/admin/commissions/${c.id}/paid`).set(auth(tokens.ADMIN)).send({})).status).toBe(400);
    expect((await request(app).post(`/v1/admin/commissions/${c.id}/approve`).set(auth(tokens.MANAGER))).status).toBe(200);
    expect((await request(app).post(`/v1/admin/commissions/${c.id}/paid`).set(auth(tokens.MANAGER)).send({})).status).toBe(403);
    expect((await request(app).post(`/v1/admin/commissions/${c.id}/paid`).set(auth(tokens.ADMIN)).send({ reference: "TRF-1" })).status).toBe(200);
  });

  it("shows a plot's full story by plot number", async () => {
    const r = await request(app).get(`/v1/admin/plots/lookup?estateId=${estateId}&number=101`).set(auth(tokens.STAFF));
    expect(r.status).toBe(200);
    expect(r.body.plot.status).toBe("SOLD");
    expect(r.body.current.user.email).toBe("ada.client@test.ng");
    expect(r.body.current.soldBy.id).toBe(marketer.id);
    expect(r.body.events.map((e: { type: string }) => e.type)).toEqual(["DEPOSIT_PAID", "RESERVED"]);
    expect((await request(app).get(`/v1/admin/plots/lookup?estateId=${estateId}&number=999`).set(auth(tokens.STAFF))).status).toBe(404);

    // Marketers see full detail only for their own sales
    const mine = await request(app).get(`/v1/agent/plots?estateId=${estateId}&number=101`).set(auth(marketer.token));
    expect(mine.body.mine).toBe(true);
    expect(mine.body.current.user.email).toBe("ada.client@test.ng");
    const other = await request(app).get(`/v1/agent/plots?estateId=${estateId}&number=102`).set(auth(marketer.token));
    expect(other.body).toMatchObject({ mine: false, plot: { status: "AVAILABLE" } });
    expect(other.body.current).toBeUndefined();
  });

  it("records a change of seller on the plot and audit trail", async () => {
    const staffSeller = await request(app).post("/v1/admin/sellers").set(auth(tokens.ADMIN)).send({ firstName: "Tobi", lastName: "Staff", email: "tobi@test.ng", phone: "08055556666", role: "STAFF" });
    expect(staffSeller.status).toBe(201);
    expect(staffSeller.body.setPasswordLink).toContain("/reset-password?token=");
    expect((await request(app).post(`/v1/admin/holdings/${holdingId}/seller`).set(auth(tokens.STAFF)).send({ sellerId: staffSeller.body.id })).status).toBe(403);
    expect((await request(app).post(`/v1/admin/holdings/${holdingId}/seller`).set(auth(tokens.MANAGER)).send({ sellerId: staffSeller.body.id, note: "Walk-in at the office" })).status).toBe(200);
    const r = await request(app).get(`/v1/admin/plots/lookup?estateId=${estateId}&number=101`).set(auth(tokens.MANAGER));
    expect(r.body.events[0]).toMatchObject({ type: "SELLER_CHANGED", note: "Walk-in at the office" });
  });

  it("blocks a suspended marketer from signing in", async () => {
    await request(app).patch(`/v1/admin/sellers/${marketer.id}`).set(auth(tokens.MANAGER)).send({ status: "SUSPENDED" });
    expect((await request(app).post("/v1/auth/login").send({ email: "kemi@test.ng", password: "Password123" })).status).toBe(403);
  });
});

describe("careers", () => {
  it("publishes a role, accepts a PDF CV and lets HR move the application along", async () => {
    const job = await request(app).post("/v1/admin/jobs").set(auth(tokens.MANAGER)).send({ title: "Sales Executive", slug: "sales-exec-test", department: "Sales", location: "Lagos", type: "FULL_TIME", summary: "Sell plots at our estates.", description: "A long enough description of the role.", status: "OPEN" });
    expect(job.status).toBe(201);
    const list = await request(app).get("/v1/careers");
    expect(list.body.jobs.map((j: { slug: string }) => j.slug)).toContain("sales-exec-test");

    const pdf = Buffer.from("%PDF-1.4\n%test\n");
    const noCv = await request(app).post("/v1/careers/sales-exec-test/apply").field("name", "Bola Ade").field("email", "bola@test.ng").field("phone", "08012345678");
    expect(noCv.status).toBe(422);
    const ok = await request(app).post("/v1/careers/sales-exec-test/apply").field("name", "Bola Ade").field("email", "bola@test.ng").field("phone", "08012345678").attach("cv", pdf, { filename: "cv.pdf", contentType: "application/pdf" });
    expect(ok.status).toBe(201);
    const again = await request(app).post("/v1/careers/sales-exec-test/apply").field("name", "Bola Ade").field("email", "bola@test.ng").field("phone", "08012345678").attach("cv", pdf, { filename: "cv.pdf", contentType: "application/pdf" });
    expect(again.status).toBe(409);

    expect((await request(app).patch(`/v1/admin/applications/${ok.body.id}`).set(auth(tokens.MANAGER)).send({ status: "SHORTLISTED" })).status).toBe(200);
    expect((await request(app).get(`/v1/admin/applications/${ok.body.id}/cv`).set(auth(tokens.MANAGER))).status).toBe(200);

    await request(app).patch(`/v1/admin/jobs/${job.body.job.id}`).set(auth(tokens.MANAGER)).send({ status: "CLOSED" });
    expect((await request(app).get("/v1/careers/sales-exec-test")).status).toBe(404);
  });
});
