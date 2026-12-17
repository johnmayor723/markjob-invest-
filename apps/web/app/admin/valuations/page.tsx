import { requireStaff } from "@/lib/session";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { getUser } from "@/lib/session";
import { ApiForm } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

interface Val { id: string; value: number; effectiveDate: string; note: string | null; propertyType: { name: string; kind: string; estate: { name: string } }; createdBy: { firstName: string; lastName: string } | null }
interface EstateFull { id: string; name: string; propertyTypes: { id: string; name: string; kind: string }[] }

export default async function Valuations() {
  await requireStaff("valuations.manage");
  const user = await getUser();
  const [{ valuations }, { estates }] = await Promise.all([api<{ valuations: Val[] }>("/v1/admin/valuations"), api<{ estates: { id: string }[] }>("/v1/admin/estates")]);
  const full = await Promise.all(estates.map((e) => api<{ estate: EstateFull }>(`/v1/admin/estates/${e.id}`).then((r) => r.estate)));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Valuations</h1>
      <p className="max-w-2xl text-[15px] text-muted">A valuation sets what a property type is worth from its effective date. Every investor holding that type sees their current value and gain update. Land is valued per m²; houses and apartments per unit.</p>
      {user?.role === "ADMIN" ? (
        <section className="card p-5">
          <h2 className="mb-3 text-[17px] font-bold text-forest">Post a new valuation</h2>
          <ApiForm path="/v1/admin/valuations" submit="Publish valuation" success="Published. Investors' values are updated." className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="field">Property type
              <select name="propertyTypeId" required className="input">
                {full.map((e) => <optgroup key={e.id} label={e.name}>{e.propertyTypes.map((pt) => <option key={pt.id} value={pt.id}>{pt.name}{pt.kind === "LAND" ? " (per m²)" : ""}</option>)}</optgroup>)}
              </select>
            </label>
            <label className="field">New value (₦)<input name="value" inputMode="numeric" required className="input" /></label>
            <label className="field">Effective date<input name="effectiveDate" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="input" /></label>
            <label className="field">Valuer&apos;s report (optional)<input name="report" type="file" accept="application/pdf,image/*" className="text-sm font-normal" /></label>
            <label className="field md:col-span-2 lg:col-span-4">Note<input name="note" placeholder="e.g. Q1 valuation by [valuer]" className="input" /></label>
          </ApiForm>
        </section>
      ) : <p className="card p-5 text-muted">Only admins can post valuations.</p>}
      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">History</h2>
        <div className="hscroll">
          <table className="tbl min-w-[680px]">
            <thead><tr><th>Effective</th><th>Estate</th><th>Type</th><th className="text-right">Value</th><th>Note</th><th>By</th></tr></thead>
            <tbody>{valuations.map((v) => <tr key={v.id}><td>{fmtDate(v.effectiveDate)}</td><td>{v.propertyType.estate.name}</td><td>{v.propertyType.name}</td><td className="text-right">{formatNaira(v.value)}{v.propertyType.kind === "LAND" ? " / m²" : ""}</td><td className="text-sm">{v.note}</td><td className="text-sm">{v.createdBy ? `${v.createdBy.firstName} ${v.createdBy.lastName}` : "—"}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
