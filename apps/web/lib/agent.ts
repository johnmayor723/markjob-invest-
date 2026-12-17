import "server-only";
import { redirect } from "next/navigation";
import { api, ApiError } from "./api";
import type { Onboarding, Perf, SellerProfile } from "./sales";

export interface AgentMe {
  seller: { id: string; firstName: string; lastName: string; email: string; role: string; kycStatus: string; sellerProfile: SellerProfile };
  onboarding: Onboarding;
  performance: { allTime: Perf; thisMonth: Perf };
  shareLink: string;
}

export async function agentMe() {
  try {
    return await api<AgentMe>("/v1/agent/me");
  } catch (e) {
    // Staff who sell but have no sales code yet
    if (e instanceof ApiError && e.status === 403) redirect("/agent/not-set-up");
    throw e;
  }
}
