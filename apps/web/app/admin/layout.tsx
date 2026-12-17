import type { Metadata } from "next";
import { can, type Permission } from "@markjob/shared";
import { Shell } from "@/components/Shell";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const NAV: [string, string, Permission][] = [
  ["/admin", "Overview", "dashboard.view"],
  ["/admin/payments", "Payments", "payments.view"],
  ["/admin/kyc", "ID checks", "kyc.review"],
  ["/admin/investors", "Clients", "clients.view_all"],
  ["/admin/plots", "Plot audit", "plots.view"],
  ["/admin/sellers", "Staff & marketers", "sellers.manage"],
  ["/admin/performance", "Sales performance", "reports.view"],
  ["/admin/commissions", "Commissions", "commissions.view_all"],
  ["/admin/estates", "Estates & prices", "estates.manage"],
  ["/admin/valuations", "Valuations", "valuations.manage"],
  ["/admin/updates", "Site updates", "updates.post"],
  ["/admin/leads", "Leads & visits", "leads.manage"],
  ["/admin/rewards", "Referrals", "commissions.view_all"],
  ["/admin/careers", "Careers", "careers.manage"],
  ["/admin/staff", "Roles", "staff.manage"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const items = NAV.filter(([, , p]) => can(user.role, p)).map(([h, l]) => [h, l] as [string, string]);
  return <Shell items={items} user={user} area="admin">{children}</Shell>;
}
