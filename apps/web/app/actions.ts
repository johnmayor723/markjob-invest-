"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isBackOffice, isSeller, loginSchema, marketerApplySchema, registerSchema } from "@markjob/shared";
import { api, ApiError } from "@/lib/api";
import { AT_COOKIE, RT_COOKIE } from "@/lib/config";
import { cookieOpts } from "@/lib/cookies";
import type { User } from "@/lib/types";

export interface FormState {
  error?: string;
  fields?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  ok?: boolean;
}

interface Tokens { accessToken: string; refreshToken: string; expiresIn: number; user: User }

async function setSession(t: Tokens) {
  const c = await cookies();
  c.set(AT_COOKIE, t.accessToken, cookieOpts(t.expiresIn));
  c.set(RT_COOKIE, t.refreshToken, cookieOpts(30 * 86400));
}

const safeNext = (n: FormDataEntryValue | null, fallback: string) => {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
};

export async function loginAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = { email: String(form.get("email") ?? "") };
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors, values };
  let t: Tokens;
  try {
    t = await api<Tokens>("/v1/auth/login", { method: "POST", body: JSON.stringify(parsed.data), auth: false });
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : "Couldn't sign you in. Try again.", values };
  }
  await setSession(t);
  redirect(safeNext(form.get("next"), isBackOffice(t.user.role) ? "/admin" : isSeller(t.user.role) ? "/agent" : "/portal"));
}

export async function registerAction(_prev: FormState, form: FormData): Promise<FormState> {
  const raw = Object.fromEntries(["firstName", "lastName", "email", "phone", "password", "referralCode", "agentCode"].map((k) => [k, String(form.get(k) ?? "")]));
  const { password: _pw, ...values } = raw;
  if (form.get("terms") !== "on") return { fields: { terms: ["Please accept the terms to continue"] }, values };
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors, values };
  let t: Tokens;
  try {
    t = await api<Tokens>("/v1/auth/register", { method: "POST", body: JSON.stringify(parsed.data), auth: false });
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message, fields: e.details, values };
    return { error: "Couldn't create your account. Try again.", values };
  }
  await setSession(t);
  redirect(safeNext(form.get("next"), "/portal/profile?welcome=1"));
}

export async function marketerApplyAction(_prev: FormState, form: FormData): Promise<FormState> {
  const raw = Object.fromEntries(["firstName", "lastName", "email", "phone", "password", "region", "experience"].map((k) => [k, String(form.get(k) ?? "")]));
  const { password: _pw, ...values } = raw;
  if (form.get("terms") !== "on") return { fields: { terms: ["Please accept the terms to continue"] }, values };
  const parsed = marketerApplySchema.safeParse(raw);
  if (!parsed.success) return { fields: parsed.error.flatten().fieldErrors, values };
  let t: Tokens;
  try {
    t = await api<Tokens>("/v1/marketers/apply", { method: "POST", body: JSON.stringify(parsed.data), auth: false });
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message, fields: e.details, values };
    return { error: "Couldn't send your application. Try again.", values };
  }
  await setSession(t);
  redirect("/agent/onboarding?welcome=1");
}

export async function logoutAction() {
  const c = await cookies();
  const rt = c.get(RT_COOKIE)?.value;
  if (rt) await api("/v1/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: rt }), auth: false }).catch(() => undefined);
  c.delete(AT_COOKIE);
  c.delete(RT_COOKIE);
  redirect("/");
}

export async function forgotAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "");
  try {
    await api("/v1/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }), auth: false });
  } catch (e) {
    if (e instanceof ApiError && e.status === 422) return { fields: { email: ["Enter a valid email"] }, values: { email } };
  }
  return { ok: true };
}

export async function resetAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    await api("/v1/auth/reset-password", { method: "POST", body: JSON.stringify({ token: form.get("token"), password: form.get("password") }), auth: false });
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message, fields: e.details };
    return { error: "Couldn't reset your password" };
  }
  redirect("/login?reset=1");
}
