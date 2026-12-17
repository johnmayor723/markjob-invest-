import { requireStaff } from "@/lib/session";
import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import type { Payment } from "@/lib/types";
import { Status } from "@/components/Status";
import { ActionButton } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

const tabs = [["AWAITING_CONFIRMATION", "To confirm"], ["SUCCESS", "Successful"], ["PENDING", "Started"], ["FAILED", "Failed"], ["", "All"]];

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("payments.view");
  const { status = "AWAITING_CONFIRMATION" } = await searchParams;
  const { payments } = await api<{ payments: (Payment & { proofFile: string | null })[] }>(`/v1/admin/payments${status ? `?status=${status}` : ""}`);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Payments</h1>
      <nav aria-label="Payment status" className="flex flex-wrap gap-2">
        {tabs.map(([v, l]) => <Link key={v} href={`/admin/payments?status=${v}`} aria-current={status === v ? "page" : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold no-underline ${status === v ? "bg-forest text-white" : "border-[1.5px] border-[#cfd8d2] bg-white text-forest"}`}>{l}</Link>)}
      </nav>
      <section className="card p-5">
        {payments.length === 0 ? <p className="text-muted">Nothing here.</p> : (
          <div className="hscroll">
            <table className="tbl min-w-[900px]">
              <thead><tr><th>Date</th><th>Investor</th><th>Property</th><th className="text-right">Amount</th><th>Reference</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{fmtDate(p.paidAt ?? p.createdAt)}</td>
                    <td><Link href={`/admin/investors/${p.user?.id}`} className="text-forest">{p.user?.firstName} {p.user?.lastName}</Link></td>
                    <td>{p.holding?.unitLabel}</td>
                    <td className="text-right">{formatNaira(p.amount)}</td>
                    <td className="text-sm">{p.bankReference ?? p.reference}</td>
                    <td><Status value={p.status} /></td>
                    <td className="whitespace-nowrap text-right">
                      {p.status === "AWAITING_CONFIRMATION" && (
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          {p.proofFile && <a href={`/api/proxy/v1/admin/payments/${p.id}/proof`} target="_blank" rel="noopener" className="btn-outline min-h-10 px-4 py-2 text-sm">View slip</a>}
                          <ActionButton path={`/v1/admin/payments/${p.id}/reject`} label="Reject" className="btn-outline" askReason="Why is this transfer being rejected? The investor will see this." />
                          <ActionButton path={`/v1/admin/payments/${p.id}/confirm`} label="Confirm" className="btn-primary" confirm={`Confirm ${formatNaira(p.amount)} has arrived in the bank?`} />
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
