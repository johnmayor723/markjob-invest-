import { Router, raw } from "express";
import { initPaymentSchema, manualPaymentSchema } from "@markjob/shared";
import { prisma } from "../db";
import { config, mockPaymentsEnabled } from "../config";
import { HttpError, badRequest, notFound, parse } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { makeReference } from "../lib/tokens";
import { relPath, uploader } from "../lib/upload";
import * as paystack from "../lib/paystack";
import { applySuccessfulPayment, markPaymentFailed } from "../services/holdings";
import { audit } from "../lib/audit";

export const paymentsRouter = Router();
export const webhookRouter = Router();

async function payableHolding(userId: string, holdingId: string) {
  const h = await prisma.holding.findFirst({ where: { id: holdingId, userId }, include: { instalments: { orderBy: { seq: "asc" } }, user: true } });
  if (!h) throw notFound("Property not found");
  if (h.status === "CANCELLED") throw badRequest("This purchase was cancelled");
  const balance = h.totalPayable - h.amountPaid;
  if (balance <= 0) throw badRequest("This property is already fully paid");
  return { h, balance };
}

function nextDue(h: { instalments: { amount: number; paidAmount: number; status: string }[] }) {
  const n = h.instalments.find((i) => i.status === "DUE");
  return n ? n.amount - n.paidAmount : 0;
}

paymentsRouter.post("/initialize", requireAuth, async (req, res) => {
  const input = parse(initPaymentSchema, req.body);
  const { h, balance } = await payableHolding(req.auth!.userId, input.holdingId);
  const amount = input.amount ?? nextDue(h);
  if (amount > balance) throw badRequest(`The most you can pay is the balance of ₦${balance.toLocaleString("en-NG")}`);
  if (h.status === "PENDING_DEPOSIT") {
    const deposit = h.instalments[0];
    if (amount < deposit.amount - deposit.paidAmount) throw badRequest("Your first payment must cover the initial deposit");
  }
  if (amount < 1000) throw badRequest("The minimum payment is ₦1,000");
  const reference = makeReference("MJP");
  const provider = config.paystackSecret ? "PAYSTACK" : mockPaymentsEnabled ? "MOCK" : null;
  if (!provider) throw new HttpError(503, "Online payments are not configured");
  const payment = await prisma.payment.create({ data: { reference, holdingId: h.id, userId: h.userId, amount, provider } });
  const callbackUrl = `${config.webUrl}/portal/payments/callback`;
  if (provider === "MOCK") {
    return void res.status(201).json({ reference, authorizationUrl: `${config.webUrl}/checkout/mock?reference=${reference}`, mock: true });
  }
  try {
    const init = await paystack.initialize({ email: h.user.email, amountNaira: amount, reference, callbackUrl, metadata: { holdingId: h.id, paymentId: payment.id } });
    res.status(201).json({ reference, authorizationUrl: init.authorization_url });
  } catch (e) {
    await markPaymentFailed(payment.id, "Could not start checkout");
    throw e;
  }
});

/** Called by the web app after Paystack redirects back. Safe to call repeatedly. */
paymentsRouter.get("/verify/:reference", requireAuth, async (req, res) => {
  const p = await prisma.payment.findFirst({ where: { reference: req.params.reference, userId: req.auth!.userId } });
  if (!p) throw notFound("Payment not found");
  if (p.status === "PENDING" && p.provider === "PAYSTACK") {
    const tx = await paystack.verify(p.reference);
    await settleFromGateway(p.id, p.amount, tx);
  }
  const fresh = await prisma.payment.findUniqueOrThrow({ where: { id: p.id } });
  res.json({ payment: fresh });
});

async function settleFromGateway(paymentId: string, expectedAmount: number, tx: paystack.PaystackTx) {
  if (tx.status === "success") {
    if (tx.amount !== expectedAmount * 100 || tx.currency !== "NGN") {
      await markPaymentFailed(paymentId, `Amount mismatch: got ${tx.amount / 100} ${tx.currency}`);
      return;
    }
    await applySuccessfulPayment(paymentId, { channel: tx.channel ?? null, gatewayData: tx as never });
  } else if (["failed", "abandoned", "reversed"].includes(tx.status)) {
    await markPaymentFailed(paymentId, tx.gateway_response ?? tx.status);
  }
}

const proofUpload = uploader("proofs").single("proof");
paymentsRouter.post("/bank-transfer", requireAuth, proofUpload, async (req, res) => {
  const input = parse(manualPaymentSchema, req.body);
  const { h, balance } = await payableHolding(req.auth!.userId, input.holdingId);
  if (input.amount > balance) throw badRequest("That's more than the balance on this property");
  const payment = await prisma.payment.create({
    data: {
      reference: makeReference("MJT"),
      holdingId: h.id,
      userId: h.userId,
      amount: input.amount,
      provider: "BANK_TRANSFER",
      status: "AWAITING_CONFIRMATION",
      bankReference: input.bankReference,
      proofFile: relPath("proofs", req.file) ?? null,
    },
  });
  await audit(req.auth!.userId, "payment.bank_transfer", "Payment", payment.id);
  res.status(201).json({ payment });
});

/** Development only: completes a mock checkout. Disabled when a Paystack key is set or in production. */
paymentsRouter.post("/mock/:reference/complete", requireAuth, async (req, res) => {
  if (!mockPaymentsEnabled) throw notFound();
  const p = await prisma.payment.findFirst({ where: { reference: req.params.reference, userId: req.auth!.userId, provider: "MOCK" } });
  if (!p) throw notFound("Payment not found");
  if (req.body?.outcome === "fail") await markPaymentFailed(p.id, "Declined (test)");
  else await applySuccessfulPayment(p.id, { channel: "card" });
  res.json({ payment: await prisma.payment.findUniqueOrThrow({ where: { id: p.id } }) });
});

webhookRouter.post("/paystack", raw({ type: "application/json" }), async (req, res) => {
  const body = req.body as Buffer;
  if (!paystack.validSignature(body, req.header("x-paystack-signature"))) {
    res.status(401).end();
    return;
  }
  const event = JSON.parse(body.toString("utf8")) as { event: string; data: paystack.PaystackTx };
  if (event.event === "charge.success") {
    const p = await prisma.payment.findUnique({ where: { reference: event.data.reference } });
    // Re-verify with Paystack rather than trusting the payload alone
    if (p && p.status === "PENDING") await settleFromGateway(p.id, p.amount, await paystack.verify(p.reference));
  }
  res.status(200).end();
});
