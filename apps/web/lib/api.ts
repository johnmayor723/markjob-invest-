import "server-only";
import { cookies } from "next/headers";
import { API_URL, AT_COOKIE } from "./config";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: Record<string, string[]>) {
    super(message);
  }
}

/** Server-side call to the Express API. Sends the signed-in user's access token when there is one. */
export async function api<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.auth !== false) {
    const at = (await cookies()).get(AT_COOKIE)?.value;
    if (at) headers.set("Authorization", `Bearer ${at}`);
  }
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
  const r = await fetch(API_URL + path, { ...init, headers, cache: "no-store" });
  if (r.status === 204) return undefined as T;
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, body.error ?? "Request failed", body.details);
  return body as T;
}

/** Same as api() but returns null on 404, for pages that call notFound(). */
export async function apiOrNull<T>(path: string, init?: RequestInit & { auth?: boolean }): Promise<T | null> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
