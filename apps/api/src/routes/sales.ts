import { Router } from "express";
import { z } from "zod";
import { can, sellerCreateSchema, sellerUpdateSchema } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, badRequest, notFound, parse, str } from "../lib/http";
import { requireAuth, requirePerm as P } from "../middleware/auth";
import { audit } from "../lib/audit";
import { config } from "../config";
import { createInvitedUser, setPasswordLink } from "../services/accounts";
import { newSellerCode, onboardingSteps, performance, sellerSelect } from "../services/sellers";
import { logPlotEvent } from "../services/plots";
import { publicUser } from "./auth";

/** Back-office routes for staff and marketer accounts, performance, commissions and the plot audit. Mounted at /v1/admin. */
export const salesAdminRouter = Router();
salesAdminRouter.use(requireAuth, P("dashboard.view"));

const range = (q: Record<string, unknown>) => {
  const from = str(q.from) ? new Date(str(q.from)) : undefined;
  const to = str(q.to) ? new Date(str(q.to) + "T23:59:59") : undefined;
  return { from: from && !isNaN(+from) ? from : undefined, to: to && !isNaN(+to) ? to : undefined };
};

/* Sellers: staff and independent marketers */
salesAdminRouter.get("/sellers", P("sellers.manage", "reports.view"), async (req, res) => {
  const type = str(req.query.type);
  const status = str(req.query.status);
  const q = str(req.query.q).trim();
  const users = await prisma.user.findMany({
    where: {
      sellerProfile: { isNot: null, ...(type || status ? { is: { ...(type ? { type: type as never } : {}), ...(status ? { status: status as never } : {}) } } : {}) },
      ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } }, { sellerProfile: { is: { code: { contains: q.toUpperCase() } } } }] } : {}),
    },
    select: sellerSelect,
    orderBy: { createdAt: "desc" },
  });
  const { from, to } = range(req.query);
  const perf = await performance(users.map((u) => u.id), from, to);
  res.json({ sellers: users.map((u) => ({ ...u, onboarding: onboardingSteps(u), performance: perf.get(u.id) })) });
});

salesAdminRouter.post("/sellers", P("sellers.manage"), async (req, res) => {
  const input = parse(sellerCreateSchema, req.body);
  if (input.role === "ADMIN" && !can(req.auth!.role, "staff.manage")) throw new HttpError(403, "Only an admin can create admin accounts");
  const type = input.role === "MARKETER" ? "INDEPENDENT" : "STAFF";
  const existing = await prisma.user.findUnique({ where: { email: input.email }, include: { sellerProfile: true } });
  let userId: string;
  let link: string;
  if (existing) {
    if (existing.sellerProfile) throw new HttpError(409, "This person already has a sales account", { email: ["Already a seller"] });
    // An existing client or staff member becomes a seller
    await prisma.user.update({ where: { id: existing.id }, data: { role: input.role } });
    await prisma.refreshToken.updateMany({ where: { userId: existing.id, revokedAt: null }, data: { revokedAt: new Date() } });
    userId = existing.id;
    link = await setPasswordLink(existing.id);
  } else {
    const r = await createInvitedUser({ firstName: input.firstName, lastName: input.lastName, email: input.email, phone: input.phone, role: input.role }, "Markjob Real Estate");
    userId = r.user.id;
    link = r.link;
  }
  const profile = await prisma.sellerProfile.create({
    data: {
      userId,
      type,
      code: await newSellerCode(type),
      commissionRate: input.commissionRate ?? (type === "INDEPENDENT" ? config.marketerCommission : config.staffCommission),
      // Staff start active; independent marketers go through onboarding and approval first
      status: type === "STAFF" ? "ACTIVE" : "PENDING",
      approvedAt: type === "STAFF" ? new Date() : undefined,
      region: input.region || undefined,
    },
  });
  await audit(req.auth!.userId, "seller.create", "User", userId, { role: input.role, code: profile.code });
  res.status(201).json({ id: userId, code: profile.code, setPasswordLink: link });
});

salesAdminRouter.get("/sellers/:id", P("sellers.manage", "reports.view"), async (req, res) => {
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, select: sellerSelect });
  if (!u?.sellerProfile) throw notFound("Seller not found");
  const { from, to } = range(req.query);
  const [perf, clients, sales, commissions] = await Promise.all([
    performance([u.id], from, to),
    prisma.user.findMany({
      where: { assignedSellerId: u.id },
      orderBy: { createdAt: "desc" },
      include: { holdings: { where: { status: { not: "CANCELLED" } }, select: { totalPayable: true, amountPaid: true } } },
    }),
    prisma.holding.findMany({
      where: { soldById: u.id },
      orderBy: { purchasedAt: "desc" },
      include: { user: { select: { id: true, firstName: true, lastName: true } }, plot: { select: { id: true, number: true } } },
    }),
    prisma.commission.findMany({ where: { sellerId: u.id }, orderBy: { createdAt: "desc" }, take: 200, include: { holding: { select: { unitLabel: true, reference: true } }, payment: { select: { reference: true, paidAt: true } } } }),
  ]);
  res.json({
    seller: { ...u, onboarding: onboardingSteps(u), performance: perf.get(u.id) },
    clients: clients.map((c) => ({ ...publicUser(c), holdings: c.holdings.length, paid: c.holdings.reduce((s, h) => s + h.amountPaid, 0), balance: c.holdings.reduce((s, h) => s + h.totalPayable - h.amountPaid, 0) })),
    sales: sales.map((h) => ({ id: h.id, reference: h.reference, unitLabel: h.unitLabel, status: h.status, purchasedAt: h.purchasedAt, purchasePrice: h.purchasePrice, totalPayable: h.totalPayable, amountPaid: h.amountPaid, client: h.user, plot: h.plot })),
    commissions,
  });
});

salesAdminRouter.patch("/sellers/:id", P("sellers.manage"), async (req, res) => {
  const input = parse(sellerUpdateSchema, req.body);
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, select: sellerSelect });
  if (!u?.sellerProfile) throw notFound("Seller not found");
  if (input.status === "ACTIVE" && u.sellerProfile.status !== "ACTIVE" && u.sellerProfile.type === "INDEPENDENT") {
    const ob = onboardingSteps(u);
    const missing = ob.steps.filter((s) => s.key !== "approval" && !s.done).map((s) => s.label);
    if (missing.length) throw badRequest(`Onboarding isn't finished: ${missing.join(", ")}`);
    if (u.kycStatus !== "APPROVED") throw badRequest("Approve their ID check (KYC) first");
  }
  const blank = (v?: string) => (v === "" ? null : v);
  await prisma.sellerProfile.update({
    where: { userId: u.id },
    data: {
      commissionRate: input.commissionRate,
      status: input.status,
      approvedAt: input.status === "ACTIVE" && u.sellerProfile.status !== "ACTIVE" ? new Date() : undefined,
      region: blank(input.region),
      bankName: blank(input.bankName),
      accountName: blank(input.accountName),
      accountNumber: blank(input.accountNumber),
      notes: blank(input.notes),
    },
  });
  if (input.status === "SUSPENDED") await prisma.refreshToken.updateMany({ where: { userId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit(req.auth!.userId, "seller.update", "User", u.id, input);
  res.json({ ok: true });
});

salesAdminRouter.post("/sellers/:id/invite", P("sellers.manage"), async (req, res) => {
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, include: { sellerProfile: true } });
  if (!u?.sellerProfile) throw notFound("Seller not found");
  res.json({ setPasswordLink: await setPasswordLink(u.id) });
});

/* Performance leaderboard */
salesAdminRouter.get("/performance", P("reports.view"), async (req, res) => {
  const { from, to } = range(req.query);
  const sellers = await prisma.user.findMany({ where: { sellerProfile: { isNot: null } }, select: { id: true, firstName: true, lastName: true, role: true, sellerProfile: { select: { type: true, code: true, status: true, commissionRate: true } } } });
  const perf = await performance(sellers.map((s) => s.id), from, to);
  const rows = sellers.map((s) => ({ ...s, ...perf.get(s.id)! })).sort((a, b) => b.collected - a.collected || b.salesValue - a.salesValue);
  const totals = rows.reduce((t, r) => ({ sales: t.sales + r.sales, salesValue: t.salesValue + r.salesValue, collected: t.collected + r.collected, commissionEarned: t.commissionEarned + r.commissionEarned }), { sales: 0, salesValue: 0, collected: 0, commissionEarned: 0 });
  res.json({ rows, totals, from: from ?? null, to: to ?? null });
});

/* Commissions */
salesAdminRouter.get("/commissions", P("commissions.view_all"), async (req, res) => {
  const status = str(req.query.status);
  const sellerId = str(req.query.sellerId);
  const commissions = await prisma.commission.findMany({
    where: { ...(status ? { status: status as never } : {}), ...(sellerId ? { sellerId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      seller: { select: { id: true, firstName: true, lastName: true, sellerProfile: { select: { code: true, type: true, bankName: true, accountName: true, accountNumber: true } } } },
      holding: { select: { reference: true, unitLabel: true, user: { select: { firstName: true, lastName: true } } } },
      payment: { select: { reference: true, paidAt: true } },
    },
  });
  const sums = await prisma.commission.groupBy({ by: ["status"], _sum: { amount: true }, _count: true });
  res.json({ commissions, summary: Object.fromEntries(sums.map((s) => [s.status, { amount: s._sum.amount ?? 0, count: s._count }])) });
});

async function moveCommission(id: string, from: string[], data: Record<string, unknown>) {
  const r = await prisma.commission.updateMany({ where: { id, status: { in: from as never } }, data });
  if (r.count !== 1) throw badRequest("This commission can't be changed from its current status");
}
salesAdminRouter.post("/commissions/:id/approve", P("commissions.approve"), async (req, res) => {
  await moveCommission(req.params.id, ["PENDING"], { status: "APPROVED", approvedById: req.auth!.userId, approvedAt: new Date() });
  await audit(req.auth!.userId, "commission.approve", "Commission", req.params.id);
  res.json({ ok: true });
});
salesAdminRouter.post("/commissions/:id/paid", P("commissions.pay"), async (req, res) => {
  const body = z.object({ reference: z.string().trim().max(80).optional(), reason: z.string().trim().max(80).optional() }).parse(req.body ?? {});
  const reference = body.reference || body.reason;
  await moveCommission(req.params.id, ["APPROVED"], { status: "PAID", paidAt: new Date(), paidReference: reference || null });
  await audit(req.auth!.userId, "commission.paid", "Commission", req.params.id, { reference });
  res.json({ ok: true });
});
salesAdminRouter.post("/commissions/:id/void", P("commissions.approve"), async (req, res) => {
  await moveCommission(req.params.id, ["PENDING", "APPROVED"], { status: "VOID" });
  await audit(req.auth!.userId, "commission.void", "Commission", req.params.id);
  res.json({ ok: true });
});

/* Linking clients and sales to sellers */
async function activeSeller(id: string | null) {
  if (!id) return null;
  const sp = await prisma.sellerProfile.findUnique({ where: { userId: id } });
  if (!sp) throw badRequest("Choose a staff member or marketer");
  if (sp.status === "SUSPENDED") throw badRequest("That account is suspended");
  return sp;
}

salesAdminRouter.post("/investors/:id/assign", P("clients.assign"), async (req, res) => {
  const { sellerId, includeSales } = z.object({ sellerId: z.string().nullable(), includeSales: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()).optional() }).parse(req.body);
  const u = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!u) throw notFound();
  await activeSeller(sellerId);
  await prisma.user.update({ where: { id: u.id }, data: { assignedSellerId: sellerId } });
  if (includeSales) {
    const hs = await prisma.holding.findMany({ where: { userId: u.id, status: { not: "CANCELLED" } } });
    for (const h of hs) await changeHoldingSeller(h.id, sellerId, req.auth!.userId, "Moved with the client");
  }
  await audit(req.auth!.userId, "client.assign", "User", u.id, { from: u.assignedSellerId, to: sellerId, includeSales: Boolean(includeSales) });
  res.json({ ok: true });
});

async function changeHoldingSeller(holdingId: string, sellerId: string | null, actorId: string, note?: string) {
  const h = await prisma.holding.findUnique({ where: { id: holdingId } });
  if (!h) throw notFound();
  if (h.soldById === sellerId) return;
  await prisma.$transaction(async (tx) => {
    await tx.holding.update({ where: { id: h.id }, data: { soldById: sellerId } });
    if (h.plotId) await logPlotEvent(tx, { plotId: h.plotId, type: "SELLER_CHANGED", holdingId: h.id, actorId, note: note || "Sale credited to a different seller", data: { from: h.soldById, to: sellerId } });
  });
  await audit(actorId, "holding.seller", "Holding", h.id, { from: h.soldById, to: sellerId });
}

salesAdminRouter.post("/holdings/:id/seller", P("clients.assign"), async (req, res) => {
  const { sellerId, note } = z.object({ sellerId: z.string().nullable(), note: z.string().trim().max(300).optional() }).parse(req.body);
  await activeSeller(sellerId);
  await changeHoldingSeller(req.params.id, sellerId, req.auth!.userId, note);
  res.json({ ok: true });
});

/* Plot audit: everything about one plot */
export async function plotAudit(plotId: string) {
  const plot = await prisma.plot.findUnique({
    where: { id: plotId },
    include: {
      estate: { select: { id: true, slug: true, name: true, location: true } },
      holdings: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, kycStatus: true, assignedSeller: { select: { id: true, firstName: true, lastName: true } } } },
          soldBy: { select: { id: true, firstName: true, lastName: true, role: true, sellerProfile: { select: { code: true, type: true } } } },
          plan: { select: { name: true, months: true } },
          propertyType: { select: { name: true, kind: true } },
          payments: { orderBy: { createdAt: "desc" }, select: { id: true, reference: true, amount: true, channel: true, status: true, paidAt: true, createdAt: true } },
          instalments: { orderBy: { seq: "asc" }, select: { seq: true, label: true, amount: true, paidAmount: true, dueDate: true, status: true } },
          documents: { orderBy: { createdAt: "asc" }, select: { id: true, kind: true, title: true, status: true, file: true, createdAt: true } },
          commissions: { select: { id: true, amount: true, status: true, sellerId: true } },
        },
      },
      events: { orderBy: { createdAt: "desc" }, include: { actor: { select: { firstName: true, lastName: true, role: true } } } },
    },
  });
  if (!plot) return null;
  const current = plot.holdings.find((h) => h.status !== "CANCELLED") ?? null;
  return {
    plot: { id: plot.id, number: plot.number, sizeSqm: plot.sizeSqm, status: plot.status, estate: plot.estate },
    current: current && {
      ...current,
      balance: current.totalPayable - current.amountPaid,
      paidPercent: current.totalPayable ? Math.round((current.amountPaid / current.totalPayable) * 1000) / 10 : 0,
      overdue: current.instalments.filter((i) => i.status === "DUE" && i.dueDate < new Date()).reduce((s, i) => s + i.amount - i.paidAmount, 0),
    },
    history: plot.holdings.filter((h) => h !== current).map((h) => ({ id: h.id, reference: h.reference, status: h.status, createdAt: h.createdAt, amountPaid: h.amountPaid, user: h.user, soldBy: h.soldBy })),
    events: plot.events,
  };
}

salesAdminRouter.get("/plots/lookup", P("plots.view"), async (req, res) => {
  const estateId = str(req.query.estateId);
  const number = Number(str(req.query.number));
  if (!estateId || !Number.isInteger(number)) throw badRequest("Choose an estate and enter a plot number");
  const plot = await prisma.plot.findFirst({ where: { estateId, number }, select: { id: true } });
  if (!plot) throw notFound(`There is no plot ${number} in this estate`);
  res.json(await plotAudit(plot.id));
});

salesAdminRouter.get("/plots/:id", P("plots.view"), async (req, res) => {
  const a = await plotAudit(req.params.id);
  if (!a) throw notFound("Plot not found");
  res.json(a);
});

/** Plot register: every plot in an estate with who holds it and who sold it. */
salesAdminRouter.get("/estates/:id/register", P("plots.view"), async (req, res) => {
  const status = str(req.query.status);
  const sellerId = str(req.query.sellerId);
  const plots = await prisma.plot.findMany({
    where: { estateId: req.params.id, ...(status ? { status: status as never } : {}), ...(sellerId ? { holdings: { some: { soldById: sellerId, status: { not: "CANCELLED" } } } } : {}) },
    orderBy: { number: "asc" },
    select: {
      id: true, number: true, sizeSqm: true, status: true,
      holdings: {
        where: { status: { not: "CANCELLED" } },
        select: { id: true, reference: true, status: true, totalPayable: true, amountPaid: true, user: { select: { id: true, firstName: true, lastName: true } }, soldBy: { select: { id: true, firstName: true, lastName: true } } },
      },
    },
  });
  const counts = await prisma.plot.groupBy({ by: ["status"], where: { estateId: req.params.id }, _count: true });
  res.json({ plots: plots.map(({ holdings, ...p }) => ({ ...p, holding: holdings[0] ?? null })), counts: Object.fromEntries(counts.map((c) => [c.status, c._count])) });
});

/** Sellers to choose from in assignment dropdowns */
salesAdminRouter.get("/seller-options", P("clients.assign", "reports.view", "plots.view"), async (_req, res) => {
  const s = await prisma.user.findMany({ where: { sellerProfile: { is: { status: { not: "SUSPENDED" } } } }, select: { id: true, firstName: true, lastName: true, sellerProfile: { select: { code: true, type: true, status: true } } }, orderBy: { firstName: "asc" } });
  res.json({ sellers: s });
});
