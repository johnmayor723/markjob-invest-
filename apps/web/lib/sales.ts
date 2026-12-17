export interface Perf {
  clients: number; newClients: number; buyingClients: number; sales: number; salesValue: number; collected: number; outstanding: number;
  commissionEarned: number; commissionPending: number; commissionApproved: number; commissionPaid: number; conversion: number;
}
export interface SellerProfile {
  type: "STAFF" | "INDEPENDENT"; code: string; commissionRate: number; status: "PENDING" | "ACTIVE" | "SUSPENDED";
  region: string | null; experience: string | null; bankName: string | null; accountName: string | null; accountNumber: string | null;
  agreementAcceptedAt: string | null; approvedAt: string | null; notes: string | null; createdAt: string;
}
export interface Onboarding { steps: { key: string; label: string; done: boolean; approved?: boolean }[]; complete: boolean }
export interface Seller {
  id: string; firstName: string; lastName: string; email: string; phone: string; role: string; kycStatus: string; createdAt: string;
  sellerProfile: SellerProfile; onboarding: Onboarding; performance: Perf;
}
export interface Commission {
  id: string; baseAmount: number; rate: number; amount: number; status: string; createdAt: string; paidAt: string | null; paidReference: string | null;
  holding: { reference: string; unitLabel: string; user?: { firstName: string; lastName: string } };
  payment: { reference: string; paidAt: string | null };
  seller?: { id: string; firstName: string; lastName: string; sellerProfile: { code: string; type: string; bankName: string | null; accountName: string | null; accountNumber: string | null } | null };
}
export const maskAcct = (n?: string | null) => (n ? `••••${n.slice(-4)}` : "Not set");
