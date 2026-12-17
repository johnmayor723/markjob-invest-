import Link from "next/link";
import { can, formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";
import { ActionButton } from "@/components/AdminActions";
import type { Commission } from "@/lib/sales";

export default async function Commissions({ searchParams }: { searchParams: Promise<{ status?: string; sellerId?: string }> }) {
  const me = await requireStaff("commissions.view_all");
  const sp = await searchParams;
  const qs = new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), ...(sp.sellerId ? { sellerId: sp.sellerId } : {}) }).toString();
  const { commissions, summary } = await api<{ commissions: Commission[]; summary: Record<string, { amount: number; count: number }> }>(`/v1/admin/commissions${qs ? `?${qs}` : ""}`);
  const approve = can(me.role, "commissions.approve");
  const pay = can(me.role, "commissions.pay");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Commissions</h1>
      <p className="text-sm text-muted">Commission is earned on every confirmed client payment, at the seller&apos;s rate at that moment. Approve it, pay it by bank transfer, then mark it paid with the transfer reference.</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["PENDING", "To approve"], ["APPROVED", "Approved, to pay"], ["PAID", "Paid"], ["VOID", "Void"]].map(([k, l]) => (
          <Link key={k} href={`/admin/commissions?status=${k}${sp.sellerId ? `&sellerId=${sp.sellerId}` : ""}`} className={`card p-4 no-underline ${sp.status === k ? "border-teal" : ""}`}>
            <p className="text-[13px] text-muted">{l} · {summary[k]?.count ?? 0}</p>
            <p className="mt-1 font-display text-[22px] font-extrabold text-ink">{formatNaira(summary[k]?.amount ?? 0, { compact: true })}</p>
          </Link>
        ))}
      </div>
      {(sp.status || sp.sellerId) && <p className="text-sm"><Link href="/admin/commissions" className="text-forest">Show all</Link></p>}
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[1040px]">
            <thead><tr><th>Date</th><th>Seller</th><th>Client payment</th><th className="text-right">Payment</th><th className="text-right">Commission</th><th>Pay to</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {commissions.map((c) => (
                <tr key={c.id}>
                  <td>{fmtDate(c.createdAt)}</td>
                  <td>{c.seller && <Link href={`/admin/sellers/${c.seller.id}`} className="font-semibold text-forest">{c.seller.firstName} {c.seller.lastName}</Link>}<br /><span className="text-xs text-muted">{c.seller?.sellerProfile?.code}</span></td>
                  <td className="text-sm">{c.holding.user?.firstName} {c.holding.user?.lastName}<br /><span className="text-muted">{c.holding.unitLabel} · {c.payment.reference}</span></td>
                  <td className="text-right">{formatNaira(c.baseAmount)}</td>
                  <td className="text-right font-semibold">{formatNaira(c.amount)}<br /><span className="text-xs font-normal text-muted">{c.rate}%</span></td>
                  <td className="text-sm">{c.seller?.sellerProfile?.bankName ? <>{c.seller.sellerProfile.bankName}<br />{c.seller.sellerProfile.accountName} {c.seller.sellerProfile.accountNumber}</> : <span className="text-danger">No bank details</span>}</td>
                  <td><Status value={c.status} />{c.paidReference && <p className="text-xs text-muted">{c.paidReference}</p>}</td>
                  <td className="whitespace-nowrap">
                    {c.status === "PENDING" && approve && <ActionButton path={`/v1/admin/commissions/${c.id}/approve`} label="Approve" className="btn-primary" />}
                    {c.status === "APPROVED" && pay && <ActionButton path={`/v1/admin/commissions/${c.id}/paid`} label="Mark paid" askReason="Bank transfer reference" />}
                    {(c.status === "PENDING" || c.status === "APPROVED") && approve && <ActionButton path={`/v1/admin/commissions/${c.id}/void`} label="Void" className="btn-outline" confirm="Void this commission? Use this when the payment was reversed or credited to the wrong person." />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {commissions.length === 0 && <p className="text-muted">Nothing here.</p>}
      </section>
    </div>
  );
}
