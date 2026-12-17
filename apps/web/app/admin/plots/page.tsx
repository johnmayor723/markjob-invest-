import Link from "next/link";
import { redirect } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { api, ApiError } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { Status } from "@/components/Status";
import { PlotLookup, type SellerOption } from "@/components/SalesActions";

type Row = { id: string; number: number; sizeSqm: number; status: string; holding: null | { id: string; reference: string; status: string; totalPayable: number; amountPaid: number; user: { id: string; firstName: string; lastName: string }; soldBy: { id: string; firstName: string; lastName: string } | null } };

export default async function PlotsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("plots.view");
  const sp = await searchParams;
  const { estates } = await api<{ estates: { id: string; name: string }[] }>("/v1/admin/estates");
  const estateId = sp.estateId ?? estates[0]?.id ?? "";
  let lookupError = "";
  if (sp.number && estateId) {
    let plotId = "";
    try {
      plotId = (await api<{ plot: { id: string } }>(`/v1/admin/plots/lookup?estateId=${estateId}&number=${encodeURIComponent(sp.number)}`)).plot.id;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 400)) lookupError = e.message;
      else throw e;
    }
    if (plotId) redirect(`/admin/plots/${plotId}`);
  }
  const qs = new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), ...(sp.sellerId ? { sellerId: sp.sellerId } : {}) }).toString();
  const [{ plots, counts }, { sellers }] = await Promise.all([
    estateId ? api<{ plots: Row[]; counts: Record<string, number> }>(`/v1/admin/estates/${estateId}/register${qs ? `?${qs}` : ""}`) : Promise.resolve({ plots: [] as Row[], counts: {} as Record<string, number> }),
    api<{ sellers: SellerOption[] }>("/v1/admin/seller-options"),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Plot audit</h1>
      <section className="card p-5">
        <p className="mb-3 text-sm text-muted">Enter a plot number to see its status, owner, who sold it, payments, documents and every change made to it.</p>
        <PlotLookup estates={estates} base="/admin/plots" initialEstate={estateId} />
        {lookupError && <p role="alert" className="error-text mt-3">{lookupError}</p>}
      </section>

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-sm">
            {[["", `All ${total}`], ["AVAILABLE", `Available ${counts.AVAILABLE ?? 0}`], ["RESERVED", `Reserved ${counts.RESERVED ?? 0}`], ["SOLD", `Sold ${counts.SOLD ?? 0}`]].map(([s, l]) => (
              <Link key={s} href={`/admin/plots?estateId=${estateId}${s ? `&status=${s}` : ""}${sp.sellerId ? `&sellerId=${sp.sellerId}` : ""}`} className={`chip no-underline ${(sp.status ?? "") === s ? "bg-forest text-white" : "bg-[#eceae4] text-ink"}`}>{l}</Link>
            ))}
          </div>
          <form className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="estateId" value={estateId} />
            {sp.status && <input type="hidden" name="status" value={sp.status} />}
            <label className="field text-sm">Sold by
              <select name="sellerId" defaultValue={sp.sellerId ?? ""} className="input w-auto"><option value="">Anyone</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select>
            </label>
            <button className="btn-dark">Filter</button>
          </form>
        </div>
        <div className="hscroll">
          <table className="tbl min-w-[860px]">
            <thead><tr><th>Plot</th><th>Size</th><th>Status</th><th>Owner</th><th>Sold by</th><th className="text-right">Paid</th><th className="text-right">Balance</th></tr></thead>
            <tbody>
              {plots.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/admin/plots/${p.id}`} className="font-semibold text-forest">Plot {p.number}</Link></td>
                  <td>{p.sizeSqm} m²</td>
                  <td><Status value={p.status} /></td>
                  <td>{p.holding ? <Link href={`/admin/investors/${p.holding.user.id}`} className="text-forest">{p.holding.user.firstName} {p.holding.user.lastName}</Link> : <span className="text-muted">None</span>}</td>
                  <td>{p.holding ? (p.holding.soldBy ? `${p.holding.soldBy.firstName} ${p.holding.soldBy.lastName}` : "House sale") : ""}</td>
                  <td className="text-right">{p.holding ? formatNaira(p.holding.amountPaid) : ""}</td>
                  <td className="text-right">{p.holding ? formatNaira(p.holding.totalPayable - p.holding.amountPaid) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {plots.length === 0 && <p className="text-muted">No plots match.</p>}
      </section>
    </div>
  );
}
