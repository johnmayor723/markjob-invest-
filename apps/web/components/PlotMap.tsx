"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { MapPlot, PlotPlan } from "@/lib/plots";

const LIFT = 34;
const d = (c: number[]) => `M${c[0]} ${c[1]}${c.slice(2).map((v, i) => (i % 2 ? ` ${v}` : `L${v}`)).join("")}Z`;

/** Ray cast against the flat plan, never the raised block, so the choice can't flicker as it lifts. */
function inside(c: number[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) {
    if (c[i + 1] > y !== c[j + 1] > y && x < ((c[j] - c[i]) * (y - c[i + 1])) / (c[j + 1] - c[i + 1]) + c[i]) hit = !hit;
  }
  return hit;
}

function Block({ plot }: { plot: MapPlot }) {
  const { c } = plot;
  if (plot.rough) return <path className="plan-rough-on" d={d(c)} />;
  const walls: { y: number; path: string }[] = [];
  for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) {
    walls.push({ y: c[j + 1] + c[i + 1], path: d([c[j], c[j + 1], c[i], c[i + 1], c[i], c[i + 1] - LIFT, c[j], c[j + 1] - LIFT]) });
  }
  walls.sort((a, b) => a.y - b.y); // far walls first, so near ones hide them
  return (
    <g className={plot.free ? "plan-block" : "plan-block plan-block-held"}>
      <g className="plan-walls">{walls.map((w) => <path key={w.path} d={w.path} />)}</g>
      <path className="plan-top" d={d(c.map((v, i) => (i % 2 ? v - LIFT : v)))} />
    </g>
  );
}

/** The surveyed plan of an estate. Point at a plot to see it, tap or type its number to choose it. */
export function PlotMap({ plan, slug, start }: { plan: PlotPlan; slug: string; start?: number }) {
  const { plots, roads, width, height } = plan;
  const free = plots.filter((p) => p.free).length;
  const svg = useRef<SVGSVGElement>(null);
  const [chosen, setChosen] = useState(() => plots.find((p) => p.n === start) ?? plots.find((p) => p.free && !p.rough) ?? plots[0]);
  const [over, setOver] = useState<MapPlot | null>(null);
  const [typed, setTyped] = useState(String(chosen.n));
  const shown = over ?? chosen;
  const lines = useMemo(() => ({
    rough: plots.filter((p) => p.rough),
    free: plots.filter((p) => p.free && !p.rough).map((p) => d(p.c)).join(""),
    held: plots.filter((p) => !p.free && !p.rough).map((p) => d(p.c)).join(""),
  }), [plots]);

  function at(e: React.PointerEvent | React.MouseEvent) {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return plots.findLast((q) => inside(q.c, p.x, p.y)) ?? null;
  }
  function choose(p: MapPlot) { setChosen(p); setOver(null); setTyped(String(p.n)); }

  const unknown = typed !== String(chosen.n);
  return (
    <div className="plan">
      <svg ref={svg} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Survey plan of ${plots.length} plots, ${free} available`} className="plan-map"
        onPointerMove={(e) => { if (e.pointerType === "mouse") setOver(at(e)); }}
        onPointerLeave={() => setOver(null)}
        onClick={(e) => { const p = at(e); if (p) choose(p); }}>
        {roads.map(({ name, line: [x1, y1, x2, y2] }) => (
          <g key={x1}>
            <path className="plan-road" d={`M${x1} ${y1}L${x2} ${y2}`} />
            {name && <text className="plan-label" textAnchor="middle" transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`} dy="-12">{name}</text>}
          </g>
        ))}
        {lines.rough.map((p) => <path key={p.n} className={p.free ? "plan-free" : "plan-held"} d={d(p.c)} />)}
        <path className="plan-held" d={lines.held} />
        <path className="plan-free" d={lines.free} />
        <Block key={shown.n} plot={shown} />
      </svg>
      <div className="plan-read">
        <label className="plan-field">Plot
          <input className="input" inputMode="numeric" value={over ? over.n : typed} maxLength={4} aria-describedby="plan-detail"
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setTyped(v);
              const p = plots.find((q) => String(q.n) === v);
              if (p) choose(p);
            }} />
        </label>
        <p id="plan-detail" aria-live={over ? "off" : "polite"}>
          {!over && unknown ? "No plot with that number" : <><strong>{shown.m2.toLocaleString("en-NG")} m²</strong><br />{shown.free ? "Available" : "Not available"}{shown.rough && ", outline approximate"}</>}
        </p>
        {chosen.free && !unknown && <Link href={`/estates/${slug}/invest?plot=${chosen.n}`} className="btn-dark">Reserve plot {chosen.n}</Link>}
      </div>
    </div>
  );
}
