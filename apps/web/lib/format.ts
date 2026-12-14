export { formatNaira as naira, LABELS } from "@markjob/shared";

export const fmtDate = (d: string | Date | null | undefined, style: "medium" | "long" | "short" = "medium") =>
  d ? new Date(d).toLocaleDateString("en-NG", { dateStyle: style, timeZone: "Africa/Lagos" }) : "—";

export const monthLabel = (d: string | Date) => new Date(d).toLocaleDateString("en-NG", { month: "short", year: "2-digit", timeZone: "Africa/Lagos" });
