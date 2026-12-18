import { apiOrNull } from "./api";

/**
 * One plot on the tilted plan: number, size in m², free to buy, then its corners as x,y pairs.
 * `rough` marks an outline the survey file draws far larger than the plot's size, over its neighbours.
 */
export interface MapPlot { n: number; m2: number; free: boolean; rough: boolean; c: number[] }
export interface PlotPlan { width: number; height: number; plots: MapPlot[]; roads: { name: string; line: number[] }[] }

type Pt = [number, number];
// Road centre lines from the survey drawing. The API only holds plots.
const ROADS: Record<string, { name: string; line: [Pt, Pt] }[]> = {
  "heirs-garden": [
    { name: "Lagos–Badagry Expressway", line: [[14.33, -931.59], [870.43, -332.19]] },
    { name: "", line: [[-191.53, -507.77], [719.07, -132.39]] },
  ],
};

const TURN = (20 * Math.PI) / 180;
const SQUASH = 0.55;
const PAD = 24;
const tilt = ([north, east]: number[]): Pt => [
  east * Math.cos(TURN) + north * Math.sin(TURN),
  (east * Math.sin(TURN) - north * Math.cos(TURN)) * SQUASH,
];

const area = (p: number[][]) => Math.abs(p.reduce((sum, [x, y], i) => { const [a, b] = p.at(i - 1)!; return sum + a * y - x * b; }, 0)) / 2;

/** The estate's surveyed plots, largest outline first so the specific one is drawn and picked on top. Projected for PlotMap. Null when the estate has no survey or the API is down. */
export async function loadPlan(slug: string): Promise<PlotPlan | null> {
  const d = await apiOrNull<{ plots: { number: number; sizeSqm: number; status: string; polygon: number[][] | null }[] }>(
    `/v1/estates/${encodeURIComponent(slug)}/plots?polygons=1`, { auth: false },
  ).catch(() => null);
  const surveyed = (d?.plots ?? []).flatMap((p) => (p.polygon?.length ? [{ ...p, drawn: area(p.polygon) }] : [])).sort((a, b) => b.drawn - a.drawn);
  if (!surveyed.length) return null;
  const tilted = surveyed.map((p) => p.polygon!.map(tilt));
  const roads = (ROADS[slug] ?? []).map((r) => ({ name: r.name, line: r.line.map(tilt) }));
  // Framed on the plots alone: the roads run off the edge, as they do on the survey.
  const xs = tilted.flat().map((p) => p[0]);
  const ys = tilted.flat().map((p) => p[1]);
  const x0 = Math.min(...xs) - PAD, y0 = Math.min(...ys) - PAD - 20;
  const place = (pts: Pt[]) => pts.flatMap(([x, y]) => [Math.round(x - x0), Math.round(y - y0)]);
  return {
    width: Math.ceil(Math.max(...xs) - x0 + PAD),
    height: Math.ceil(Math.max(...ys) - y0 + PAD),
    plots: surveyed.map((p, i) => ({ n: p.number, m2: p.sizeSqm, free: p.status === "AVAILABLE", rough: p.drawn > p.sizeSqm * 1.25, c: place(tilted[i]) })),
    roads: roads.map((r) => ({ name: r.name, line: place(r.line) })),
  };
}
