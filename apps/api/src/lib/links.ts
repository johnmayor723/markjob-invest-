import crypto from "node:crypto";
import type { Request } from "express";
import { config } from "../config";
import { HttpError } from "./http";

/** Short-lived signed links, so the phone app's browser can open a private file without a session. */
const mac = (kind: string, body: string) => crypto.createHmac("sha256", config.jwtAccessSecret).update(`${kind}:${body}`).digest("base64url");

export function signedLink(req: Request, kind: string, data: Record<string, string>, minutes = 5) {
  const body = Buffer.from(JSON.stringify({ ...data, e: Date.now() + minutes * 60_000 })).toString("base64url");
  return `${req.protocol}://${req.get("host")}/v1/files/${kind}/${body}.${mac(kind, body)}`;
}

export function readLink<T>(kind: string, token: string): T {
  const [body, m] = token.split(".");
  const want = body ? mac(kind, body) : "";
  if (!body || !m || m.length !== want.length || !crypto.timingSafeEqual(Buffer.from(m), Buffer.from(want))) throw new HttpError(403, "This link isn't valid");
  const t = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { e: number };
  if (t.e < Date.now()) throw new HttpError(403, "This link has expired. Open it again from the app.");
  return t;
}
