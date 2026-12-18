import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { requireSeller } from "@/lib/session";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Sales portal", robots: { index: false } };

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSeller();
  const { unread } = await api<{ unread: number }>("/v1/notifications").catch(() => ({ unread: 0 }));
  const items: [string, string][] = [
    ["/agent", "Overview"],
    ...(user.role === "MARKETER" ? ([["/agent/onboarding", "Onboarding"]] as [string, string][]) : []),
    ["/agent/notifications", unread ? `Notifications · ${unread}` : "Notifications"],
    ["/agent/requests", "Requests"],
    ["/agent/clients", "My clients"],
    ["/agent/sales", "My sales"],
    ["/agent/commissions", "Commission"],
    ["/agent/assets", "Asset register"],
    ["/agent/plots", "Plot check"],
  ];
  return <Shell items={items} user={user} area="agent">{children}</Shell>;
}
