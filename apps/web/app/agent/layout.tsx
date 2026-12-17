import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { requireSeller } from "@/lib/session";

export const metadata: Metadata = { title: "Sales portal", robots: { index: false } };

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSeller();
  const items: [string, string][] = [
    ["/agent", "Overview"],
    ...(user.role === "MARKETER" ? ([["/agent/onboarding", "Onboarding"]] as [string, string][]) : []),
    ["/agent/clients", "My clients"],
    ["/agent/sales", "My sales"],
    ["/agent/commissions", "Commission"],
    ["/agent/plots", "Plot check"],
  ];
  return <Shell items={items} user={user} area="agent">{children}</Shell>;
}
