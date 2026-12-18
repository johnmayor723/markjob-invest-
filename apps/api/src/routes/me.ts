import { Router } from "express";
import fs from "node:fs";
import { readLink, signedLink } from "../lib/links";
import { createHoldingSchema, kycSchema, profileSchema } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, badRequest, notFound, parse } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { absPath, relPath, uploader } from "../lib/upload";
import { audit } from "../lib/audit";
import { publicUser } from "./auth";
import { cancelHolding, createHolding, holdingInclude, portfolio, summarize } from "../services/holdings";
import { renderDocument } from "../services/documents";

export const meRouter = Router();
meRouter.use(requireAuth);

meRouter.patch("/profile", async (req, res) => {
  const input = parse(profileSchema, req.body);
  const user = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: { ...input, address: input.address || null, nextOfKinName: input.nextOfKinName || null, nextOfKinPhone: input.nextOfKinPhone || null },
  });
  res.json({ user: publicUser(user) });
});

const kycUpload = uploader("kyc").fields([{ name: "idFile", maxCount: 1 }, { name: "selfieFile", maxCount: 1 }]);
meRouter.post("/kyc", kycUpload, async (req, res) => {
  const input = parse(kycSchema, req.body);
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  const idFile = files?.idFile?.[0];
  if (!idFile) throw new HttpError(422, "Upload a photo or scan of your ID", { idFile: ["Required"] });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.auth!.userId } });
  if (user.kycStatus === "APPROVED") throw badRequest("Your identity is already verified");
  await prisma.$transaction([
    prisma.kycSubmission.create({
      data: {
        userId: user.id,
        idType: input.idType,
        idNumber: input.idNumber,
        bvnLast4: input.bvnLast4 || null,
        idFile: relPath("kyc", idFile)!,
        selfieFile: relPath("kyc", files?.selfieFile?.[0]) ?? null,
      },
    }),
    prisma.user.update({ where: { id: user.id }, data: { kycStatus: "PENDING" } }),
  ]);
  await audit(user.id, "kyc.submit", "User", user.id);
  res.status(201).json({ kycStatus: "PENDING" });
});

meRouter.get("/kyc", async (req, res) => {
  const last = await prisma.kycSubmission.findFirst({
    where: { userId: req.auth!.userId },
    orderBy: { createdAt: "desc" },
    select: { idType: true, status: true, reviewNote: true, createdAt: true, reviewedAt: true },
  });
  res.json({ submission: last });
});

meRouter.get("/portfolio", async (req, res) => {
  const holdings = await prisma.holding.findMany({ where: { userId: req.auth!.userId }, include: holdingInclude, orderBy: { purchasedAt: "asc" } });
  const p = portfolio(holdings);
  // Combined value history for the dashboard chart: sum of every holding's value at each change date
  const dates = [...new Set(p.holdings.flatMap((h) => h.valueHistory.map((v) => +new Date(v.date))))].sort((a, b) => a - b);
  const series = dates.map((t) => {
    let value = 0;
    let invested = 0;
    for (const h of p.holdings) {
      if (+new Date(h.purchasedAt) > t) continue;
      invested += h.purchasePrice;
      const pts = h.valueHistory.filter((v) => +new Date(v.date) <= t);
      value += pts[pts.length - 1].value;
    }
    return { date: new Date(t), value, invested };
  });
  res.json({ ...p, series });
});

meRouter.get("/holdings/:id", async (req, res) => {
  const h = await prisma.holding.findFirst({ where: { id: req.params.id, userId: req.auth!.userId }, include: holdingInclude });
  if (!h) throw notFound("Property not found");
  const [payments, documents, updates] = await Promise.all([
    prisma.payment.findMany({ where: { holdingId: h.id }, orderBy: { createdAt: "desc" } }),
    prisma.document.findMany({ where: { holdingId: h.id }, orderBy: { createdAt: "asc" } }),
    prisma.constructionUpdate.findMany({
      where: { estateId: h.estateId, OR: [{ propertyTypeId: null }, { propertyTypeId: h.propertyTypeId }] },
      orderBy: { publishedAt: "desc" },
      take: 6,
    }),
  ]);
  res.json({ holding: summarize(h), payments, documents, updates });
});

meRouter.post("/holdings", async (req, res) => {
  const input = parse(createHoldingSchema, req.body);
  const h = await createHolding(req.auth!.userId, input);
  await audit(req.auth!.userId, "holding.create", "Holding", h.id);
  res.status(201).json({ holding: { id: h.id, reference: h.reference } });
});

meRouter.post("/holdings/:id/cancel", async (req, res) => {
  const h = await prisma.holding.findFirst({ where: { id: req.params.id, userId: req.auth!.userId } });
  if (!h) throw notFound();
  await cancelHolding(h.id);
  await audit(req.auth!.userId, "holding.cancel", "Holding", h.id);
  res.json({ ok: true });
});

meRouter.get("/payments", async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: { userId: req.auth!.userId },
    orderBy: { createdAt: "desc" },
    include: { holding: { select: { id: true, unitLabel: true } } },
  });
  res.json({ payments });
});

meRouter.get("/documents", async (req, res) => {
  const documents = await prisma.document.findMany({
    where: { userId: req.auth!.userId, OR: [{ holdingId: null }, { holding: { status: { not: "CANCELLED" } } }] },
    orderBy: { createdAt: "desc" },
    include: { holding: { select: { id: true, unitLabel: true } } },
  });
  res.json({ documents: documents.map(({ file, ...d }) => ({ ...d, hasFile: Boolean(file) })) });
});

/** A link that opens one document for 5 minutes without a session, for the phone app's browser. */
meRouter.get("/documents/:id/link", async (req, res) => {
  const d = await prisma.document.findFirst({ where: { id: req.params.id, userId: req.auth!.userId } });
  if (!d) throw notFound("Document not found");
  if (d.status !== "AVAILABLE") throw new HttpError(403, "This document is released once the property is fully paid");
  res.json({ url: signedLink(req, "doc", { d: d.id, u: req.auth!.userId }) });
});

meRouter.get("/documents/:id/download", async (req, res) => {
  await sendDocument(req.params.id, req.auth!.userId, res);
});

/** Opens a document from a signed link (mounted at /v1/files). */
export const filesRouter = Router();
filesRouter.get("/doc/:token", async (req, res) => {
  const t = readLink<{ d: string; u: string }>("doc", req.params.token);
  await sendDocument(t.d, t.u, res);
});
filesRouter.get("/proof/:token", async (req, res) => {
  const t = readLink<{ p: string }>("proof", req.params.token);
  const p = absPath(t.p);
  if (!fs.existsSync(p)) throw notFound("File missing");
  res.sendFile(p);
});

async function sendDocument(id: string, userId: string, res: import("express").Response) {
  const d = await prisma.document.findFirst({
    where: { id, userId },
    include: { user: true, holding: { include: { plan: true, instalments: { orderBy: { seq: "asc" } } } } },
  });
  if (!d) throw notFound("Document not found");
  if (d.status !== "AVAILABLE") throw new HttpError(403, "This document is released once the property is fully paid");
  if (d.file) {
    const p = absPath(d.file);
    if (!fs.existsSync(p)) throw notFound("File missing");
    res.download(p, `${d.title}${p.slice(p.lastIndexOf("."))}`);
    return;
  }
  const payment = d.paymentId ? await prisma.payment.findUnique({ where: { id: d.paymentId } }) : null;
  res.type("html").send(renderDocument({ ...d, payment }));
}

meRouter.get("/updates", async (req, res) => {
  const holdings = await prisma.holding.findMany({ where: { userId: req.auth!.userId, status: { not: "CANCELLED" } }, select: { estateId: true, propertyTypeId: true } });
  if (!holdings.length) return void res.json({ updates: [] });
  const updates = await prisma.constructionUpdate.findMany({
    where: {
      OR: holdings.map((h) => ({ estateId: h.estateId, OR: [{ propertyTypeId: null }, { propertyTypeId: h.propertyTypeId }] })),
    },
    orderBy: { publishedAt: "desc" },
    take: 30,
    include: { estate: { select: { name: true } }, propertyType: { select: { name: true } } },
  });
  res.json({ updates });
});

meRouter.get("/referrals", async (req, res) => {
  const [user, referred, rewards] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: req.auth!.userId }, select: { referralCode: true } }),
    prisma.user.findMany({ where: { referredById: req.auth!.userId }, select: { firstName: true, createdAt: true, rewardsAsReferee: { select: { status: true, amount: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.referralReward.aggregate({ where: { referrerId: req.auth!.userId }, _sum: { amount: true } }),
  ]);
  res.json({
    referralCode: user.referralCode,
    totalEarned: rewards._sum.amount ?? 0,
    referred: referred.map((r) => ({ firstName: r.firstName, joinedAt: r.createdAt, reward: r.rewardsAsReferee[0] ?? null })),
  });
});

/** Construction photos are public to holders of that estate; served by file name. */
meRouter.get("/files/updates/:name", async (req, res) => {
  const name = req.params.name;
  if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(name)) throw notFound();
  const p = absPath(`updates/${name}`);
  if (!fs.existsSync(p)) throw notFound();
  res.sendFile(p);
});
