import { Router } from "express";
import fs from "node:fs";
import { z } from "zod";
import { can } from "@markjob/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { HttpError, notFound, str } from "../lib/http";
import { requireAuth, requirePerm as P } from "../middleware/auth";
import { absPath, relPath, uploader } from "../lib/upload";
import { audit } from "../lib/audit";
import { signedLink } from "../lib/links";
import { comment, createSubmission, describe, managerDecide, mdAct, resubmit } from "../services/submissions";
import { unitInclude, unitName } from "../services/assets";

const TYPES = ["NEW_CLIENT", "NEW_SALE", "PAYMENT", "STATUS_CHANGE"] as const;
const proof = uploader("proofs").single("proof");
const who = { select: { id: true, firstName: true, lastName: true, role: true } } as const;

export const submissionInclude = {
  submittedBy: who,
  manager: who,
  md: who,
  client: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, kycStatus: true } },
  holding: { select: { id: true, reference: true, unitLabel: true, totalPayable: true, amountPaid: true, status: true } },
  notes: { orderBy: { createdAt: "asc" as const }, include: { author: who } },
} satisfies Prisma.SubmissionInclude;

async function withTitles<T extends Parameters<typeof describe>[0]>(rows: T[]) {
  return Promise.all(rows.map(async (r) => ({ ...r, title: await describe(r) })));
}

/** Requests from staff and marketers (mounted at /v1/requests) */
export const requestsRouter = Router();
requestsRouter.use(requireAuth);

/** Everything the request forms need: the seller's clients and purchases, plans, available units and plots */
requestsRouter.get("/options", P("sales.own"), async (req, res) => {
  const all = can(req.auth!.role, "clients.view_all");
  const me = req.auth!.userId;
  const [clients, holdings, estates] = await Promise.all([
    prisma.user.findMany({ where: { role: "INVESTOR", disabledAt: null, ...(all ? {} : { assignedSellerId: me }) }, select: { id: true, firstName: true, lastName: true, email: true }, orderBy: { firstName: "asc" }, take: 2000 }),
    prisma.holding.findMany({
      where: { status: { not: "CANCELLED" }, ...(all ? {} : { OR: [{ soldById: me }, { user: { assignedSellerId: me } }] }) },
      select: { id: true, reference: true, unitLabel: true, totalPayable: true, amountPaid: true, user: { select: { firstName: true, lastName: true } } },
      orderBy: { purchasedAt: "desc" }, take: 2000,
    }),
    prisma.estate.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true, name: true,
        plans: { where: { active: true }, select: { id: true, name: true, months: true, depositPercent: true, markupPercent: true } },
        plots: { where: { status: "AVAILABLE" }, select: { id: true, number: true, sizeSqm: true }, orderBy: { number: "asc" } },
        units: { select: { id: true, number: true, status: true, block: { include: { assetType: true } } }, orderBy: [{ block: { sortOrder: "asc" } }, { number: "asc" }] },
      },
    }),
  ]);
  res.json({
    clients,
    holdings: holdings.map((h) => ({ ...h, balance: h.totalPayable - h.amountPaid })),
    estates: estates.map((e) => ({ ...e, units: e.units.map((u) => ({ id: u.id, status: u.status, label: unitName(u) })) })),
  });
});

requestsRouter.post("/", P("sales.own"), proof, async (req, res) => {
  const type = z.enum(TYPES).parse(req.body?.type);
  const s = await createSubmission(req.auth!, type, req.body, relPath("proofs", req.file));
  await audit(req.auth!.userId, "request.create", "Submission", s.id, { type });
  res.status(201).json({ id: s.id, reference: s.reference });
});

requestsRouter.get("/mine", P("sales.own"), async (req, res) => {
  const status = str(req.query.status);
  const rows = await prisma.submission.findMany({
    where: { submittedById: req.auth!.userId, ...(status ? { status: status as never } : {}) },
    orderBy: { updatedAt: "desc" }, take: 300,
    include: { manager: who },
  });
  res.json({ requests: await withTitles(rows) });
});

const canSeeAll = (role: string) => can(role, "approvals.decide") || can(role, "approvals.md") || can(role, "transactions.view_all");

requestsRouter.get("/:id", async (req, res) => {
  const s = await prisma.submission.findUnique({ where: { id: req.params.id }, include: submissionInclude });
  if (!s || (s.submittedById !== req.auth!.userId && !canSeeAll(req.auth!.role))) throw notFound();
  const unit = s.unitId ? await prisma.unit.findUnique({ where: { id: s.unitId }, include: unitInclude }) : null;
  const plot = s.plotId ? await prisma.plot.findUnique({ where: { id: s.plotId }, select: { id: true, number: true, sizeSqm: true, status: true } }) : null;
  const plan = (s.data as Record<string, unknown>).planId ? await prisma.paymentPlan.findUnique({ where: { id: String((s.data as Record<string, unknown>).planId) }, select: { name: true, months: true } }) : null;
  res.json({ request: { ...s, title: await describe(s), unit: unit && { id: unit.id, label: unitName(unit), status: unit.status }, plot, plan } });
});

requestsRouter.put("/:id", P("sales.own"), proof, async (req, res) => {
  const s = await resubmit(req.params.id, req.auth!, req.body, relPath("proofs", req.file));
  res.json({ id: s.id });
});

requestsRouter.post("/:id/withdraw", P("sales.own"), async (req, res) => {
  const r = await prisma.submission.updateMany({ where: { id: req.params.id, submittedById: req.auth!.userId, status: { in: ["PENDING", "QUERIED"] } }, data: { status: "WITHDRAWN" } });
  if (r.count !== 1) throw new HttpError(400, "This request can't be withdrawn now");
  await prisma.submissionNote.create({ data: { submissionId: req.params.id, authorId: req.auth!.userId, action: "WITHDRAWN" } });
  res.json({ ok: true });
});

requestsRouter.post("/:id/comment", async (req, res) => {
  const { body } = z.object({ body: z.string().trim().min(1).max(2000) }).parse(req.body);
  const s = await prisma.submission.findUnique({ where: { id: req.params.id } });
  if (!s || (s.submittedById !== req.auth!.userId && !canSeeAll(req.auth!.role))) throw notFound();
  await comment(s.id, req.auth!, body);
  res.json({ ok: true });
});

requestsRouter.get("/:id/proof-link", async (req, res) => {
  const s = await prisma.submission.findUnique({ where: { id: req.params.id } });
  if (!s?.proofFile || (s.submittedById !== req.auth!.userId && !canSeeAll(req.auth!.role))) throw notFound();
  res.json({ url: signedLink(req, "proof", { p: s.proofFile }) });
});

requestsRouter.get("/:id/proof", async (req, res) => {
  const s = await prisma.submission.findUnique({ where: { id: req.params.id } });
  if (!s?.proofFile || (s.submittedById !== req.auth!.userId && !canSeeAll(req.auth!.role))) throw notFound();
  const p = absPath(s.proofFile);
  if (!fs.existsSync(p)) throw notFound("File missing");
  res.sendFile(p);
});

/** Approvals and the MD's review, all sales and notifications (mounted at /v1/admin and /v1) */
export const approvalsRouter = Router();

approvalsRouter.get("/admin/approvals/summary", requireAuth, P("approvals.decide", "approvals.md"), async (_req, res) => {
  const [pending, queried, awaitingMd, unreviewed, mdQueried] = await Promise.all([
    prisma.submission.count({ where: { status: "PENDING" } }),
    prisma.submission.count({ where: { status: "QUERIED" } }),
    prisma.submission.count({ where: { status: "AWAITING_MD" } }),
    prisma.submission.count({ where: { status: "APPROVED", mdReviewedAt: null } }),
    prisma.submission.count({ where: { mdQueried: true, status: { in: ["APPROVED", "AWAITING_MD"] } } }),
  ]);
  res.json({ pending, queried, awaitingMd, unreviewed, mdQueried });
});

approvalsRouter.get("/admin/approvals", requireAuth, P("approvals.decide", "approvals.md"), async (req, res) => {
  const view = str(req.query.view) || "pending";
  const type = str(req.query.type);
  const where: Prisma.SubmissionWhereInput = {
    ...(type ? { type: type as never } : {}),
    ...(view === "pending" ? { status: "PENDING" }
      : view === "queried" ? { status: "QUERIED" }
      : view === "md" ? { status: "AWAITING_MD" }
      : view === "unreviewed" ? { status: "APPROVED", mdReviewedAt: null }
      : view === "md_queried" ? { mdQueried: true, status: { in: ["APPROVED", "AWAITING_MD"] } }
      : {}),
  };
  const rows = await prisma.submission.findMany({ where, orderBy: { updatedAt: "desc" }, take: 300, include: { submittedBy: who, manager: who } });
  res.json({ requests: await withTitles(rows) });
});

approvalsRouter.post("/admin/approvals/:id/decide", requireAuth, P("approvals.decide"), async (req, res) => {
  const { action, note } = z.object({ action: z.enum(["APPROVE", "REJECT", "QUERY"]), note: z.string().trim().max(2000).optional() }).parse(req.body);
  const r = await managerDecide(req.params.id, req.auth!, action, note);
  await audit(req.auth!.userId, `request.${action.toLowerCase()}`, "Submission", req.params.id, { note });
  res.json(r);
});

approvalsRouter.post("/admin/approvals/:id/md", requireAuth, P("approvals.md"), async (req, res) => {
  const { action, note } = z.object({ action: z.enum(["REVIEW", "QUERY", "REVERSE", "APPROVE", "REJECT"]), note: z.string().trim().max(2000).optional() }).parse(req.body);
  const r = await mdAct(req.params.id, req.auth!, action, note);
  await audit(req.auth!.userId, `request.md.${action.toLowerCase()}`, "Submission", req.params.id, { note });
  res.json(r);
});

/** Every sale, with who sold it and how it was made */
approvalsRouter.get("/admin/sales", requireAuth, P("transactions.view_all"), async (req, res) => {
  const q = req.query;
  const from = str(q.from) ? new Date(str(q.from)) : undefined;
  const to = str(q.to) ? new Date(str(q.to) + "T23:59:59") : undefined;
  const where: Prisma.HoldingWhereInput = {
    ...(str(q.status) ? { status: str(q.status) as never } : {}),
    ...(str(q.source) ? { source: str(q.source) as never } : {}),
    ...(str(q.sellerId) ? { soldById: str(q.sellerId) === "none" ? null : str(q.sellerId) } : {}),
    ...(from || to ? { purchasedAt: { gte: from, lte: to } } : {}),
  };
  const [sales, totals] = await Promise.all([
    prisma.holding.findMany({
      where, orderBy: { purchasedAt: "desc" }, take: 500,
      select: {
        id: true, reference: true, unitLabel: true, status: true, source: true, purchasedAt: true, purchasePrice: true, totalPayable: true, amountPaid: true,
        user: { select: { id: true, firstName: true, lastName: true } }, soldBy: { select: { id: true, firstName: true, lastName: true } },
        plot: { select: { id: true } }, unit: { select: { id: true } },
      },
    }),
    prisma.holding.aggregate({ where: { ...where, status: where.status ?? { not: "CANCELLED" } }, _count: true, _sum: { purchasePrice: true, totalPayable: true, amountPaid: true } }),
  ]);
  res.json({ sales, totals: { count: totals._count, value: totals._sum.purchasePrice ?? 0, payable: totals._sum.totalPayable ?? 0, collected: totals._sum.amountPaid ?? 0 } });
});

/* Notifications for whoever is signed in */
approvalsRouter.get("/notifications", requireAuth, async (req, res) => {
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId: req.auth!.userId }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.notification.count({ where: { userId: req.auth!.userId, readAt: null } }),
  ]);
  res.json({ notifications: items, unread });
});
approvalsRouter.post("/notifications/read", requireAuth, async (req, res) => {
  const { id } = z.object({ id: z.string().optional() }).parse(req.body ?? {});
  await prisma.notification.updateMany({ where: { userId: req.auth!.userId, readAt: null, ...(id ? { id } : {}) }, data: { readAt: new Date() } });
  res.json({ ok: true });
});
