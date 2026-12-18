export type Person = { id: string; firstName: string; lastName: string; role?: string };
export interface RequestRow {
  id: string; reference: string; type: string; status: string; title: string; amount: number | null; createdAt: string; updatedAt: string;
  mdReviewedAt: string | null; mdQueried: boolean; submittedBy?: Person; manager?: Person | null;
}
export interface RequestDetail extends RequestRow {
  data: Record<string, string | number | null>;
  proofFile: string | null;
  result: Record<string, string> | null;
  decidedAt: string | null; reversedAt: string | null;
  md: Person | null;
  client: (Person & { email: string; phone: string; kycStatus: string }) | null;
  holding: { id: string; reference: string; unitLabel: string; totalPayable: number; amountPaid: number; status: string } | null;
  unit: { id: string; label: string; status: string } | null;
  plot: { id: string; number: number; sizeSqm: number; status: string } | null;
  plan: { name: string; months: number } | null;
  notes: { id: string; action: string; body: string | null; createdAt: string; author: Person }[];
}
export interface RequestOptions {
  clients: { id: string; firstName: string; lastName: string; email: string }[];
  holdings: { id: string; reference: string; unitLabel: string; balance: number; user: { firstName: string; lastName: string } }[];
  estates: { id: string; name: string; plans: { id: string; name: string; months: number; depositPercent: number }[]; plots: { id: string; number: number; sizeSqm: number }[]; units: { id: string; label: string; status: string }[] }[];
}
export const REQUEST_TYPES: [string, string, string][] = [
  ["NEW_CLIENT", "New client", "Register a client so you can sell to them"],
  ["NEW_SALE", "New sale", "A client has agreed to buy a unit or plot"],
  ["PAYMENT", "Payment received", "A client has paid a deposit or instalment"],
  ["STATUS_CHANGE", "Status change", "A unit or plot's status should change (the MD signs off)"],
];
export const NOTE_LABEL: Record<string, string> = {
  SUBMITTED: "Sent", RESUBMITTED: "Answered and sent again", APPROVED: "Approved by manager", REJECTED: "Rejected", QUERIED: "Queried by manager",
  MD_REVIEWED: "Reviewed by MD", MD_QUERIED: "Queried by MD", MD_APPROVED: "Approved by MD", MD_REJECTED: "Rejected by MD", REVERSED: "Reversed by MD",
  WITHDRAWN: "Withdrawn", COMMENT: "Comment",
};
export const METHODS: [string, string][] = [["BANK_TRANSFER", "Bank transfer"], ["POS", "POS"], ["CHEQUE", "Cheque"], ["CASH", "Cash"]];
