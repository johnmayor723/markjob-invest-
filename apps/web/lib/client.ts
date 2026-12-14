"use client";
/** Browser-side call through the Next proxy (which attaches the session). */
export async function call<T = unknown>(path: string, init: { method?: string; json?: unknown; form?: FormData } = {}): Promise<T> {
  const r = await fetch(`/api/proxy${path}`, {
    method: init.method ?? (init.json || init.form ? "POST" : "GET"),
    headers: init.json ? { "Content-Type": "application/json" } : undefined,
    body: init.form ?? (init.json ? JSON.stringify(init.json) : undefined),
  });
  const body = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(body.error ?? "Something went wrong") as Error & { details?: Record<string, string[]>; status?: number };
    err.details = body.details;
    err.status = r.status;
    if (r.status === 401) window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
    throw err;
  }
  return body as T;
}
