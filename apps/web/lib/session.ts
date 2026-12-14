import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { api, ApiError } from "./api";
import type { User } from "./types";

export const getUser = cache(async (): Promise<User | null> => {
  try {
    return (await api<{ user: User }>("/v1/auth/me")).user;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
});

export async function requireUser(next = "/portal") {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireStaff() {
  const u = await requireUser("/admin");
  if (u.role === "INVESTOR") redirect("/portal");
  return u;
}
