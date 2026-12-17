import { formatNaira } from "@markjob/shared";
import type { Onboarding, Perf } from "@/lib/sales";

export function PerfTiles({ p, compact }: { p: Perf; compact?: boolean }) {
  const tiles: [string, string, string?][] = [
    ["Clients", String(p.clients), `${p.newClients} new in period`],
    ["Sales", String(p.sales), formatNaira(p.salesValue, { compact: true }) + " value"],
    ["Collected", formatNaira(p.collected, { compact: true }), "confirmed payments"],
    ["Outstanding", formatNaira(p.outstanding, { compact: true }), "still to pay"],
    ["Commission earned", formatNaira(p.commissionEarned, { compact: true }), `${formatNaira(p.commissionPaid, { compact: true })} paid`],
    ["Conversion", `${p.conversion}%`, `${p.buyingClients} of ${p.clients} clients bought`],
  ];
  return (
    <div className={`grid grid-cols-2 gap-3 ${compact ? "md:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-6"}`}>
      {tiles.map(([k, v, sub]) => (
        <div key={k} className="rounded-2xl border border-line bg-sand-2 p-4">
          <p className="text-[13px] text-muted">{k}</p>
          <p className="mt-1 font-display text-[22px] font-extrabold text-ink">{v}</p>
          {sub && <p className="text-xs text-muted">{sub}</p>}
        </div>
      ))}
    </div>
  );
}

export function OnboardingList({ o }: { o: Onboarding }) {
  return (
    <ol className="flex flex-col gap-2">
      {o.steps.map((s, i) => (
        <li key={s.key} className="flex items-center gap-3">
          <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${s.done ? "bg-teal text-white" : "border-2 border-line text-muted"}`}>{s.done ? "✓" : i + 1}</span>
          <span className={s.done ? "" : "text-muted"}>{s.label}{s.key === "id" && s.done && !s.approved ? " (sent, being checked)" : ""}</span>
          <span className="sr-only">{s.done ? "done" : "to do"}</span>
        </li>
      ))}
    </ol>
  );
}
