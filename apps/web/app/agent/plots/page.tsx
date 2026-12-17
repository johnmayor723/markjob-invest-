import { api, ApiError } from "@/lib/api";
import { Status } from "@/components/Status";
import { PlotLookup } from "@/components/SalesActions";
import { PlotAuditView, type PlotAudit } from "@/components/PlotAuditView";

type Result = ({ mine: true } & PlotAudit) | { mine: false; plot: { number: number; sizeSqm: number; status: string; estate: { name: string } } };

export default async function AgentPlots({ searchParams }: { searchParams: Promise<{ estateId?: string; number?: string }> }) {
  const sp = await searchParams;
  const { estates } = await api<{ estates: { id: string; name: string }[] }>("/v1/estates", { auth: false });
  const estateId = sp.estateId ?? estates[0]?.id;
  let r: Result | null = null;
  let error = "";
  if (sp.number && estateId) {
    try { r = await api<Result>(`/v1/agent/plots?estateId=${estateId}&number=${encodeURIComponent(sp.number)}`); }
    catch (e) { if (e instanceof ApiError && e.status < 500) error = e.message; else throw e; }
  }
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Plot check</h1>
      <section className="card p-5">
        <p className="mb-3 text-sm text-muted">Check whether a plot is still for sale before you offer it to a client. You see full details for plots you sold.</p>
        <PlotLookup estates={estates} base="/agent/plots" initialEstate={estateId} />
        {error && <p role="alert" className="error-text mt-3">{error}</p>}
      </section>
      {r && (r.mine ? <PlotAuditView a={r} links="agent" /> : (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-6">
          <div><p className="eyebrow">{r.plot.estate.name}</p><h2 className="text-2xl font-extrabold text-forest">Plot {r.plot.number}</h2><p className="text-muted">{r.plot.sizeSqm} m²</p></div>
          <div className="text-right"><Status value={r.plot.status} /><p className="mt-2 text-sm">{r.plot.status === "AVAILABLE" ? "Available to sell" : "Not available"}</p></div>
        </section>
      ))}
    </div>
  );
}
