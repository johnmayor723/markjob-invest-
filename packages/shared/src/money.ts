/** All money is whole naira (integers). Gateways that need kobo multiply by 100 at the edge. */
export function formatNaira(n: number | null | undefined, opts: { compact?: boolean; sign?: boolean } = {}): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = opts.sign && n > 0 ? "+" : n < 0 ? "−" : "";
  const abs = Math.abs(n);
  if (opts.compact && abs >= 1_000_000) {
    const m = abs / 1_000_000;
    return `${sign}₦${m >= 100 ? m.toFixed(0) : m.toFixed(m % 1 === 0 ? 0 : 2).replace(/0$/, "")}m`;
  }
  return `${sign}₦${abs.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
}

export function percent(part: number, whole: number, digits = 1): number {
  if (!whole) return 0;
  return Math.round((part / whole) * 100 * 10 ** digits) / 10 ** digits;
}
