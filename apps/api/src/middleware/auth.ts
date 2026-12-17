import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { verifyAccess } from "../lib/tokens";
import { HttpError } from "../lib/http";
import { can, type Permission } from "@markjob/shared";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: { userId: string; role: Role };
    }
  }
}

function readToken(req: Request) {
  const h = req.headers.authorization;
  if (h?.startsWith("Bearer ")) return h.slice(7);
  return null;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const t = readToken(req);
  if (!t) return next(new HttpError(401, "Please sign in"));
  try {
    const c = verifyAccess(t);
    req.auth = { userId: c.sub, role: c.role };
    next();
  } catch {
    next(new HttpError(401, "Session expired"));
  }
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(new HttpError(401, "Please sign in"));
    if (!roles.includes(req.auth.role)) return next(new HttpError(403, "You don't have access to this"));
    next();
  };

/** Passes when the signed-in user's role has any of the given permissions. */
export const requirePerm =
  (...perms: Permission[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(new HttpError(401, "Please sign in"));
    if (!perms.some((p) => can(req.auth!.role, p))) return next(new HttpError(403, "You don't have access to this"));
    next();
  };

export const has = (req: Request, p: Permission) => can(req.auth?.role, p);
