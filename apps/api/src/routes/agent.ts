import { Router } from "express";
import { agentClientSchema, onboardingSchema } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, badRequest, notFound, parse, str } from "../lib/http";
import { requireAuth, requirePerm as P } from "../middleware/auth";
import { audit } from "../lib/audit";
import { config } from "../config";
import { createInvitedUser } from "../services/accounts";
import { onboardingSteps, performance, sellerSelect } from "../services/sellers";
import { publicUser } from "./auth";
import { plotAudit } from "./sales";

/** Sales portal for staff and independent marketers: only their own clients, sales and commission. */
export const agentRouter = Router();
agentRouter.use(requireAuth, P("sales.own"));

async function me(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: sellerSelect });
  if (!u?.sellerProfile) throw new HttpError(403, "Your sales account hasn't been set up yet. Please contact Markjob.");
  return u as typeof u & { sellerProfile: NonNullable<typeof u.sellerProfile> };
}

agentRouter.get("/me", async (req, res) => {
  const u = await me(req.auth!.userId);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [all, month] = await Promise.all([performance([u.id]), performance([u.id], monthStart)]);
  res.json({
    seller: u,
    onboarding: onboardingSteps(u),
    performance: { allTime: all.get(u.id), thisMonth: month.get(u.id) },
    shareLink: `${config.webUrl}/register?agent=${u.sellerProfile.code}`,
  });
});

agentRouter.put("/onboarding", async (req, res) => {
  const u = await me(req.auth!.userId);
  const input = parse(onboardingSchema, req.body);
  await prisma.sellerProfile.update({
    where: { userId: u.id },
    data: {
      bankName: input.bankName,
      accountName: input.accountName,
      accountNumber: input.accountNumber,
      region: input.region || u.sellerProfile.region,
      agreementAcceptedAt: u.sellerProfile.agreementAcceptedAt ?? new Date(),
    },
  });
  await audit(u.id, "seller.onboarding", "User", u.id);
  res.json({ ok: true });
});

agentRouter.get("/clients", async (req, res) => {
  const clients = await prisma.user.findMany({
    where: { assignedSellerId: req.auth!.userId },
    orderBy: { createdAt: "desc" },
    include: { holdings: { where: { status: { not: "CANCELLED" } }, select: { totalPayable: true, amountPaid: true, unitLabel: true, status: true } } },
  });
  res.json({
    clients: clients.map((c) => ({
      ...publicUser(c),
      holdings: c.holdings,
      paid: c.holdings.reduce((s, h) => s + h.amountPaid, 0),
      balance: c.holdings.reduce((s, h) => s + h.totalPayable - h.amountPaid, 0),
    })),
  });
});

agentRouter.post("/clients", async (req, res) => {
  const u = await me(req.auth!.userId);
  if (u.sellerProfile.status !== "ACTIVE") throw new HttpError(403, "You can add clients once Markjob approves your account");
  const input = parse(agentClientSchema, req.body);
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    throw new HttpError(409, "This person already has a Markjob account. Ask Markjob to link them to you.", { email: ["Already registered"] });
  }
  const { user, link } = await createInvitedUser({ ...input, role: "INVESTOR", assignedSellerId: u.id }, `${u.firstName} ${u.lastName} of Markjob Real Estate`);
  await audit(u.id, "agent.client.create", "User", user.id);
  res.status(201).json({ client: publicUser(user), setPasswordLink: link });
});

agentRouter.get("/sales", async (req, res) => {
  const sales = await prisma.holding.findMany({
    where: { soldById: req.auth!.userId },
    orderBy: { purchasedAt: "desc" },
    include: { user: { select: { firstName: true, lastName: true } }, plot: { select: { id: true, number: true, sizeSqm: true } }, estate: { select: { name: true } } },
  });
  res.json({
    sales: sales.map((h) => ({ id: h.id, reference: h.reference, unitLabel: h.unitLabel, status: h.status, purchasedAt: h.purchasedAt, purchasePrice: h.purchasePrice, totalPayable: h.totalPayable, amountPaid: h.amountPaid, balance: h.totalPayable - h.amountPaid, client: h.user, plot: h.plot, estate: h.estate })),
  });
});

agentRouter.get("/commissions", async (req, res) => {
  const commissions = await prisma.commission.findMany({
    where: { sellerId: req.auth!.userId },
    orderBy: { createdAt: "desc" },
    include: { holding: { select: { reference: true, unitLabel: true, user: { select: { firstName: true, lastName: true } } } }, payment: { select: { reference: true, paidAt: true } } },
  });
  res.json({ commissions });
});

/** Plot check: anyone in sales sees whether a plot is free; full details only for plots they sold. */
agentRouter.get("/plots", async (req, res) => {
  const estateId = str(req.query.estateId);
  const number = Number(str(req.query.number));
  if (!estateId || !Number.isInteger(number)) throw badRequest("Choose an estate and enter a plot number");
  const plot = await prisma.plot.findFirst({ where: { estateId, number }, include: { estate: { select: { name: true } }, holdings: { where: { status: { not: "CANCELLED" } }, select: { soldById: true } } } });
  if (!plot) throw notFound(`There is no plot ${number} in this estate`);
  const mine = plot.holdings.some((h) => h.soldById === req.auth!.userId);
  if (mine) return res.json({ mine: true, ...(await plotAudit(plot.id)) });
  res.json({ mine: false, plot: { id: plot.id, number: plot.number, sizeSqm: plot.sizeSqm, status: plot.status, estate: plot.estate } });
});
