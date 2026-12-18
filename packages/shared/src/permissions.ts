/**
 * Role-based access. Every staff-side screen and API route checks one permission from this list,
 * so the API and the web app always agree on who can do what.
 */
export const PERMISSIONS = {
  "dashboard.view": "See the back-office overview",
  "clients.view_all": "See every client, their purchases and payments",
  "clients.assign": "Assign or move a client or a sale to a marketer",
  "kyc.review": "Approve or reject ID checks",
  "payments.view": "See payments",
  "payments.confirm": "Confirm or reject bank transfers",
  "plots.view": "Look up any plot with its full history",
  "plots.update": "Change plot status, allocate or cancel a purchase, upload documents",
  "estates.manage": "Edit estates, prices and payment plans",
  "valuations.manage": "Post valuations",
  "updates.post": "Post construction updates and guides",
  "leads.manage": "Handle enquiries and site visits",
  "sellers.manage": "Create and manage staff and marketer accounts and commission rates",
  "reports.view": "See every marketer's performance",
  "commissions.view_all": "See all commissions and referral rewards",
  "commissions.approve": "Approve commissions",
  "commissions.pay": "Mark commissions and rewards as paid",
  "careers.manage": "Post job roles and review job applications",
  "staff.manage": "Change anyone's role",
  "audit.view": "See the audit log",
  "sales.own": "Use the sales portal: own clients, sales and commission, and submit requests",
  "assets.view": "See the asset register: building types, blocks and units",
  "assets.status": "Change the status of a unit or plot, and rename blocks (MD only)",
  "approvals.decide": "Approve, reject or query requests from staff and marketers",
  "approvals.md": "Review approved transactions: mark reviewed, query or reverse",
  "transactions.view_all": "See every sale and payment",
} as const;

export type Permission = keyof typeof PERMISSIONS;
export const ALL_ROLES = ["ADMIN", "MANAGER", "STAFF", "MARKETER", "INVESTOR"] as const;
export type AppRole = (typeof ALL_ROLES)[number];

const all = Object.keys(PERMISSIONS) as Permission[];

export const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  ADMIN: all,
  MANAGER: all.filter((p) => !["staff.manage", "estates.manage", "valuations.manage", "commissions.pay", "assets.status", "approvals.md"].includes(p)),
  STAFF: ["dashboard.view", "clients.view_all", "kyc.review", "payments.view", "plots.view", "updates.post", "leads.manage", "sales.own", "assets.view"],
  MARKETER: ["sales.own", "assets.view"],
  INVESTOR: [],
};

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: "MD / Super admin",
  MANAGER: "Sales manager",
  STAFF: "Staff",
  MARKETER: "Independent marketer",
  INVESTOR: "Client",
};

export const can = (role: string | undefined | null, p: Permission) =>
  Boolean(role && (ROLE_PERMISSIONS as Record<string, readonly Permission[]>)[role]?.includes(p));

export const isBackOffice = (role?: string | null) => can(role, "dashboard.view");
export const isSeller = (role?: string | null) => can(role, "sales.own");
