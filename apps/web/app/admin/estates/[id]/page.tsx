import { requireStaff } from "@/lib/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { api, apiOrNull } from "@/lib/api";
import { getUser } from "@/lib/session";
import { ApiForm, StatusSelect } from "@/components/AdminActions";
import { Status } from "@/components/Status";
import type { Estate, Plan } from "@/lib/types";

interface PT { id: string; name: string; kind: string; price: number | null; available: boolean; milestones: { id: string; name: string; status: string }[]; valuations: { value: number; effectiveDate: string }[] }
interface PlotRow { id: string; number: number; sizeSqm: number; status: string; holdings: { id: string; user: { firstName: string; lastName: string } }[] }

export default async function AdminEstate({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ plotStatus?: string; number?: string }> }) {
  await requireStaff("estates.manage");
  const { id } = await params;
  const sp = await searchParams;
  const user = await getUser();
  const isAdmin = user?.role === "ADMIN";
  const d = await apiOrNull<{ estate: Omit<Estate, "propertyTypes" | "plans"> & { published: boolean; propertyTypes: PT[]; plans: (Plan & { active: boolean })[] }; plotStats: Record<string, number> }>(`/v1/admin/estates/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const e = d.estate;
  const q = new URLSearchParams();
  if (sp.plotStatus) q.set("status", sp.plotStatus);
  if (sp.number) q.set("number", sp.number);
  const { plots } = await api<{ plots: PlotRow[] }>(`/v1/admin/estates/${id}/plots?${q}`);
  const shown = plots.slice(0, 150);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/admin/estates" className="text-forest no-underline">← Estates</Link></p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">{e.name}</h1>
        <Link href={`/estates/${e.slug}`} className="btn-outline" target="_blank">View on site</Link>
      </div>

      {isAdmin && (
        <details className="card p-5">
          <summary className="cursor-pointer font-bold text-forest">Edit estate details</summary>
          <ApiForm path={`/v1/admin/estates/${e.id}`} method="PATCH" submit="Save" reset={false} className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="field">Name<input name="name" defaultValue={e.name} className="input" /></label>
            <label className="field">Location<input name="location" defaultValue={e.location} className="input" /></label>
            <label className="field">Status<select name="status" defaultValue={e.status} className="input"><option value="PLANNED">Planned</option><option value="OFF_PLAN">Off-plan</option><option value="UNDER_CONSTRUCTION">Under construction</option><option value="COMPLETED">Completed</option></select></label>
            <label className="field">Initial deposit from (₦)<input name="initialDepositFrom" inputMode="numeric" defaultValue={e.initialDepositFrom ?? ""} className="input" /></label>
            <label className="field md:col-span-2">Summary<input name="summary" defaultValue={e.summary} className="input" /></label>
            <label className="field md:col-span-2">Description<textarea name="description" rows={5} defaultValue={e.description} className="input" /></label>
            <label className="field">Show on website<select name="published" defaultValue={e.published ? "true" : ""} className="input"><option value="true">Yes</option><option value="">No</option></select></label>
          </ApiForm>
        </details>
      )}

      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">What&apos;s for sale</h2>
        <div className="hscroll">
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Type</th><th>Price</th><th>Latest valuation</th><th>Progress</th>{isAdmin && <th>Change price</th>}</tr></thead>
            <tbody>
              {e.propertyTypes.map((pt) => (
                <tr key={pt.id}>
                  <td className="font-semibold">{pt.name}<br /><span className="text-[13px] font-normal text-muted">{pt.kind.toLowerCase()}</span></td>
                  <td>{pt.price === null ? <span className="text-muted">On request</span> : `${formatNaira(pt.price)}${pt.kind === "LAND" ? " / m²" : ""}`}</td>
                  <td>{pt.valuations[0] ? `${formatNaira(pt.valuations[0].value)}${pt.kind === "LAND" ? " / m²" : ""}` : "—"}</td>
                  <td className="text-sm">
                    <ul className="flex flex-col gap-1">
                      {pt.milestones.map((m) => <li key={m.id} className="flex items-center justify-between gap-2">{m.name}<StatusSelect label={`${m.name} status`} path={`/v1/admin/milestones/${m.id}`} value={m.status} options={[["NOT_STARTED", "Not started"], ["IN_PROGRESS", "In progress"], ["DONE", "Done"]]} /></li>)}
                    </ul>
                  </td>
                  {isAdmin && (
                    <td>
                      <ApiForm path={`/v1/admin/property-types/${pt.id}`} method="PATCH" submit="Save" reset={false} className="flex items-end gap-2">
                        <label className="sr-only" htmlFor={`price-${pt.id}`}>New price</label>
                        <input id={`price-${pt.id}`} name="price" inputMode="numeric" defaultValue={pt.price ?? ""} className="input w-32" />
                      </ApiForm>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[13px] text-muted">Changing a price affects new purchases only. To change what investors&apos; properties are worth, post a valuation.</p>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">Payment plans</h2>
        <ul className="flex flex-col gap-2">
          {e.plans.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand-2 px-4 py-3 text-[15px]">
              <span><strong>{p.name}</strong> · {p.months ? `${p.depositPercent}% deposit, ${p.months} months, +${p.markupPercent}%` : "pay in full"}</span>
              {isAdmin && <StatusSelect label={`${p.name} plan on sale`} path={`/v1/admin/plans/${p.id}`} field="active" value={p.active ? "true" : ""} options={[["true", "Offered"], ["", "Not offered"]]} />}
            </li>
          ))}
        </ul>
        {isAdmin && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-forest">Add a plan</summary>
            <ApiForm path={`/v1/admin/estates/${e.id}/plans`} submit="Add plan" className="mt-3 flex flex-wrap items-end gap-3">
              <label className="field">Name<input name="name" required className="input w-36" /></label>
              <label className="field">Months<input name="months" inputMode="numeric" required className="input w-24" /></label>
              <label className="field">Deposit %<input name="depositPercent" inputMode="numeric" required className="input w-24" /></label>
              <label className="field">Markup %<input name="markupPercent" inputMode="numeric" defaultValue="0" className="input w-24" /></label>
            </ApiForm>
          </details>
        )}
      </section>

      <section className="card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-bold text-forest">Plots</h2>
          <p className="text-sm text-muted">{Object.entries(d.plotStats).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(" · ")}</p>
        </div>
        <form className="mb-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="number">Plot number</label>
          <input id="number" name="number" defaultValue={sp.number} placeholder="Plot number" inputMode="numeric" className="input w-36" />
          <select name="plotStatus" defaultValue={sp.plotStatus ?? ""} className="input w-40" aria-label="Plot status"><option value="">Any status</option><option value="AVAILABLE">Available</option><option value="RESERVED">Reserved</option><option value="SOLD">Sold</option></select>
          <button className="btn-dark">Filter</button>
        </form>
        <div className="hscroll max-h-[480px] overflow-y-auto">
          <table className="tbl min-w-[560px]">
            <thead><tr><th>Plot</th><th>Size</th><th>Owner</th><th>Status</th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td className="font-semibold">{p.number}</td><td>{p.sizeSqm} m²</td>
                  <td>{p.holdings[0] ? <Link href={`/admin/investors`} className="text-forest">{p.holdings[0].user.firstName} {p.holdings[0].user.lastName}</Link> : "—"}</td>
                  <td>{p.holdings[0] ? <Status value={p.status} /> : <StatusSelect label={`Plot ${p.number} status`} path={`/v1/admin/plots/${p.id}`} value={p.status} options={[["AVAILABLE", "Available"], ["RESERVED", "Reserved (offline)"], ["SOLD", "Sold (offline)"]]} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {plots.length > shown.length && <p className="mt-2 text-sm text-muted">Showing {shown.length} of {plots.length}. Filter to narrow down.</p>}
      </section>
    </div>
  );
}
