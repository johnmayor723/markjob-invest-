import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, parse } from "../lib/http";
import { checkPassword, hashPassword, issueTokens, makeReferralCode, randomToken, rotateRefresh, sha256 } from "../lib/tokens";
import { requireAuth } from "../middleware/auth";
import { sendMail } from "../lib/mailer";
import { config } from "../config";
import { audit } from "../lib/audit";

export const authRouter = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: config.env === "test" ? 1000 : 30, standardHeaders: true, legacyHeaders: false });
authRouter.use(["/login", "/register", "/forgot-password", "/reset-password"], limiter);

export const publicUser = (u: { id: string; email: string; phone: string; firstName: string; lastName: string; role: string; kycStatus: string; referralCode: string; address?: string | null; nextOfKinName?: string | null; nextOfKinPhone?: string | null; createdAt: Date }) => ({
  id: u.id,
  email: u.email,
  phone: u.phone,
  firstName: u.firstName,
  lastName: u.lastName,
  role: u.role,
  kycStatus: u.kycStatus,
  referralCode: u.referralCode,
  address: u.address ?? null,
  nextOfKinName: u.nextOfKinName ?? null,
  nextOfKinPhone: u.nextOfKinPhone ?? null,
  createdAt: u.createdAt,
});

authRouter.post("/register", async (req, res) => {
  const input = parse(registerSchema, req.body);
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    throw new HttpError(409, "An account with this email already exists", { email: ["Already registered"] });
  }
  let referredById: string | undefined;
  if (input.referralCode) {
    const ref = await prisma.user.findUnique({ where: { referralCode: input.referralCode.toUpperCase() } });
    if (!ref) throw new HttpError(422, "That referral code isn't valid", { referralCode: ["Not found"] });
    referredById = ref.id;
  }
  // A marketer's sales code links the new client to that marketer
  let assignedSellerId: string | undefined;
  if (input.agentCode) {
    const sp = await prisma.sellerProfile.findUnique({ where: { code: input.agentCode.toUpperCase() } });
    if (sp?.status === "ACTIVE") assignedSellerId = sp.userId;
  }
  let referralCode = makeReferralCode(input.firstName);
  while (await prisma.user.findUnique({ where: { referralCode } })) referralCode = makeReferralCode(input.firstName);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      phone: input.phone,
      firstName: input.firstName,
      lastName: input.lastName,
      passwordHash: await hashPassword(input.password),
      referralCode,
      referredById,
      assignedSellerId,
    },
  });
  await audit(user.id, "register", "User", user.id);
  res.status(201).json({ user: publicUser(user), ...(await issueTokens(user)) });
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await checkPassword(password, user.passwordHash))) throw new HttpError(401, "Email or password is wrong");
  const sp = await prisma.sellerProfile.findUnique({ where: { userId: user.id }, select: { status: true } });
  if (sp?.status === "SUSPENDED") throw new HttpError(403, "This account is suspended. Please contact Markjob.");
  res.json({ user: publicUser(user), ...(await issueTokens(user)) });
});

authRouter.post("/refresh", async (req, res) => {
  const token = typeof req.body?.refreshToken === "string" ? req.body.refreshToken : "";
  const r = token ? await rotateRefresh(token) : null;
  if (!r) throw new HttpError(401, "Session expired, please sign in again");
  res.json({ user: publicUser(r.user), ...r.tokens });
});

authRouter.post("/logout", async (req, res) => {
  const token = typeof req.body?.refreshToken === "string" ? req.body.refreshToken : "";
  if (token) await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(token), revokedAt: null }, data: { revokedAt: new Date() } });
  res.status(204).end();
});

authRouter.post("/forgot-password", async (req, res) => {
  const { email } = parse(forgotSchema, req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomToken();
    await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) } });
    await sendMail(user.email, "Reset your Markjob password", `Open this link within an hour to choose a new password:\n${config.webUrl}/reset-password?token=${token}`);
  }
  // Same answer either way so the form can't be used to discover accounts
  res.json({ ok: true });
});

authRouter.post("/reset-password", async (req, res) => {
  const { token, password } = parse(resetSchema, req.body);
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) throw new HttpError(400, "This reset link has expired. Request a new one.");
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password) } }),
    prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.refreshToken.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) throw new HttpError(401, "Please sign in");
  res.json({ user: publicUser(user) });
});
