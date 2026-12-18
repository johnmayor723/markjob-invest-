import { Platform } from "react-native";
import { API_URL } from "./config";
import { store } from "./storage";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: Record<string, string[]>) { super(message); }
}

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSignedOut: (() => void) | null = null;

export const tokens = {
  async load() { return store.get("mj_rt"); },
  async save(t: { accessToken: string; refreshToken: string }) { accessToken = t.accessToken; await store.set("mj_rt", t.refreshToken); },
  async clear() { accessToken = null; await store.del("mj_rt"); },
  onSignedOut(fn: () => void) { onSignedOut = fn; },
};

/** Swap the refresh token for a new pair. Refresh tokens rotate, so only one refresh runs at a time. */
export async function refreshSession(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const rt = await tokens.load();
    if (!rt) return false;
    const r = await fetch(`${API_URL}/v1/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: rt }) }).catch(() => null);
    if (!r?.ok) {
      if (r && r.status < 500) await tokens.clear();
      return false;
    }
    await tokens.save(await r.json());
    return true;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

type Init = { method?: string; json?: unknown; form?: FormData; auth?: boolean };

export async function api<T = unknown>(path: string, init: Init = {}, retry = true): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.json !== undefined) headers["Content-Type"] = "application/json";
  if (init.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let r: Response;
  try {
    r = await fetch(`${API_URL}${path}`, {
      method: init.method ?? (init.json !== undefined || init.form ? "POST" : "GET"),
      headers,
      body: init.form ?? (init.json !== undefined ? JSON.stringify(init.json) : undefined),
    });
  } catch {
    throw new ApiError(0, "Can't reach Markjob. Check your internet connection and try again.");
  }
  if (r.status === 401 && init.auth !== false && retry) {
    if (await refreshSession()) return api<T>(path, init, false);
    onSignedOut?.();
  }
  const body = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, body.error ?? "Something went wrong. Please try again.", body.details);
  return body as T;
}

/** A file picked on the phone, ready to add to FormData. */
export type PickedFile = { uri: string; name: string; type: string };

export async function appendFile(fd: FormData, field: string, f: PickedFile) {
  if (Platform.OS === "web") {
    const blob = await (await fetch(f.uri)).blob();
    fd.append(field, blob, f.name);
  } else {
    // React Native's FormData takes { uri, name, type } for files
    fd.append(field, f as unknown as Blob);
  }
}

export const fileUrl = (path: string) => `${API_URL}${path}`;
export const currentAccessToken = () => accessToken;
