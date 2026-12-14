import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const items: [string, string][] = [
    ["/admin", "Overview"],
    ["/admin/payments", "Payments"],
    ["/admin/kyc", "ID checks"],
    ["/admin/investors", "Investors"],
    ["/admin/estates", "Estates & plots"],
    ["/admin/valuations", "Valuations"],
    ["/admin/updates", "Site updates"],
    ["/admin/leads", "Leads & visits"],
    ["/admin/rewards", "Referrals"],
    ...(user.role === "ADMIN" ? ([["/admin/staff", "Staff"]] as [string, string][]) : []),
  ];
  return <Shell items={items} user={user} area="admin">{children}</Shell>;
}
