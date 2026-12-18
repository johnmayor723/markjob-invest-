import Link from "next/link";
import { formatNaira, LABELS } from "@markjob/shared";
import { UNIT_TONE, type AssetRegister } from "@/lib/assets";

const ORDER = ["AVAILABLE", "RESERVED", "SOLD", "ALLOCATED", "HANDED_OVER", "NOT_RELEASED"];

/** Summary table from the project budget, then every block with its units coloured by status. */
export function AssetRegisterView({ d, base, type }: { d: AssetRegister; base: string; type?: string }) {
  const showCost = d.types.some((t) => t.costPerUnit !== undefined);
  const totals = d.types.reduce((a, t) => ({ blocks: a.blocks + t.blocks.length, units: a.units + t.totalUnits, cost: a.cost + (t.costPerBlock ?? 0) * t.blocks.length }), { blocks: 0, units: 0, cost: 0 });
  const all: Record<string, number> = {};
  for (const t of d.types) for (const [k, v] of Object.entries(t.counts)) all[k] = (all[k] ?? 0) + v;
  const shown = type ? d.types.filter((t) => t.code === type) : d.types;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <div className="card p-4"><p className="text-[13px] text-muted">Blocks</p><p className="font-display text-[22px] font-extrabold">{totals.blocks}</p></div>
        <div className="card p-4"><p className="text-[13px] text-muted">Units</p><p className="font-display text-[22px] font-extrabold">{totals.units}</p></div>
        {ORDER.filter((k) => all[k]).map((k) => (
          <div key={k} className="card p-4"><p className="text-[13px] text-muted">{LABELS[k]}</p><p className="font-display text-[22px] font-extrabold">{all[k]}</p></div>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold text-forest">Building types</h2>
        <div className="hscroll">
          <table className="tbl min-w-[900px]">
            <thead><tr><th>Type</th><th>Named as</th><th className="text-right">Blocks</th><th className="text-right">Units / block</th><th className="text-right">Units</th>{showCost && <><th className="text-right">GFA / block</th><th className="text-right">Build cost / unit</th></>}<th>Available</th></tr></thead>
            <tbody>
              {d.types.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`${base}?type=${t.code}`} className="font-semibold text-forest">{t.name}</Link><br /><span className="text-xs text-muted">{t.code} · sold as {t.propertyType?.name ?? "not set"}</span></td>
                  <td className="text-sm">{t.blocks[0]?.label}{t.unitsPerBlock > 1 ? ` – ${t.unitWord} 1–${t.unitsPerBlock}` : ""}</td>
                  <td className="text-right">{t.blocks.length}</td>
                  <td className="text-right">{t.unitsPerBlock}</td>
                  <td className="text-right">{t.totalUnits}</td>
                  {showCost && <><td className="text-right">{t.gfaPerBlock?.toLocaleString()} m²</td><td className="text-right">{formatNaira(t.costPerUnit ?? 0)}</td></>}
                  <td>{t.counts.AVAILABLE ?? 0} of {t.totalUnits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {showCost && <p className="mt-3 text-xs text-muted">Build costs are the 2017 preliminary estimate (₦100,000 per m² of floor area), total {formatNaira(totals.cost)} before preliminaries, contingency and fees. Back office only.</p>}
      </section>

      <div className="flex flex-wrap items-center gap-2 text-sm" aria-label="Key">
        {ORDER.map((k) => <span key={k} className={`rounded-lg border px-2 py-1 ${UNIT_TONE[k]}`}>{LABELS[k]}</span>)}
        <span className="rounded-lg border border-dashed border-[#c2410c] px-2 py-1">Request pending</span>
        {type && <Link href={base} className="ml-auto font-semibold text-forest">Show all types</Link>}
      </div>

      {shown.map((t) => (
        <section key={t.id} className="card p-5">
          <h2 className="text-lg font-bold text-forest">{t.name} <span className="text-sm font-normal text-muted">· {t.blocks.length} blocks</span></h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {t.blocks.map((b) => (
              <li key={b.id} className="rounded-2xl border border-line p-3">
                <p className="font-semibold">{b.label} <span className="text-xs font-normal text-muted">{b.code}</span></p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {b.units.map((u) => (
                    <li key={u.id}>
                      <Link href={`${base}/units/${u.id}`} title={`${u.label}: ${LABELS[u.status]}${u.pending ? " (request pending)" : ""}`} className={`block min-w-[44px] rounded-lg border px-2 py-1.5 text-center text-sm font-semibold no-underline ${UNIT_TONE[u.status]} ${u.pending ? "outline-2 outline-dashed outline-[#c2410c] outline-offset-1" : ""}`}>
                        {t.unitsPerBlock === 1 ? t.unitWord : u.number}
                        <span className="sr-only"> {LABELS[u.status]}{u.pending ? ", request pending" : ""}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
