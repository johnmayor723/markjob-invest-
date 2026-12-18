import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";
import type { SellerOption } from "@/components/SalesActions";

type Sale = { id: string; reference: string; unitLabel: string; status: string; source: string; purchasedAt: string; purchasePrice: number; totalPayable: number; amountPaid: number; user: { id: string; firstName: string; lastName: string }; soldBy: { id: string; firstName: string; lastName: string } | null; plot: { id: string } | null; unit: { id: string } | null };

export default async function AllSales({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("transactions.view_all");
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => ["status", "source", "sellerId", "from", "to"].includes(k) && v) as [string, string][]).toString();
  const [{ sales, totals }, { sellers }] = await Promise.all([
    api<{ sales: Sale[]; totals: { count: number; value: number; payable: number; collected: number } }>(`/v1/admin/sales${qs ? `?${qs}` : ""}`),
    api<{ sellers: SellerOption[] }>("/v1/admin/seller-options"),
  ]);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">All sales</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Sales", String(totals.count)], ["Value", formatNaira(totals.value, { compact: true })], ["Collected", formatNaira(totals.collected, { compact: true })], ["Outstanding", formatNaira(totals.payable - totals.collected, { compact: true })]].map(([k, v]) => (
          <div key={k} className="card p-4"><p className="text-[13px] text-muted">{k}</p><p className="font-display text-[22px] font-extrabold">{v}</p></div>
        ))}
      </div>
      <form className="card flex flex-wrap items-end gap-2 p-5">
        <label className="field text-sm">Status<select name="status" defaultValue={sp.status ?? ""} className="input w-auto"><option value="">All except cancelled</option><option value="PENDING_DEPOSIT">Waiting for deposit</option><option value="PAYING">Paying</option><option value="PAID">Paid</option><option value="ALLOCATED">Allocated</option><option value="CANCELLED">Cancelled</option></select></label>
        <label className="field text-sm">How<select name="source" defaultValue={sp.source ?? ""} className="input w-auto"><option value="">Online and office</option><option value="ONLINE">Online</option><option value="OFFICE">Office (approved request)</option></select></label>
        <label className="field text-sm">Sold by<select name="sellerId" defaultValue={sp.sellerId ?? ""} className="input w-auto"><option value="">Anyone</option><option value="none">House sales</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>
        <label className="field text-sm">From<input type="date" name="from" defaultValue={sp.from} className="input w-auto" /></label>
        <label className="field text-sm">To<input type="date" name="to" defaultValue={sp.to} className="input w-auto" /></label>
        <button className="btn-dark">Filter</button>
      </form>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[1040px]">
            <thead><tr><th>Date</th><th>Property</th><th>Client</th><th>Sold by</th><th>How</th><th>Status</th><th className="text-right">Price</th><th className="text-right">Paid</th><th className="text-right">Balance</th></tr></thead>
            <tbody>
              {sales.filter((s) => sp.status || s.status !== "CANCELLED").map((s) => (
                <tr key={s.id}>
                  <td className="whitespace-nowrap">{fmtDate(s.purchasedAt)}</td>
                  <td>{s.unit ? <Link href={`/admin/assets/units/${s.unit.id}`} className="text-forest">{s.unitLabel}</Link> : s.plot ? <Link href={`/admin/plots/${s.plot.id}`} className="text-forest">{s.unitLabel}</Link> : s.unitLabel}<br /><span className="text-xs text-muted">{s.reference}</span></td>
                  <td><Link href={`/admin/investors/${s.user.id}`} className="text-forest">{s.user.firstName} {s.user.lastName}</Link></td>
                  <td className="text-sm">{s.soldBy ? `${s.soldBy.firstName} ${s.soldBy.lastName}` : "House"}</td>
                  <td className="text-sm">{s.source === "OFFICE" ? "Office" : "Online"}</td>
                  <td><Status value={s.status} /></td>
                  <td className="text-right">{formatNaira(s.purchasePrice)}</td>
                  <td className="text-right">{formatNaira(s.amountPaid)}</td>
                  <td className="text-right">{formatNaira(s.totalPayable - s.amountPaid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sales.length === 0 && <p className="text-muted">No sales match.</p>}
        <p className="mt-3 text-sm"><Link href="/admin/payments" className="font-semibold text-forest">See every payment →</Link></p>
      </section>
    </div>
  );
}
