import crypto from "node:crypto";
import { prisma } from "../db";
import type { Prisma } from "@prisma/client";

/** Sales code clients use at sign-up, e.g. MJA-4821 (independent) or MJS-1934 (staff). */
export async function newSellerCode(type: "STAFF" | "INDEPENDENT") {
  for (;;) {
    const code = `${type === "STAFF" ? "MJS" : "MJA"}-${crypto.randomInt(1000, 99999)}`;
    if (!(await prisma.sellerProfile.findUnique({ where: { code } }))) return code;
  }
}

/** A seller can be credited with sales once approved and onboarded. */
export function sellerIsActive(p?: { status: string } | null) {
  return p?.status === "ACTIVE";
}

export function onboardingSteps(u: { kycStatus: string; sellerProfile: { status: string; bankName: string | null; accountNumber: string | null; agreementAcceptedAt: Date | null; type: string } | null }) {
  const p = u.sellerProfile;
  const steps = [
    { key: "application", label: "Application received", done: true },
    { key: "id", label: "Identity check (ID upload)", done: u.kycStatus === "PENDING" || u.kycStatus === "APPROVED", approved: u.kycStatus === "APPROVED" },
    { key: "bank", label: "Bank details for commission payouts", done: Boolean(p?.bankName && p?.accountNumber) },
    { key: "agreement", label: "Marketer agreement accepted", done: Boolean(p?.agreementAcceptedAt) },
    { key: "approval", label: "Approved by Markjob", done: p?.status === "ACTIVE" },
  ];
  return { steps, complete: steps.every((s) => s.done) };
}

/** Performance figures for one or more sellers over an optional period. */
export async function performance(sellerIds: string[], from?: Date, to?: Date) {
  const period = from || to ? { gte: from, lte: to } : undefined;
  const [clients, newClients, sales, collected, balances, comm] = await Promise.all([
    prisma.user.groupBy({ by: ["assignedSellerId"], where: { assignedSellerId: { in: sellerIds } }, _count: true }),
    prisma.user.groupBy({ by: ["assignedSellerId"], where: { assignedSellerId: { in: sellerIds }, ...(period ? { createdAt: period } : {}) }, _count: true }),
    prisma.holding.groupBy({ by: ["soldById"], where: { soldById: { in: sellerIds }, status: { not: "CANCELLED" }, ...(period ? { purchasedAt: period } : {}) }, _count: true, _sum: { purchasePrice: true } }),
    prisma.payment.findMany({ where: { status: "SUCCESS", holding: { soldById: { in: sellerIds } }, ...(period ? { paidAt: period } : {}) }, select: { amount: true, holding: { select: { soldById: true } } } }),
    prisma.holding.findMany({ where: { soldById: { in: sellerIds }, status: { in: ["PENDING_DEPOSIT", "PAYING"] } }, select: { soldById: true, totalPayable: true, amountPaid: true } }),
    prisma.commission.groupBy({ by: ["sellerId", "status"], where: { sellerId: { in: sellerIds }, ...(period ? { createdAt: period } : {}) }, _sum: { amount: true } }),
  ]);
  const buyers = await prisma.user.groupBy({ by: ["assignedSellerId"], where: { assignedSellerId: { in: sellerIds }, holdings: { some: { status: { not: "CANCELLED" } } } }, _count: true });
  const map = new Map<string, ReturnType<typeof empty>>();
  function empty() {
    return { clients: 0, newClients: 0, buyingClients: 0, sales: 0, salesValue: 0, collected: 0, outstanding: 0, commissionEarned: 0, commissionPending: 0, commissionApproved: 0, commissionPaid: 0, conversion: 0 };
  }
  for (const id of sellerIds) map.set(id, empty());
  for (const r of clients) if (r.assignedSellerId) map.get(r.assignedSellerId)!.clients = r._count;
  for (const r of newClients) if (r.assignedSellerId) map.get(r.assignedSellerId)!.newClients = r._count;
  for (const r of buyers) if (r.assignedSellerId) map.get(r.assignedSellerId)!.buyingClients = r._count;
  for (const r of sales) if (r.soldById) { const m = map.get(r.soldById)!; m.sales = r._count; m.salesValue = r._sum.purchasePrice ?? 0; }
  for (const p of collected) if (p.holding.soldById) map.get(p.holding.soldById)!.collected += p.amount;
  for (const h of balances) if (h.soldById) map.get(h.soldById)!.outstanding += h.totalPayable - h.amountPaid;
  for (const c of comm) {
    const m = map.get(c.sellerId)!; const a = c._sum.amount ?? 0;
    if (c.status === "VOID") continue;
    m.commissionEarned += a;
    if (c.status === "PENDING") m.commissionPending += a;
    if (c.status === "APPROVED") m.commissionApproved += a;
    if (c.status === "PAID") m.commissionPaid += a;
  }
  for (const m of map.values()) m.conversion = m.clients ? Math.round((m.buyingClients / m.clients) * 1000) / 10 : 0;
  return map;
}

export const sellerSelect = {
  id: true, firstName: true, lastName: true, email: true, phone: true, role: true, kycStatus: true, createdAt: true,
  sellerProfile: true,
} satisfies Prisma.UserSelect;
