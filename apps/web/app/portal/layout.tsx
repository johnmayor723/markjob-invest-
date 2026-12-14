import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Investor portal", robots: { index: false } };

const items: [string, string][] = [
  ["/portal", "Portfolio"],
  ["/portal/payments", "Payments"],
  ["/portal/updates", "Construction updates"],
  ["/portal/documents", "Documents"],
  ["/portal/referrals", "Refer & earn"],
  ["/portal/profile", "Profile & ID check"],
];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <Shell items={items} user={user} area="portal">{children}</Shell>;
}
