import crypto from "node:crypto";
import type { Role } from "@prisma/client";
import { prisma } from "../db";
import { config } from "../config";
import { hashPassword, makeReferralCode, randomToken, sha256 } from "../lib/tokens";
import { sendMail } from "../lib/mailer";

/** A link that lets a person invited by Markjob choose their own password. Valid for 7 days. */
export async function setPasswordLink(userId: string) {
  const token = randomToken();
  await prisma.passwordResetToken.create({ data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 7 * 24 * 3600_000) } });
  return `${config.webUrl}/reset-password?token=${token}&welcome=1`;
}

/** Creates an account for someone else (staff, marketer or a marketer's client) and emails them a set-password link. */
export async function createInvitedUser(input: { firstName: string; lastName: string; email: string; phone: string; role: Role; assignedSellerId?: string }, invitedBy: string) {
  let referralCode = makeReferralCode(input.firstName);
  while (await prisma.user.findUnique({ where: { referralCode } })) referralCode = makeReferralCode(input.firstName);
  const user = await prisma.user.create({
    data: {
      ...input,
      // Unknown random password: the person sets their own through the link
      passwordHash: await hashPassword(crypto.randomBytes(24).toString("hex")),
      referralCode,
    },
  });
  const link = await setPasswordLink(user.id);
  await sendMail(user.email, "Your Markjob account", `${invitedBy} created a Markjob account for you.\nChoose your password here (valid for 7 days):\n${link}`);
  return { user, link };
}
