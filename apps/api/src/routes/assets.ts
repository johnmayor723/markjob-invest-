import { Router } from "express";
import { z } from "zod";
import { can, UNIT_STATUSES } from "@markjob/shared";
import type { UnitStatus } from "@prisma/client";
import { prisma } from "../db";
import { badRequest, HttpError, notFound, str } from "../lib/http";
import { requireAuth, requirePerm as P } from "../middleware/auth";
import { audit } from "../lib/audit";
import { logUnitEvent, unitInclude, unitName } from "../services/assets";

/** Asset register: building types, blocks and units (mounted at /v1/assets) */
export const assetsRouter = Router();
assetsRouter.use(requireAuth, P("assets.view"));

assetsRouter.get("/", async (req, res) => {
  const backOffice = can(req.auth!.role, "dashboard.view");
  const estate = str(req.query.estateId)
    ? await prisma.estate.findUnique({ where: { id: str(req.query.estateId) } })
    : await prisma.estate.findFirst({ where: { assetTypes: { some: {} } }, orderBy: { name: "asc" } });
  const estates = await prisma.estate.findMany({ where: { assetTypes: { some: {} } }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  if (!estate) return res.json({ estates, estate: null, types: [] });
  const [types, pending] = await Promise.all([
    prisma.assetType.findMany({
      where: { estateId: estate.id },
      orderBy: { sortOrder: "asc" },
      include: {
        propertyType: { select: { id: true, name: true, price: true } },
        blocks: { orderBy: { sortOrder: "asc" }, include: { units: { orderBy: { number: "asc" }, select: { id: true, number: true, status: true } } } },
      },
    }),
    prisma.submission.findMany({ where: { status: { in: ["PENDING", "QUERIED", "AWAITING_MD"] }, unitId: { not: null } }, select: { unitId: true } }),
  ]);
  const pendingUnits = new Set(pending.map((p) => p.unitId));
  res.json({
    estates,
    estate: { id: estate.id, name: estate.name },
    types: types.map(({ costPerSqm, gfaPerBlock, ...t }) => {
      const units = t.blocks.flatMap((b) => b.units);
      const counts: Record<string, number> = {};
      for (const u of units) counts[u.status] = (counts[u.status] ?? 0) + 1;
      return {
        ...t,
        // Build costs are internal: back office only
        ...(backOffice ? { costPerSqm, gfaPerBlock, costPerBlock: Math.round(costPerSqm * gfaPerBlock), costPerUnit: Math.round((costPerSqm * gfaPerBlock) / t.unitsPerBlock) } : {}),
        totalUnits: units.length,
        counts,
        blocks: t.blocks.map((b) => ({
          id: b.id, name: b.name, code: b.code, label: `${b.name} ${t.blockSuffix}`,
          units: b.units.map((u) => ({ ...u, label: unitName({ number: u.number, block: { name: b.name, assetType: t } }), pending: pendingUnits.has(u.id) })),
        })),
      };
    }),
  });
});

assetsRouter.get("/units/:id", async (req, res) => {
  const u = await prisma.unit.findUnique({
    where: { id: req.params.id },
    include: {
      ...unitInclude,
      estate: { select: { id: true, name: true } },
      holdings: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          soldBy: { select: { id: true, firstName: true, lastName: true } },
          plan: { select: { name: true } },
          payments: { where: { status: { in: ["SUCCESS", "REVERSED"] } }, orderBy: { paidAt: "desc" }, select: { id: true, reference: true, amount: true, status: true, paidAt: true, channel: true } },
        },
      },
      events: { orderBy: { createdAt: "desc" }, include: { actor: { select: { firstName: true, lastName: true } } } },
      submissions: { orderBy: { createdAt: "desc" }, select: { id: true, reference: true, type: true, status: true, createdAt: true } },
    },
  });
  if (!u) throw notFound("Unit not found");
  const current = u.holdings.find((h) => h.status !== "CANCELLED") ?? null;
  const base = { id: u.id, label: unitName(u), status: u.status, number: u.number, estate: u.estate, block: { id: u.block.id, name: u.block.name, code: u.block.code }, type: { name: u.block.assetType.name, code: u.block.assetType.code } };
  const full = can(req.auth!.role, "dashboard.view") || (current?.soldById === req.auth!.userId);
  if (!full) return res.json({ unit: base, full: false });
  res.json({
    unit: base,
    full: true,
    current: current && { ...current, balance: current.totalPayable - current.amountPaid },
    history: u.holdings.filter((h) => h !== current).map((h) => ({ id: h.id, reference: h.reference, status: h.status, createdAt: h.createdAt, user: h.user })),
    events: u.events,
    requests: can(req.auth!.role, "dashboard.view") ? u.submissions : [],
  });
});

/** Only the MD changes a unit's status directly; everyone else sends a status-change request. */
assetsRouter.patch("/units/:id", P("assets.status"), async (req, res) => {
  const { status, note } = z.object({ status: z.enum(UNIT_STATUSES), note: z.string().trim().min(3, "Give a reason").max(300) }).parse(req.body);
  const u = await prisma.unit.findUnique({ where: { id: req.params.id }, include: { holdings: { where: { status: { not: "CANCELLED" } } } } });
  if (!u) throw notFound();
  if (status === "AVAILABLE" && u.holdings.length) throw badRequest("This unit has an active purchase. Cancel the purchase instead.");
  if (u.status === status) return res.json({ ok: true });
  await prisma.$transaction(async (tx) => {
    await tx.unit.update({ where: { id: u.id }, data: { status: status as UnitStatus } });
    await logUnitEvent(tx, { unitId: u.id, type: "STATUS_CHANGED", fromStatus: u.status, toStatus: status as UnitStatus, actorId: req.auth!.userId, note });
  });
  await audit(req.auth!.userId, "unit.status", "Unit", u.id, { from: u.status, to: status, note });
  res.json({ ok: true });
});

assetsRouter.patch("/blocks/:id", P("assets.status"), async (req, res) => {
  const { name } = z.object({ name: z.string().trim().min(2).max(40).regex(/^[A-Za-z' -]+$/, "Letters only") }).parse(req.body);
  const b = await prisma.block.findUnique({ where: { id: req.params.id } });
  if (!b) throw notFound();
  if (await prisma.block.findFirst({ where: { estateId: b.estateId, name, id: { not: b.id } } })) throw new HttpError(409, "Another block already has that name", { name: ["Taken"] });
  await prisma.block.update({ where: { id: b.id }, data: { name } });
  // Keep sale labels in step with the new name
  const units = await prisma.unit.findMany({ where: { blockId: b.id }, include: { ...unitInclude, estate: { select: { name: true } }, holdings: { select: { id: true } } } });
  for (const u of units) for (const h of u.holdings) await prisma.holding.update({ where: { id: h.id }, data: { unitLabel: `${u.estate.name} · ${unitName(u)}` } });
  await audit(req.auth!.userId, "block.rename", "Block", b.id, { from: b.name, to: name });
  res.json({ ok: true });
});
