import { Prisma, type PropertyKind } from "@prisma/client";
import { allocatePayment, buildSchedule } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, badRequest, notFound } from "../lib/http";
import { makeReference } from "../lib/tokens";
import { config } from "../config";
import { logPlotEvent } from "./plots";

type Tx = Prisma.TransactionClient;

export const holdingInclude = {
  estate: { select: { id: true, slug: true, name: true, location: true, heroImage: true, tourUrl: true } },
  propertyType: {
    select: {
      id: true, name: true, kind: true, image: true, bedrooms: true,
      valuations: { orderBy: { effectiveDate: "asc" as const }, select: { value: true, effectiveDate: true } },
      milestones: { orderBy: { sortOrder: "asc" as const } },
    },
  },
  plot: { select: { id: true, number: true, sizeSqm: true } },
  plan: { select: { id: true, name: true, months: true } },
  instalments: { orderBy: { seq: "asc" as const } },
} satisfies Prisma.HoldingInclude;

export type HoldingWithAll = Prisma.HoldingGetPayload<{ include: typeof holdingInclude }>;

/** Value of one unit/plot from a raw valuation figure (per m² for land, per unit otherwise). */
export function unitValue(kind: PropertyKind, raw: number, sizeSqm?: number | null) {
  return kind === "LAND" ? raw * (sizeSqm ?? 0) : raw;
}

export function priceFor(kind: PropertyKind, price: number | null, sizeSqm?: number | null) {
  if (price === null) return null;
  return unitValue(kind, price, sizeSqm);
}

/** Value history starts at the purchase price and adds each valuation made after the purchase. */
export function valueHistory(h: HoldingWithAll) {
  const points = [{ date: h.purchasedAt, value: h.purchasePrice }];
  for (const v of h.propertyType.valuations) {
    if (v.effectiveDate > h.purchasedAt && v.effectiveDate <= new Date()) {
      points.push({ date: v.effectiveDate, value: unitValue(h.propertyType.kind, v.value, h.plot?.sizeSqm) });
    }
  }
  return points;
}

export function summarize(h: HoldingWithAll) {
  const history = valueHistory(h);
  const currentValue = history[history.length - 1].value;
  const balance = h.totalPayable - h.amountPaid;
  const next = h.instalments.find((i) => i.status === "DUE");
  return {
    id: h.id,
    reference: h.reference,
    unitLabel: h.unitLabel,
    status: h.status,
    estate: h.estate,
    propertyType: { id: h.propertyType.id, name: h.propertyType.name, kind: h.propertyType.kind, image: h.propertyType.image, bedrooms: h.propertyType.bedrooms },
    plot: h.plot,
    plan: h.plan,
    purchasedAt: h.purchasedAt,
    purchasePrice: h.purchasePrice,
    totalPayable: h.totalPayable,
    amountPaid: h.amountPaid,
    balance,
    paidPercent: h.totalPayable ? Math.round((h.amountPaid / h.totalPayable) * 1000) / 10 : 0,
    currentValue,
    gain: currentValue - h.purchasePrice,
    gainPercent: Math.round(((currentValue - h.purchasePrice) / h.purchasePrice) * 1000) / 10,
    nextInstalment: next ? { id: next.id, label: next.label, dueDate: next.dueDate, amount: next.amount - next.paidAmount } : null,
    instalments: h.instalments,
    milestones: h.propertyType.milestones,
    valueHistory: history,
  };
}

export function portfolio(holdings: HoldingWithAll[]) {
  const active = holdings.filter((h) => h.status !== "CANCELLED").map(summarize);
  const totals = active.reduce(
    (t, h) => ({
      invested: t.invested + h.purchasePrice,
      currentValue: t.currentValue + h.currentValue,
      paid: t.paid + h.amountPaid,
      balance: t.balance + h.balance,
    }),
    { invested: 0, currentValue: 0, paid: 0, balance: 0 },
  );
  const nexts = active.filter((h) => h.nextInstalment).map((h) => ({ holdingId: h.id, unitLabel: h.unitLabel, ...h.nextInstalment! }));
  nexts.sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate));
  return {
    totals: {
      ...totals,
      gain: totals.currentValue - totals.invested,
      gainPercent: totals.invested ? Math.round(((totals.currentValue - totals.invested) / totals.invested) * 1000) / 10 : 0,
    },
    nextPayment: nexts[0] ?? null,
    holdings: active,
  };
}

function addMonths(d: Date, n: number) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

export async function createHolding(userId: string, input: { propertyTypeId: string; planId: string; plotId?: string }, actorId?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { assignedSeller: { include: { sellerProfile: true } } } });
  // The client's marketer is credited with the sale, if their account is active
  const soldById = user.assignedSeller?.sellerProfile?.status === "ACTIVE" ? user.assignedSeller.id : null;
  if (user.kycStatus === "NONE" || user.kycStatus === "REJECTED") {
    throw new HttpError(403, "Please complete your identity check (KYC) before investing");
  }
  const pt = await prisma.propertyType.findUnique({ where: { id: input.propertyTypeId }, include: { estate: true } });
  if (!pt || !pt.available || !pt.estate.published) throw notFound("This property isn't available");
  if (pt.price === null) throw badRequest("This property is priced on request. Please contact sales.");
  const plan = await prisma.paymentPlan.findFirst({ where: { id: input.planId, estateId: pt.estateId, active: true } });
  if (!plan) throw badRequest("Choose a payment plan");

  return prisma.$transaction(async (tx) => {
    let plot: { id: string; number: number; sizeSqm: number } | null = null;
    if (pt.kind === "LAND") {
      if (!input.plotId) throw badRequest("Choose a plot");
      // Claim the plot atomically so two buyers can't reserve the same one
      const claimed = await tx.plot.updateMany({
        where: { id: input.plotId, estateId: pt.estateId, status: "AVAILABLE" },
        data: { status: "RESERVED" },
      });
      if (claimed.count !== 1) throw new HttpError(409, "That plot has just been taken. Please choose another.");
      plot = await tx.plot.findUniqueOrThrow({ where: { id: input.plotId }, select: { id: true, number: true, sizeSqm: true } });
    }
    const price = priceFor(pt.kind, pt.price, plot?.sizeSqm)!;
    const { total, lines } = buildSchedule({ price, months: plan.months, depositPercent: plan.depositPercent, markupPercent: plan.markupPercent });
    const now = new Date();
    const unitLabel = plot ? `${pt.estate.name} · Plot ${plot.number} (${plot.sizeSqm} m²)` : `${pt.estate.name} · ${pt.name}`;
    const holding = await tx.holding.create({
      data: {
        reference: makeReference("MJH"),
        userId,
        estateId: pt.estateId,
        propertyTypeId: pt.id,
        plotId: plot?.id,
        planId: plan.id,
        soldById,
        unitLabel,
        purchasePrice: price,
        totalPayable: total,
        purchasedAt: now,
        instalments: {
          create: lines.map((l) => ({ seq: l.seq, label: l.label, amount: l.amount, dueDate: addMonths(now, l.dueInMonths) })),
        },
        documents: {
          create: [
            { userId, kind: "OFFER_LETTER", title: "Offer letter", status: "AVAILABLE" },
            { userId, kind: "CONTRACT", title: "Contract of sale", status: "AVAILABLE" },
            { userId, kind: pt.kind === "LAND" ? "SURVEY_PLAN" : "ALLOCATION_LETTER", title: pt.kind === "LAND" ? "Survey plan" : "Allocation letter", status: "AWAITING_FULL_PAYMENT" },
            { userId, kind: "DEED", title: "Deed of assignment", status: "AWAITING_FULL_PAYMENT" },
          ],
        },
      },
    });
    if (plot) {
      await logPlotEvent(tx, { plotId: plot.id, type: "RESERVED", fromStatus: "AVAILABLE", toStatus: "RESERVED", holdingId: holding.id, actorId: actorId ?? userId, note: `Reserved by ${user.firstName} ${user.lastName} (${holding.reference})`, data: { soldById, plan: plan.name, price } });
    }
    return holding;
  });
}

/**
 * Marks a payment successful and spreads it over the holding's instalments.
 * Idempotent: a payment already marked SUCCESS is ignored (webhook + verify can both arrive).
 */
export async function applySuccessfulPayment(paymentId: string, extra: Prisma.PaymentUpdateInput = {}) {
  return prisma.$transaction(async (tx: Tx) => {
    const claimed = await tx.payment.updateMany({
      where: { id: paymentId, status: { in: ["PENDING", "AWAITING_CONFIRMATION"] } },
      data: { status: "SUCCESS", paidAt: new Date() },
    });
    if (claimed.count === 0) return false;
    if (Object.keys(extra).length) await tx.payment.update({ where: { id: paymentId }, data: extra });

    const pay = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const holding = await tx.holding.findUniqueOrThrow({
      where: { id: pay.holdingId },
      include: { instalments: { orderBy: { seq: "asc" } }, user: true },
    });
    const { applied } = allocatePayment(holding.instalments, pay.amount);
    for (const a of applied) {
      const line = holding.instalments.find((i) => i.id === a.id)!;
      const paidAmount = line.paidAmount + a.add;
      await tx.instalment.update({
        where: { id: a.id },
        data: { paidAmount, status: paidAmount >= line.amount ? "PAID" : "DUE", paidAt: paidAmount >= line.amount ? new Date() : undefined },
      });
    }
    const amountPaid = holding.amountPaid + pay.amount;
    const deposit = holding.instalments.find((i) => i.seq === 0);
    const depositPaid = !deposit || (applied.find((a) => a.id === deposit.id)?.add ?? 0) + deposit.paidAmount >= deposit.amount;
    let status = holding.status;
    if (amountPaid >= holding.totalPayable) status = "PAID";
    else if (depositPaid && status === "PENDING_DEPOSIT") status = "PAYING";
    await tx.holding.update({ where: { id: holding.id }, data: { amountPaid, status } });
    if (holding.plotId && depositPaid) {
      const plot = await tx.plot.findUniqueOrThrow({ where: { id: holding.plotId } });
      if (plot.status !== "SOLD") {
        await tx.plot.update({ where: { id: plot.id }, data: { status: "SOLD" } });
        await logPlotEvent(tx, { plotId: plot.id, type: "DEPOSIT_PAID", fromStatus: plot.status, toStatus: "SOLD", holdingId: holding.id, note: `Deposit paid (${pay.reference}). Plot sold.` });
      }
      if (status === "PAID" && holding.status !== "PAID") {
        await logPlotEvent(tx, { plotId: plot.id, type: "FULLY_PAID", holdingId: holding.id, note: `Paid in full (${pay.reference})` });
      }
    }
    // Commission for the marketer or staff member credited with this sale
    if (holding.soldById) {
      const profile = await tx.sellerProfile.findUnique({ where: { userId: holding.soldById } });
      if (profile && profile.commissionRate > 0) {
        await tx.commission.create({
          data: { sellerId: holding.soldById, holdingId: holding.id, paymentId: pay.id, baseAmount: pay.amount, rate: profile.commissionRate, amount: Math.round((pay.amount * profile.commissionRate) / 100) },
        });
      }
    }
    if (status === "PAID") {
      await tx.document.updateMany({ where: { holdingId: holding.id, status: "AWAITING_FULL_PAYMENT" }, data: { status: "AVAILABLE" } });
    }
    await tx.document.create({
       data: { userId: holding.userId, holdingId: holding.id, paymentId: pay.id, kind: "RECEIPT", title: `Receipt ${pay.reference}`, status: "AVAILABLE" },
    });
    // First successful payment by a referred investor earns the referrer a reward (once per referee)
    if (holding.user.referredById) {
      await tx.referralReward.upsert({
        where: { refereeId: holding.userId },
        update: {},
        create: { referrerId: holding.user.referredById, refereeId: holding.userId, holdingId: holding.id, amount: config.referralReward },
      });
    }
    return true;
  });
}

export async function markPaymentFailed(paymentId: string, reason: string) {
  await prisma.payment.updateMany({ where: { id: paymentId, status: { in: ["PENDING", "AWAITING_CONFIRMATION"] } }, data: { status: "FAILED", failureReason: reason } });
}

/** Releases the plot if a holding is cancelled before the deposit lands. */
export async function cancelHolding(holdingId: string, actorId?: string) {
  await prisma.$transaction(async (tx) => {
    const h = await tx.holding.findUniqueOrThrow({ where: { id: holdingId } });
    if (h.amountPaid > 0) throw badRequest("This purchase has payments on it and can't be cancelled here");
    await tx.holding.update({ where: { id: h.id }, data: { status: "CANCELLED" } });
    if (h.plotId) {
      await tx.plot.update({ where: { id: h.plotId }, data: { status: "AVAILABLE" } });
      await logPlotEvent(tx, { plotId: h.plotId, type: "RELEASED", fromStatus: "RESERVED", toStatus: "AVAILABLE", holdingId: h.id, actorId, note: actorId ? `Purchase ${h.reference} cancelled` : `Reservation ${h.reference} expired without a deposit` });
    }
  });
}

/** Frees plots held by purchases that never got a deposit within the hold window. */
export async function releaseStaleReservations(hours = 48) {
  const cutoff = new Date(Date.now() - hours * 3600_000);
  const stale = await prisma.holding.findMany({
    where: { status: "PENDING_DEPOSIT", amountPaid: 0, createdAt: { lt: cutoff }, payments: { none: { status: { in: ["AWAITING_CONFIRMATION", "PENDING"] }, createdAt: { gte: cutoff } } } },
    select: { id: true },
  });
  for (const h of stale) await cancelHolding(h.id).catch((e) => console.error("release", h.id, e));
  return stale.length;
}
