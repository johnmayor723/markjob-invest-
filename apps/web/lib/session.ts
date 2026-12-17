import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { api, ApiError } from "./api";
import type { User } from "./types";
import { can, isBackOffice, isSeller, type Permission } from "@markjob/shared";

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

/** Where each role lands after signing in. */
export const homeFor = (role: string) => (isBackOffice(role) ? "/admin" : isSeller(role) ? "/agent" : "/portal");

/** Back office (staff, managers, admins). Marketers go to their sales portal, clients to theirs. */
export async function requireStaff(perm?: Permission) {
  const u = await requireUser("/admin");
  if (!isBackOffice(u.role)) redirect(homeFor(u.role));
  if (perm && !can(u.role, perm)) redirect("/admin?denied=1");
  return u;
}

/** Sales portal: independent marketers and staff who sell. */
export async function requireSeller() {
  const u = await requireUser("/agent");
  if (!isSeller(u.role)) redirect(homeFor(u.role));
  return u;
}
