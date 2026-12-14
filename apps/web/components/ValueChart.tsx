import { formatNaira } from "@markjob/shared";
import { monthLabel } from "@/lib/format";

/** Small step chart of value over time, with an optional "amount invested" line. Plain SVG, no client JS. */
export function ValueChart({ points, invested, height = 220, label }: { points: { date: string; value: number; invested?: number }[]; invested?: number; height?: number; label: string }) {
  const W = 640;
  const H = height;
  const padL = 64, padR = 12, padT = 14, padB = 28;
  if (points.length === 0) return <p className="text-muted">No value history yet.</p>;
  const pts = points.length === 1 ? [points[0], { ...points[0], date: new Date().toISOString() }] : [...points, { ...points[points.length - 1], date: new Date().toISOString() }];
  const t0 = +new Date(pts[0].date), t1 = Math.max(+new Date(pts[pts.length - 1].date), t0 + 864e5);
  const vals = pts.flatMap((p) => [p.value, p.invested ?? invested ?? p.value]);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || hi * 0.1;
  lo = Math.max(0, lo - pad); hi = hi + pad;
  const x = (t: number) => padL + ((t - t0) / (t1 - t0)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const step = (key: "value" | "invested") => pts.map((p, i) => {
    const v = key === "value" ? p.value : p.invested ?? invested ?? 0;
    const prev = i ? (key === "value" ? pts[i - 1].value : pts[i - 1].invested ?? invested ?? 0) : v;
    return `${i ? `L${x(+new Date(p.date))} ${y(prev)} ` : "M"}${x(+new Date(p.date))} ${y(v)}`;
  }).join(" ");
  const line = step("value");
  const area = `${line} L${x(t1)} ${H - padB} L${x(t0)} ${H - padB} Z`;
  const ticks = [0, 0.5, 1].map((f) => lo + (hi - lo) * f);
  const showInvested = invested !== undefined || pts.some((p) => p.invested !== undefined);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="#e9e6dd" />
          <text x={0} y={y(v) + 4} fontSize="11" fill="#55645c">{formatNaira(Math.round(v), { compact: true })}</text>
        </g>
      ))}
      <path d={area} fill="#1fb38e" fillOpacity="0.12" />
      {showInvested && <path d={step("invested")} fill="none" stroke="#55645c" strokeWidth="1.5" strokeDasharray="5 5" />}
      <path d={line} fill="none" stroke="#139273" strokeWidth="2.5" />
      <text x={padL} y={H - 8} fontSize="11" fill="#55645c">{monthLabel(pts[0].date)}</text>
      <text x={W - padR} y={H - 8} fontSize="11" fill="#55645c" textAnchor="end">Today</text>
    </svg>
  );
}
