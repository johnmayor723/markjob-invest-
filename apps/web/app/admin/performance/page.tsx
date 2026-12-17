import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { Status } from "@/components/Status";
import type { Perf } from "@/lib/sales";

type Row = Perf & { id: string; firstName: string; lastName: string; role: string; sellerProfile: { type: string; code: string; status: string; commissionRate: number } };

function preset(kind: string) {
  const now = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (kind === "month") return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) };
  if (kind === "quarter") return { from: iso(new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)), to: iso(now) };
  if (kind === "year") return { from: iso(new Date(now.getFullYear(), 0, 1)), to: iso(now) };
  return { from: "", to: "" };
}

export default async function Performance({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; type?: string }> }) {
  await requireStaff("reports.view");
  const sp = await searchParams;
  const qs = new URLSearchParams({ ...(sp.from ? { from: sp.from } : {}), ...(sp.to ? { to: sp.to } : {}) }).toString();
  const { rows: all, totals } = await api<{ rows: Row[]; totals: { sales: number; salesValue: number; collected: number; commissionEarned: number } }>(`/v1/admin/performance${qs ? `?${qs}` : ""}`);
  const rows = sp.type ? all.filter((r) => r.sellerProfile.type === sp.type) : all;
  const link = (k: string) => { const p = preset(k); return `/admin/performance?${new URLSearchParams({ ...(p.from ? p : {}), ...(sp.type ? { type: sp.type } : {}) })}`; };
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Sales performance</h1>
      <section className="card flex flex-wrap items-end justify-between gap-3 p-5">
        <div className="flex flex-wrap gap-2">
          {[["month", "This month"], ["quarter", "This quarter"], ["year", "This year"], ["all", "All time"]].map(([k, l]) => <Link key={k} href={link(k)} className="chip bg-[#eceae4] text-ink no-underline">{l}</Link>)}
        </div>
        <form className="flex flex-wrap items-end gap-2">
          <label className="field text-sm">From<input type="date" name="from" defaultValue={sp.from} className="input w-auto" /></label>
          <label className="field text-sm">To<input type="date" name="to" defaultValue={sp.to} className="input w-auto" /></label>
          <label className="field text-sm">Who<select name="type" defaultValue={sp.type ?? ""} className="input w-auto"><option value="">Everyone</option><option value="INDEPENDENT">Independent marketers</option><option value="STAFF">Staff</option></select></label>
          <button className="btn-dark">Apply</button>
        </form>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Sales", String(totals.sales)], ["Sales value", formatNaira(totals.salesValue, { compact: true })], ["Collected", formatNaira(totals.collected, { compact: true })], ["Commission earned", formatNaira(totals.commissionEarned, { compact: true })]].map(([k, v]) => (
          <div key={k} className="card p-4"><p className="text-[13px] text-muted">{k}</p><p className="mt-1 font-display text-[22px] font-extrabold">{v}</p></div>
        ))}
      </div>
      <p className="text-sm text-muted">{sp.from || sp.to ? `From ${sp.from || "the start"} to ${sp.to || "today"}.` : "All time."} Ranked by money collected. Clients and outstanding balances are current totals.</p>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[1000px]">
            <thead><tr><th>#</th><th>Name</th><th>Status</th><th className="text-right">Clients</th><th className="text-right">New</th><th className="text-right">Sales</th><th className="text-right">Sales value</th><th className="text-right">Collected</th><th className="text-right">Outstanding</th><th className="text-right">Conversion</th><th className="text-right">Commission</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id}>
                  <td className="text-muted">{i + 1}</td>
                  <td><Link href={`/admin/sellers/${r.id}${qs ? `?${qs}` : ""}`} className="font-semibold text-forest">{r.firstName} {r.lastName}</Link><br /><span className="text-xs text-muted">{r.sellerProfile.code} · {r.sellerProfile.type === "INDEPENDENT" ? "Independent" : "Staff"}</span></td>
                  <td><Status value={r.sellerProfile.status} /></td>
                  <td className="text-right">{r.clients}</td>
                  <td className="text-right">{r.newClients}</td>
                  <td className="text-right">{r.sales}</td>
                  <td className="text-right">{formatNaira(r.salesValue)}</td>
                  <td className="text-right font-semibold">{formatNaira(r.collected)}</td>
                  <td className="text-right">{formatNaira(r.outstanding)}</td>
                  <td className="text-right">{r.conversion}%</td>
                  <td className="text-right">{formatNaira(r.commissionEarned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="text-muted">No staff or marketers yet.</p>}
      </section>
    </div>
  );
}
