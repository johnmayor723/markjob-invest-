export interface Perf { clients: number; newClients: number; buyingClients: number; sales: number; salesValue: number; collected: number; outstanding: number; commissionEarned: number; commissionPending: number; commissionApproved: number; commissionPaid: number; conversion: number }
export interface AgentMe {
  seller: { id: string; firstName: string; lastName: string; role: string; kycStatus: string; sellerProfile: { type: string; code: string; commissionRate: number; status: string; bankName: string | null; accountName: string | null; accountNumber: string | null; agreementAcceptedAt: string | null; region: string | null } };
  onboarding: { steps: { key: string; label: string; done: boolean; approved?: boolean }[]; complete: boolean };
  performance: { allTime: Perf; thisMonth: Perf };
  shareLink: string;
}
export interface RequestRow { id: string; reference: string; type: string; status: string; title: string; amount: number | null; createdAt: string; mdReviewedAt: string | null; mdQueried: boolean; submittedBy?: { id: string; firstName: string; lastName: string }; manager?: { firstName: string; lastName: string } | null }
export interface RequestDetail extends RequestRow {
  data: Record<string, string | number | null>; proofFile: string | null;
  client: { id: string; firstName: string; lastName: string; email: string; phone: string; kycStatus: string } | null;
  holding: { id: string; reference: string; unitLabel: string; totalPayable: number; amountPaid: number } | null;
  unit: { id: string; label: string; status: string } | null; plot: { id: string; number: number; sizeSqm: number; status: string } | null; plan: { name: string } | null;
  notes: { id: string; action: string; body: string | null; createdAt: string; author: { firstName: string; lastName: string } }[];
}
export interface RequestOptions {
  clients: { id: string; firstName: string; lastName: string; email: string }[];
  holdings: { id: string; reference: string; unitLabel: string; balance: number; user: { firstName: string; lastName: string } }[];
  estates: { id: string; name: string; plans: { id: string; name: string; months: number; depositPercent: number }[]; plots: { id: string; number: number; sizeSqm: number }[]; units: { id: string; label: string; status: string }[] }[];
}
export const NOTE_LABEL: Record<string, string> = {
  SUBMITTED: "Sent", RESUBMITTED: "Answered and sent again", APPROVED: "Approved by manager", REJECTED: "Rejected", QUERIED: "Queried by manager",
  MD_REVIEWED: "Reviewed by MD", MD_QUERIED: "Queried by MD", MD_APPROVED: "Approved by MD", MD_REJECTED: "Rejected by MD", REVERSED: "Reversed by MD", WITHDRAWN: "Withdrawn", COMMENT: "Comment",
};
export const REQUEST_TYPES: ["NEW_CLIENT" | "NEW_SALE" | "PAYMENT" | "STATUS_CHANGE", string][] = [["NEW_SALE", "New sale"], ["PAYMENT", "Payment"], ["NEW_CLIENT", "New client"], ["STATUS_CHANGE", "Status change"]];
