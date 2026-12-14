"use client";
import { useEffect, useMemo, useState } from "react";
import { buildSchedule, formatNaira } from "@markjob/shared";
import { call } from "@/lib/client";
import type { Plan, PropertyType } from "@/lib/types";

interface Plot { id: string; number: number; sizeSqm: number }

export function InvestForm({ estate, types, plans, sizes, initialType, initialPlot, kycPending }: {
  estate: { slug: string; name: string };
  types: PropertyType[];
  plans: Plan[];
  sizes: { sizeSqm: number; count: number }[];
  initialType?: string;
  initialPlot?: string;
  kycPending: boolean;
}) {
  const [typeId, setTypeId] = useState(types.find((t) => t.id === initialType)?.id ?? types[0].id);
  const [planId, setPlanId] = useState(plans[plans.length - 1]?.id ?? "");
  const [size, setSize] = useState<number | "">("");
  const [plots, setPlots] = useState<Plot[] | null>(null);
  const [plotId, setPlotId] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const type = types.find((t) => t.id === typeId)!;
  const plan = plans.find((p) => p.id === planId);
  const isLand = type.kind === "LAND";

  useEffect(() => {
    if (!isLand) return;
    setPlots(null);
    const q = new URLSearchParams({ status: "AVAILABLE" });
    if (size) q.set("size", String(size));
    fetch(`/api/proxy/v1/estates/${estate.slug}/plots?${q}`)
      .then((r) => r.json())
      .then((d: { plots: Plot[] }) => {
        setPlots(d.plots);
        const wanted = initialPlot ? d.plots.find((p) => String(p.number) === initialPlot) : undefined;
        setPlotId((cur) => (d.plots.some((p) => p.id === cur) ? cur : wanted?.id ?? ""));
      })
      .catch(() => setPlots([]));
  }, [isLand, size, estate.slug, initialPlot, reload]);

  const plot = plots?.find((p) => p.id === plotId);
  const price = isLand ? (plot ? type.price! * plot.sizeSqm : null) : type.price;
  const schedule = useMemo(() => (price && plan ? buildSchedule({ price, months: plan.months, depositPercent: plan.depositPercent, markupPercent: plan.markupPercent }) : null), [price, plan]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (isLand && !plotId) return setError("Choose a plot");
    if (!agree) return setError("Please accept the offer terms");
    setBusy(true);
    try {
      const { holding } = await call<{ holding: { id: string } }>("/v1/me/holdings", { json: { propertyTypeId: typeId, planId, plotId: isLand ? plotId : undefined } });
      const pay = await call<{ authorizationUrl: string }>("/v1/payments/initialize", { json: { holdingId: holding.id } });
      window.location.href = pay.authorizationUrl;
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      if ((err as { status?: number }).status === 409 && isLand) setReload((n) => n + 1);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-wrap items-start gap-8">
      <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-8">
        {kycPending && <p className="rounded-xl bg-amber-bg p-4 text-[15px] text-amber-ink">Your ID is being checked. You can reserve now; we confirm your allocation once the check is done.</p>}
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-lg font-bold text-forest">1. What would you like to buy?</legend>
          {types.map((t) => (
            <label key={t.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 bg-white p-4 ${t.id === typeId ? "border-teal" : "border-line"}`}>
              <span className="flex items-center gap-3"><input type="radio" name="type" checked={t.id === typeId} onChange={() => setTypeId(t.id)} className="h-5 w-5 accent-[#0d6b52]" />{t.name}</span>
              <span className="text-muted">{t.kind === "LAND" ? `${formatNaira(t.price!)} / m²` : formatNaira(t.price!)}</span>
            </label>
          ))}
        </fieldset>

        {isLand && (
          <fieldset>
            <legend className="mb-3 text-lg font-bold text-forest">2. Choose your plot</legend>
            <div className="flex flex-wrap items-end gap-3">
              <label className="field">Plot size
                <select className="input" value={size} onChange={(e) => setSize(e.target.value ? Number(e.target.value) : "")}>
                  <option value="">Any size</option>
                  {sizes.map((s) => <option key={s.sizeSqm} value={s.sizeSqm}>{s.sizeSqm} m² ({s.count} available)</option>)}
                </select>
              </label>
              <a href={`/tour/index.html`} target="_blank" rel="noopener" className="btn-outline">See plots on the 3D map</a>
            </div>
            <div className="mt-4 max-h-[300px] overflow-y-auto rounded-2xl border border-line bg-white p-3" role="radiogroup" aria-label="Available plots">
              {plots === null ? <p className="p-2 text-muted">Loading plots…</p> : plots.length === 0 ? <p className="p-2 text-muted">No plots of this size are free right now.</p> : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2">
                  {plots.map((p) => (
                    <label key={p.id} className={`relative flex cursor-pointer flex-col rounded-xl border-2 px-3 py-2 text-sm ${p.id === plotId ? "border-teal bg-mint" : "border-line"}`}>
                      <input type="radio" name="plot" className="sr-only" checked={p.id === plotId} onChange={() => setPlotId(p.id)} />
                      <span className="font-bold text-forest">Plot {p.number}</span>
                      <span className="text-muted">{p.sizeSqm} m²</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </fieldset>
        )}

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-lg font-bold text-forest">{isLand ? "3" : "2"}. How would you like to pay?</legend>
          {plans.map((p) => {
            const s = price ? buildSchedule({ price, months: p.months, depositPercent: p.depositPercent, markupPercent: p.markupPercent }) : null;
            return (
              <label key={p.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 bg-white p-4 ${p.id === planId ? "border-teal" : "border-line"}`}>
                <span className="flex items-center gap-3"><input type="radio" name="plan" checked={p.id === planId} onChange={() => setPlanId(p.id)} className="h-5 w-5 accent-[#0d6b52]" />
                  <span><span className="font-semibold">{p.name}</span><br /><span className="text-sm text-muted">{p.months ? `${p.depositPercent}% now, then ${p.months} monthly payments` : "Pay in full today"}</span></span>
                </span>
                <span className="text-right font-semibold">{s ? (p.months ? `${formatNaira(s.lines[1].amount)}/mo` : formatNaira(s.total)) : "—"}</span>
              </label>
            );
          })}
        </fieldset>
      </div>

      <aside className="card sticky top-6 flex min-w-0 flex-[1_1_300px] flex-col gap-4 p-6">
        <h2 className="text-lg font-bold text-forest">Your offer</h2>
        <dl className="flex flex-col gap-2 text-[15px]">
          <div className="flex justify-between"><dt className="text-muted">Property</dt><dd className="text-right font-semibold">{isLand ? (plot ? `Plot ${plot.number} · ${plot.sizeSqm} m²` : "Choose a plot") : type.name}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Price</dt><dd className="font-semibold">{price ? formatNaira(price) : "—"}</dd></div>
          {schedule && plan && plan.months > 0 && <div className="flex justify-between"><dt className="text-muted">Total over {plan.months} months</dt><dd className="font-semibold">{formatNaira(schedule.total)}</dd></div>}
        </dl>
        <div className="rounded-xl bg-sand-2 p-4">
          <p className="text-sm text-muted">Pay today</p>
          <p className="font-display text-[30px] font-extrabold text-forest">{schedule ? formatNaira(schedule.lines[0].amount) : "—"}</p>
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#0d6b52]" />
          <span>I accept the offer terms. My plot is reserved once the first payment is made.</span>
        </label>
        {error && <p role="alert" className="error-text">{error}</p>}
        <button className="btn-primary py-4 text-base" disabled={busy || !schedule}>{busy ? "Starting checkout…" : "Reserve and pay"}</button>
        <p className="text-xs leading-relaxed text-muted">Payments are processed securely by Paystack. You&apos;ll get a receipt in your account.</p>
      </aside>
    </form>
  );
}
