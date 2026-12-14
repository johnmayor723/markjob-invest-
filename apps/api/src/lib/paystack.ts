import crypto from "node:crypto";
import { config } from "../config";
import { HttpError } from "./http";

const BASE = "https://api.paystack.co";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(BASE + path, {
    ...init,
    headers: { Authorization: `Bearer ${config.paystackSecret}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = (await r.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T };
  if (!r.ok || !body.status) throw new HttpError(502, `Paystack: ${body.message ?? r.statusText}`);
  return body.data as T;
}

export interface PaystackTx {
  reference: string;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "reversed" | string;
  amount: number; // kobo
  currency: string;
  channel?: string;
  paid_at?: string;
  gateway_response?: string;
}

export function initialize(opts: { email: string; amountNaira: number; reference: string; callbackUrl: string; metadata: Record<string, unknown> }) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: opts.email,
      amount: Math.round(opts.amountNaira * 100),
      currency: "NGN",
      reference: opts.reference,
      callback_url: opts.callbackUrl,
      channels: ["card", "bank", "ussd", "bank_transfer"],
      metadata: opts.metadata,
    }),
  });
}

export function verify(reference: string) {
  return call<PaystackTx>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

export function validSignature(rawBody: Buffer, signature: string | undefined) {
  if (!signature || !config.paystackSecret) return false;
  const expected = crypto.createHmac("sha512", config.paystackSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
