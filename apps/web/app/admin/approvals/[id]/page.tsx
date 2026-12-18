import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { RequestView } from "@/components/RequestView";
import { RequestActions, type Btn } from "@/components/RequestActions";
import type { RequestDetail } from "@/lib/requests";

export default async function Approval({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff();
  const { id } = await params;
  const d = await apiOrNull<{ request: RequestDetail }>(`/v1/requests/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const r = d.request;
  const decide = `/v1/admin/approvals/${r.id}/decide`;
  const mdPath = `/v1/admin/approvals/${r.id}/md`;
  const comment: Btn = { key: "comment", path: `/v1/requests/${r.id}/comment`, comment: true, label: "Add comment", tone: "outline", needsNote: true };
  let buttons: Btn[] = [];
  let title = "Comment";
  const own = r.submittedBy?.id === me.id;

  if (r.status === "PENDING" && can(me.role, "approvals.decide") && (!own || me.role === "ADMIN")) {
    title = "Your decision";
    buttons = [
      { key: "a", path: decide, action: "APPROVE", label: r.type === "STATUS_CHANGE" && me.role !== "ADMIN" ? "Approve and send to MD" : "Approve", tone: "primary" },
      { key: "q", path: decide, action: "QUERY", label: "Query (send back)", tone: "dark", needsNote: true },
      { key: "r", path: decide, action: "REJECT", label: "Reject", tone: "danger", needsNote: true },
    ];
  } else if (r.status === "AWAITING_MD" && can(me.role, "approvals.md")) {
    title = "MD approval";
    buttons = [
      { key: "a", path: mdPath, action: "APPROVE", label: "Approve status change", tone: "primary" },
      { key: "q", path: mdPath, action: "QUERY", label: "Query", tone: "dark", needsNote: true },
      { key: "r", path: mdPath, action: "REJECT", label: "Reject", tone: "danger", needsNote: true },
    ];
  } else if (r.status === "APPROVED" && can(me.role, "approvals.md")) {
    title = "MD review";
    buttons = [
      ...(!r.mdReviewedAt || r.mdQueried ? [{ key: "v", path: mdPath, action: "REVIEW", label: r.mdQueried ? "Close query, mark reviewed" : "Mark reviewed", tone: "primary" } as Btn] : []),
      { key: "q", path: mdPath, action: "QUERY", label: "Query", tone: "dark", needsNote: true },
      { key: "x", path: mdPath, action: "REVERSE", label: "Reverse (disapprove)", tone: "danger", needsNote: true, confirm: "Reverse this transaction? This undoes it: a sale is cancelled, a payment is taken off the client's balance and its commission voided, a client account is closed." },
    ];
  }
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/admin/approvals" className="text-forest no-underline">← Approvals</Link></p>
      {own && r.status === "PENDING" && me.role !== "ADMIN" && <p className="rounded-2xl bg-amber-bg p-4 text-amber-ink">This is your own request, so another manager or the MD must decide it.</p>}
      <RequestView r={r} admin />
      <RequestActions title={title} buttons={[...buttons, comment]} notePlaceholder="e.g. Please attach the bank statement line" />
    </div>
  );
}
