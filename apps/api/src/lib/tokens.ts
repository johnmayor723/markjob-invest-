import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { config } from "../config";
import { prisma } from "../db";
import type { Role } from "@prisma/client";

export interface AccessClaims {
  sub: string;
  role: Role;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 11);
export const checkPassword = (p: string, h: string) => bcrypt.compare(p, h);
export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");

export function signAccess(user: { id: string; role: Role }) {
  return jwt.sign({ role: user.role } satisfies Omit<AccessClaims, "sub">, config.jwtAccessSecret, {
    subject: user.id,
    expiresIn: config.accessTtlSeconds,
  });
}

export function verifyAccess(token: string): AccessClaims {
  const p = jwt.verify(token, config.jwtAccessSecret) as jwt.JwtPayload;
  return { sub: String(p.sub), role: p.role as Role };
}

export async function issueTokens(user: { id: string; role: Role }) {
  const refreshToken = randomToken(48);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + config.refreshTtlDays * 864e5),
    },
  });
  return { accessToken: signAccess(user), refreshToken, expiresIn: config.accessTtlSeconds };
}

/** Rotates a refresh token. Reuse of a revoked token revokes every session for that user. */
export async function rotateRefresh(token: string) {
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!row) return null;
  if (row.revokedAt) {
    await prisma.refreshToken.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return null;
  }
  if (row.expiresAt < new Date()) return null;
  await prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
  return { user: row.user, tokens: await issueTokens(row.user) };
}

export function makeReferralCode(firstName: string) {
  const base = firstName.replace(/[^a-z]/gi, "").toUpperCase().slice(0, 6) || "MJ";
  return `${base}${crypto.randomInt(100, 9999)}`;
}

export function makeReference(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}
