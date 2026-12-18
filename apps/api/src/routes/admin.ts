import { Router } from "express";
import fs from "node:fs";
import { z } from "zod";
import { estateSchema, formBool, kycReviewSchema, milestoneUpdateSchema, updatePostSchema, valuationSchema } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, badRequest, notFound, parse, str } from "../lib/http";
import { requireAuth, requirePerm as P } from "../middleware/auth";
import { logPlotEvent } from "../services/plots";
import { absPath, relPath, uploader } from "../lib/upload";
import { audit } from "../lib/audit";
import { applySuccessfulPayment, cancelHolding, holdingInclude, markPaymentFailed, summarize } from "../services/holdings";
import { publicUser } from "./auth";

export const adminRouter = Router();
adminRouter.use(requireAuth, P("dashboard.view"));

function sendUpload(res: import("express").Response, rel: string | null | undefined) {
  if (!rel) throw notFound("No file");
  const p = absPath(rel);
  if (!fs.existsSync(p)) throw notFound("File missing");
  res.sendFile(p);
}

adminRouter.get("/overview", P("dashboard.view"), async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [collected, overdueLines, plotsSold, plotsTotal, kycPending, leads7, awaiting, recent] = await Promise.all([
    prisma.payment.aggregate({ where: { status: "SUCCESS", paidAt: { gte: monthStart } }, _sum: { amount: true } }),
    prisma.instalment.findMany({ where: { status: "DUE", dueDate: { lt: now }, holding: { status: { in: ["PAYING", "PENDING_DEPOSIT"] } } }, select: { amount: true, paidAmount: true, holdingId: true } }),
    prisma.plot.count({ where: { status: { in: ["SOLD", "RESERVED"] } } }),
    prisma.plot.count(),
    prisma.user.count({ where: { kycStatus: "PENDING" } }),
    prisma.lead.count({ where: { createdAt: { gte: new Date(now.getTime() - 7 * 864e5) } } }),
    prisma.payment.count({ where: { status: "AWAITING_CONFIRMATION" } }),
    prisma.payment.findMany({ where: { status: "SUCCESS" }, orderBy: { paidAt: "desc" }, take: 8, include: { user: { select: { firstName: true, lastName: true } }, holding: { select: { unitLabel: true } } } }),
  ]);
  res.json({
    collectedThisMonth: collected._sum.amount ?? 0,
    overdueAmount: overdueLines.reduce((s, l) => s + l.amount - l.paidAmount, 0),
    overdueHoldings: new Set(overdueLines.map((l) => l.holdingId)).size,
    plotsTaken: plotsSold,
    plotsTotal,
    kycPending,
    newLeads7d: leads7,
    paymentsAwaiting: awaiting,
    recentPayments: recent,
  });
});

/* Payments */
adminRouter.get("/payments", P("payments.view"), async (req, res) => {
  const status = str(req.query.status);
  const payments = await prisma.payment.findMany({
    where: status ? { status: status as never } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { id: true, firstName: true, lastName: true, email: true } }, holding: { select: { id: true, unitLabel: true } } },
  });
  res.json({ payments });
});

adminRouter.get("/payments/:id/proof", P("payments.view"), async (req, res) => {
  const p = await prisma.payment.findUnique({ where: { id: req.params.id } });
  sendUpload(res, p?.proofFile);
});

adminRouter.post("/payments/:id/confirm", P("payments.confirm"), async (req, res) => {
  const p = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!p) throw notFound();
  if (p.status !== "AWAITING_CONFIRMATION") throw badRequest("Only bank transfers awaiting confirmation can be confirmed here");
  await applySuccessfulPayment(p.id, { confirmedBy: { connect: { id: req.auth!.userId } } });
  await audit(req.auth!.userId, "payment.confirm", "Payment", p.id, { amount: p.amount });
  res.json({ ok: true });
});

adminRouter.post("/payments/:id/reject", P("payments.confirm"), async (req, res) => {
  const reason = z.object({ reason: z.string().trim().min(3).max(300) }).parse(req.body).reason;
  const p = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!p || p.status !== "AWAITING_CONFIRMATION") throw badRequest("Nothing to reject");
  await markPaymentFailed(p.id, reason);
  await audit(req.auth!.userId, "payment.reject", "Payment", p.id, { reason });
  res.json({ ok: true });
});

/* KYC */
adminRouter.get("/kyc", P("kyc.review"), async (req, res) => {
  const status = str(req.query.status) || "PENDING";
  const submissions = await prisma.kycSubmission.findMany({
    where: { status: status as never },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } } },
  });
  res.json({ submissions });
});

adminRouter.get("/kyc/:id/:which", P("kyc.review"), async (req, res) => {
  const s = await prisma.kycSubmission.findUnique({ where: { id: req.params.id } });
  if (!s) throw notFound();
  await audit(req.auth!.userId, "kyc.view_file", "KycSubmission", s.id);
  sendUpload(res, req.params.which === "selfie" ? s.selfieFile : s.idFile);
});

adminRouter.post("/kyc/:id/review", P("kyc.review"), async (req, res) => {
  const { decision, note } = parse(kycReviewSchema, req.body);
  const s = await prisma.kycSubmission.findUnique({ where: { id: req.params.id } });
  if (!s || s.status !== "PENDING") throw badRequest("This submission has already been reviewed");
  if (decision === "REJECTED" && !note) throw new HttpError(422, "Say why, so the investor can fix it", { note: ["Required"] });
  await prisma.$transaction([
    prisma.kycSubmission.update({ where: { id: s.id }, data: { status: decision, reviewNote: note, reviewedById: req.auth!.userId, reviewedAt: new Date() } }),
    prisma.user.update({ where: { id: s.userId }, data: { kycStatus: decision } }),
  ]);
  await audit(req.auth!.userId, `kyc.${decision.toLowerCase()}`, "User", s.userId);
  res.json({ ok: true });
});

/* Investors */
adminRouter.get("/investors", P("clients.view_all"), async (req, res) => {
  const q = str(req.query.q).trim();
  const users = await prisma.user.findMany({
    where: {
      role: "INVESTOR",
      ...(str(req.query.sellerId) === "none" ? { assignedSellerId: null } : str(req.query.sellerId) ? { assignedSellerId: str(req.query.sellerId) } : {}),
      ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { holdings: { where: { status: { not: "CANCELLED" } }, select: { totalPayable: true, amountPaid: true } }, assignedSeller: { select: { id: true, firstName: true, lastName: true } } },
  });
  res.json({
    investors: users.map((u) => ({
      ...publicUser(u),
      assignedSeller: u.assignedSeller,
      holdings: u.holdings.length,
      paid: u.holdings.reduce((s, h) => s + h.amountPaid, 0),
      balance: u.holdings.reduce((s, h) => s + h.totalPayable - h.amountPaid, 0),
    })),
  });
});

adminRouter.get("/investors/:id", P("clients.view_all"), async (req, res) => {
  const u = await prisma.user.findUnique({ where: { id: req.params.id }, include: { assignedSeller: { select: { id: true, firstName: true, lastName: true, sellerProfile: { select: { code: true, type: true } } } } } });
  if (!u) throw notFound();
  const [holdings, payments, kyc] = await Promise.all([
    prisma.holding.findMany({ where: { userId: u.id }, include: { ...holdingInclude, soldBy: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { purchasedAt: "desc" } }),
    prisma.payment.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { holding: { select: { unitLabel: true } } } }),
    prisma.kycSubmission.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, select: { id: true, idType: true, status: true, createdAt: true, reviewNote: true } }),
  ]);
  res.json({ investor: { ...publicUser(u), assignedSeller: u.assignedSeller }, holdings: holdings.map((h) => ({ ...summarize(h), soldBy: h.soldBy })), payments, kyc });
});

adminRouter.post("/holdings/:id/allocate", P("plots.update"), async (req, res) => {
  const h = await prisma.holding.findUnique({ where: { id: req.params.id } });
  if (!h) throw notFound();
  if (h.status !== "PAID") throw badRequest("Only fully paid properties can be allocated");
  await prisma.$transaction(async (tx) => {
    await tx.holding.update({ where: { id: h.id }, data: { status: "ALLOCATED", allocatedAt: new Date() } });
    if (h.plotId) await logPlotEvent(tx, { plotId: h.plotId, type: "ALLOCATED", holdingId: h.id, actorId: req.auth!.userId, note: `Allocated to the owner (${h.reference})` });
  });
  await audit(req.auth!.userId, "holding.allocate", "Holding", h.id);
  res.json({ ok: true });
});

adminRouter.post("/holdings/:id/cancel", P("plots.update"), async (req, res) => {
  await cancelHolding(req.params.id, req.auth!.userId);
  await audit(req.auth!.userId, "holding.cancel", "Holding", req.params.id);
  res.json({ ok: true });
});

const docUpload = uploader("documents").single("file");
adminRouter.post("/holdings/:id/documents", P("plots.update"), docUpload, async (req, res) => {
  const input = z.object({ kind: z.enum(["OFFER_LETTER", "CONTRACT", "RECEIPT", "SURVEY_PLAN", "DEED", "ALLOCATION_LETTER", "OTHER"]), title: z.string().trim().min(2).max(120) }).parse(req.body);
  const h = await prisma.holding.findUnique({ where: { id: req.params.id } });
  if (!h) throw notFound();
  if (!req.file) throw new HttpError(422, "Attach the file", { file: ["Required"] });
  const existing = input.kind === "RECEIPT" ? null : await prisma.document.findFirst({ where: { holdingId: h.id, kind: input.kind, file: null } });
  const data = { title: input.title, file: relPath("documents", req.file)!, status: (h.status === "PAID" || h.status === "ALLOCATED" || ["OFFER_LETTER", "CONTRACT", "OTHER"].includes(input.kind) ? "AVAILABLE" : "AWAITING_FULL_PAYMENT") as "AVAILABLE" | "AWAITING_FULL_PAYMENT" };
  const doc = existing
    ? await prisma.document.update({ where: { id: existing.id }, data })
    : await prisma.document.create({ data: { ...data, userId: h.userId, holdingId: h.id, kind: input.kind } });
  await audit(req.auth!.userId, "document.upload", "Document", doc.id);
  res.status(201).json({ document: doc });
});

/* Estates, property types, plans, plots */
adminRouter.get("/estates", P("plots.view"), async (_req, res) => {
  const estates = await prisma.estate.findMany({ orderBy: { createdAt: "asc" }, include: { _count: { select: { plots: true, holdings: true } } } });
  res.json({ estates });
});

adminRouter.get("/estates/:id", P("plots.view"), async (req, res) => {
  const estate = await prisma.estate.findUnique({
    where: { id: req.params.id },
    include: {
      propertyTypes: { orderBy: { sortOrder: "asc" }, include: { milestones: { orderBy: { sortOrder: "asc" } }, valuations: { orderBy: { effectiveDate: "desc" }, take: 5 } } },
      plans: { orderBy: { months: "asc" } },
    },
  });
  if (!estate) throw notFound();
  const plotStats = await prisma.plot.groupBy({ by: ["status"], where: { estateId: estate.id }, _count: true });
  res.json({ estate, plotStats: Object.fromEntries(plotStats.map((p) => [p.status, p._count])) });
});

adminRouter.post("/estates", P("estates.manage"), async (req, res) => {
  const input = parse(estateSchema, req.body);
  const e = await prisma.estate.create({ data: { ...input, titleDocument: input.titleDocument || null, heroImage: input.heroImage || null } });
  await audit(req.auth!.userId, "estate.create", "Estate", e.id);
  res.status(201).json({ estate: e });
});

adminRouter.patch("/estates/:id", P("estates.manage"), async (req, res) => {
  const input = parse(estateSchema.partial(), req.body);
  const e = await prisma.estate.update({ where: { id: req.params.id }, data: input });
  await audit(req.auth!.userId, "estate.update", "Estate", e.id, input as never);
  res.json({ estate: e });
});

const ptSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["LAND", "HOUSE", "APARTMENT", "COMMERCIAL"]),
  bedrooms: z.coerce.number().int().min(0).max(20).optional(),
  description: z.string().max(2000).optional(),
  image: z.string().max(300).optional(),
  price: z.preprocess((v) => (v === "" ? null : v), z.coerce.number().int().positive().nullable()).optional(),
  available: formBool.optional(),
  sortOrder: z.coerce.number().int().optional(),
});

adminRouter.post("/estates/:id/property-types", P("estates.manage"), async (req, res) => {
  const input = parse(ptSchema, req.body);
  const pt = await prisma.propertyType.create({ data: { ...input, estateId: req.params.id } });
  res.status(201).json({ propertyType: pt });
});

adminRouter.patch("/property-types/:id", P("estates.manage"), async (req, res) => {
  const input = parse(ptSchema.partial(), req.body);
  const pt = await prisma.propertyType.update({ where: { id: req.params.id }, data: input });
  await audit(req.auth!.userId, "propertyType.update", "PropertyType", pt.id, input as never);
  res.json({ propertyType: pt });
});

const planSchema = z.object({
  name: z.string().trim().min(2).max(60),
  months: z.coerce.number().int().min(0).max(60),
  depositPercent: z.coerce.number().int().min(1).max(100),
  markupPercent: z.coerce.number().int().min(0).max(100),
  active: formBool.optional(),
});

adminRouter.post("/estates/:id/plans", P("estates.manage"), async (req, res) => {
  const plan = await prisma.paymentPlan.create({ data: { ...parse(planSchema, req.body), estateId: req.params.id } });
  res.status(201).json({ plan });
});

adminRouter.patch("/plans/:id", P("estates.manage"), async (req, res) => {
  const plan = await prisma.paymentPlan.update({ where: { id: req.params.id }, data: parse(planSchema.partial(), req.body) });
  res.json({ plan });
});

adminRouter.get("/estates/:id/plots", P("plots.view"), async (req, res) => {
  const status = str(req.query.status);
  const q = Number(str(req.query.number)) || undefined;
  const plots = await prisma.plot.findMany({
    where: { estateId: req.params.id, ...(status ? { status: status as never } : {}), ...(q ? { number: q } : {}) },
    orderBy: { number: "asc" },
    select: { id: true, number: true, sizeSqm: true, status: true, holdings: { where: { status: { not: "CANCELLED" } }, select: { id: true, user: { select: { firstName: true, lastName: true } } } } },
  });
  res.json({ plots });
});

adminRouter.patch("/plots/:id", P("assets.status"), async (req, res) => {
  const { status } = z.object({ status: z.enum(["AVAILABLE", "RESERVED", "SOLD"]) }).parse(req.body);
  const active = await prisma.holding.count({ where: { plotId: req.params.id, status: { not: "CANCELLED" } } });
  if (active && status === "AVAILABLE") throw badRequest("This plot belongs to an investor. Cancel their purchase first.");
  const before = await prisma.plot.findUnique({ where: { id: req.params.id } });
  if (!before) throw notFound();
  const note = z.object({ note: z.string().trim().max(300).optional() }).parse(req.body).note;
  const plot = await prisma.$transaction(async (tx) => {
    const p = await tx.plot.update({ where: { id: before.id }, data: { status } });
    if (before.status !== status) await logPlotEvent(tx, { plotId: p.id, type: "STATUS_CHANGED", fromStatus: before.status, toStatus: status, actorId: req.auth!.userId, note: note || "Status changed by staff" });
    return p;
  });
  await audit(req.auth!.userId, "plot.status", "Plot", plot.id, { status });
  res.json({ plot });
});

/* Valuations */
adminRouter.get("/valuations", P("valuations.manage"), async (req, res) => {
  const ptId = str(req.query.propertyTypeId);
  const valuations = await prisma.valuation.findMany({
    where: ptId ? { propertyTypeId: ptId } : {},
    orderBy: { effectiveDate: "desc" },
    take: 100,
    include: { propertyType: { select: { name: true, kind: true, estate: { select: { name: true } } } }, createdBy: { select: { firstName: true, lastName: true } } },
  });
  res.json({ valuations });
});

const valUpload = uploader("valuations").single("report");
adminRouter.post("/valuations", P("valuations.manage"), valUpload, async (req, res) => {
  const input = parse(valuationSchema, req.body);
  const pt = await prisma.propertyType.findUnique({ where: { id: input.propertyTypeId } });
  if (!pt) throw notFound("Property type not found");
  const v = await prisma.valuation.create({
    data: { ...input, note: input.note || null, reportFile: relPath("valuations", req.file) ?? null, createdById: req.auth!.userId },
  });
  const affected = await prisma.holding.count({ where: { propertyTypeId: pt.id, status: { not: "CANCELLED" } } });
  await audit(req.auth!.userId, "valuation.create", "Valuation", v.id, { value: v.value, propertyTypeId: pt.id });
  res.status(201).json({ valuation: v, affectedHoldings: affected });
});

/* Construction progress */
adminRouter.post("/property-types/:id/milestones", P("updates.post"), async (req, res) => {
  const input = z.object({ name: z.string().trim().min(2).max(80), sortOrder: z.coerce.number().int() }).parse(req.body);
  const m = await prisma.milestone.create({ data: { ...input, propertyTypeId: req.params.id } });
  res.status(201).json({ milestone: m });
});

adminRouter.patch("/milestones/:id", P("updates.post"), async (req, res) => {
  const { status } = parse(milestoneUpdateSchema, req.body);
  const m = await prisma.milestone.update({ where: { id: req.params.id }, data: { status, completedAt: status === "DONE" ? new Date() : null } });
  await audit(req.auth!.userId, "milestone.update", "Milestone", m.id, { status });
  res.json({ milestone: m });
});

const photoUpload = uploader("updates").array("photos", 6);
adminRouter.post("/updates", P("updates.post"), photoUpload, async (req, res) => {
  const input = parse(updatePostSchema, req.body);
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.some((f) => f.mimetype === "application/pdf")) throw badRequest("Site photos must be images");
  const u = await prisma.constructionUpdate.create({
    data: { estateId: input.estateId, propertyTypeId: input.propertyTypeId || null, title: input.title, body: input.body, photos: files.map((f) => f.filename) },
  });
  await audit(req.auth!.userId, "update.create", "ConstructionUpdate", u.id);
  res.status(201).json({ update: u });
});

adminRouter.get("/updates", P("updates.post"), async (_req, res) => {
  const updates = await prisma.constructionUpdate.findMany({ orderBy: { publishedAt: "desc" }, take: 50, include: { estate: { select: { name: true } }, propertyType: { select: { name: true } } } });
  res.json({ updates });
});

adminRouter.delete("/updates/:id", P("updates.post"), async (req, res) => {
  await prisma.constructionUpdate.delete({ where: { id: req.params.id } });
  await audit(req.auth!.userId, "update.delete", "ConstructionUpdate", req.params.id);
  res.status(204).end();
});

/* Leads and site visits */
adminRouter.get("/leads", P("leads.manage"), async (_req, res) => {
  const [leads, visits] = await Promise.all([
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { estate: { select: { name: true } } } }),
    prisma.siteVisit.findMany({ orderBy: { preferredDate: "asc" }, take: 200, include: { estate: { select: { name: true } } } }),
  ]);
  res.json({ leads, visits });
});

const leadStatus = z.object({ status: z.enum(["NEW", "CONTACTED", "CLOSED"]) });
adminRouter.patch("/leads/:id", P("leads.manage"), async (req, res) => {
  res.json({ lead: await prisma.lead.update({ where: { id: req.params.id }, data: parse(leadStatus, req.body) }) });
});
adminRouter.patch("/site-visits/:id", P("leads.manage"), async (req, res) => {
  res.json({ visit: await prisma.siteVisit.update({ where: { id: req.params.id }, data: parse(leadStatus, req.body) }) });
});

/* Referral rewards */
adminRouter.get("/rewards", P("commissions.view_all"), async (_req, res) => {
  const rewards = await prisma.referralReward.findMany({
    orderBy: { createdAt: "desc" },
    include: { referrer: { select: { firstName: true, lastName: true, email: true } }, referee: { select: { firstName: true, lastName: true } } },
  });
  res.json({ rewards });
});
adminRouter.post("/rewards/:id/paid", P("commissions.pay"), async (req, res) => {
  await prisma.referralReward.update({ where: { id: req.params.id }, data: { status: "PAID" } });
  await audit(req.auth!.userId, "reward.paid", "ReferralReward", req.params.id);
  res.json({ ok: true });
});

/* Blog posts */
const postSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2).max(40),
  excerpt: z.string().trim().max(300),
  body: z.string().trim().min(10).max(40000),
  published: formBool.default(false),
});
adminRouter.get("/posts", P("updates.post"), async (_req, res) => res.json({ posts: await prisma.post.findMany({ orderBy: { createdAt: "desc" } }) }));
adminRouter.post("/posts", P("updates.post"), async (req, res) => {
  const input = parse(postSchema, req.body);
  res.status(201).json({ post: await prisma.post.create({ data: { ...input, publishedAt: input.published ? new Date() : null } }) });
});
adminRouter.patch("/posts/:id", P("updates.post"), async (req, res) => {
  const input = parse(postSchema.partial(), req.body);
  const before = await prisma.post.findUnique({ where: { id: req.params.id } });
  if (!before) throw notFound();
  res.json({ post: await prisma.post.update({ where: { id: before.id }, data: { ...input, publishedAt: input.published && !before.publishedAt ? new Date() : undefined } }) });
});

/* Staff */
adminRouter.get("/staff", P("staff.manage"), async (_req, res) => {
  const staff = await prisma.user.findMany({ where: { role: { in: ["ADMIN", "MANAGER", "STAFF"] } }, orderBy: { createdAt: "asc" } });
  res.json({ staff: staff.map(publicUser) });
});
adminRouter.post("/staff", P("staff.manage"), async (req, res) => {
  const { email, role } = z.object({ email: z.string().email().toLowerCase(), role: z.enum(["INVESTOR", "STAFF", "MANAGER", "ADMIN"]) }).parse(req.body);
  const u = await prisma.user.findUnique({ where: { email } });
  if (!u) throw notFound("No account with that email. Ask them to sign up first.");
  if (u.id === req.auth!.userId) throw badRequest("You can't change your own role");
  await prisma.user.update({ where: { id: u.id }, data: { role } });
  await prisma.refreshToken.updateMany({ where: { userId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit(req.auth!.userId, "staff.role", "User", u.id, { role });
  res.json({ ok: true });
});

adminRouter.get("/audit", P("audit.view"), async (_req, res) => {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { actor: { select: { firstName: true, lastName: true } } } });
  res.json({ logs });
});
