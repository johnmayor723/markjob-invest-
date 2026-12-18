import { formatNaira } from "@markjob/shared";
export const naira = (n: number) => formatNaira(n);
export const nairaShort = (n: number) => formatNaira(n, { compact: true });
export const date = (d: string | Date, long = false) =>
  new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: long ? "long" : "short", year: "numeric", timeZone: "Africa/Lagos" });
export const time = (d: string | Date) => new Date(d).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
export const greeting = () => { const h = Number(new Date().toLocaleString("en-NG", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" })); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
