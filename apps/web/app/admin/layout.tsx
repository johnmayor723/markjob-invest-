import type { Metadata } from "next";
import { can, type Permission } from "@markjob/shared";
import { Shell } from "@/components/Shell";
import { requireStaff } from "@/lib/session";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const NAV: [string, string, Permission][] = [
  ["/admin", "Overview", "dashboard.view"],
  ["/admin/approvals", "Approvals", "approvals.decide"],
  ["/admin/sales", "All sales", "transactions.view_all"],
  ["/admin/payments", "Payments", "payments.view"],
  ["/admin/kyc", "ID checks", "kyc.review"],
  ["/admin/investors", "Clients", "clients.view_all"],
  ["/admin/assets", "Asset register", "assets.view"],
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
  const { unread } = await api<{ unread: number }>("/v1/notifications").catch(() => ({ unread: 0 }));
  items.splice(1, 0, ["/admin/notifications", unread ? `Notifications · ${unread}` : "Notifications"]);
  return <Shell items={items} user={user} area="admin">{children}</Shell>;
}
