import { LABELS } from "@markjob/shared";

const tone: Record<string, string> = {
  ALLOCATED: "bg-mint text-teal-dark",
  PAID: "bg-mint text-teal-dark",
  SUCCESS: "bg-mint text-teal-dark",
  APPROVED: "bg-mint text-teal-dark",
  AVAILABLE: "bg-mint text-teal-dark",
  DONE: "bg-mint text-teal-dark",
  OFF_PLAN: "bg-mint text-teal-dark",
  PAYING: "bg-amber-bg text-amber-ink",
  PENDING: "bg-amber-bg text-amber-ink",
  PENDING_DEPOSIT: "bg-amber-bg text-amber-ink",
  AWAITING_CONFIRMATION: "bg-amber-bg text-amber-ink",
  RESERVED: "bg-amber-bg text-amber-ink",
  IN_PROGRESS: "bg-amber-bg text-amber-ink",
  UNDER_CONSTRUCTION: "bg-amber-bg text-amber-ink",
  FAILED: "bg-[#fbe6e1] text-danger",
  REJECTED: "bg-[#fbe6e1] text-danger",
  CANCELLED: "bg-[#eceae4] text-muted",
  SOLD: "bg-[#eceae4] text-[#3d4a44]",
  ACTIVE: "bg-mint text-teal-dark",
  OPEN: "bg-mint text-teal-dark",
  HIRED: "bg-mint text-teal-dark",
  OFFER: "bg-mint text-teal-dark",
  SHORTLISTED: "bg-amber-bg text-amber-ink",
  INTERVIEW: "bg-amber-bg text-amber-ink",
  RECEIVED: "bg-amber-bg text-amber-ink",
  DRAFT: "bg-[#eceae4] text-muted",
  CLOSED: "bg-[#eceae4] text-muted",
  SUSPENDED: "bg-[#fbe6e1] text-danger",
  VOID: "bg-[#eceae4] text-muted",
};

export function Status({ value, label }: { value: string; label?: string }) {
  return <span className={`chip ${tone[value] ?? "bg-[#eceae4] text-[#3d4a44]"}`}>{label ?? LABELS[value] ?? value}</span>;
}
