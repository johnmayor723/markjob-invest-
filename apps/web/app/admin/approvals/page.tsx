import Link from "next/link";
import { can } from "@markjob/shared";
import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { RequestTable } from "@/components/RequestTable";
import type { RequestRow } from "@/lib/requests";

type Summary = { pending: number; queried: number; awaitingMd: number; unreviewed: number; mdQueried: number };

export default async function Approvals({ searchParams }: { searchParams: Promise<{ view?: string; type?: string }> }) {
  const me = await requireStaff();
  if (!can(me.role, "approvals.decide") && !can(me.role, "approvals.md")) await requireStaff("approvals.decide");
  const isMd = can(me.role, "approvals.md");
  const sp = await searchParams;
  const view = sp.view ?? (isMd ? "unreviewed" : "pending");
  const [s, { requests }] = await Promise.all([
    api<Summary>("/v1/admin/approvals/summary"),
    api<{ requests: RequestRow[] }>(`/v1/admin/approvals?view=${view}${sp.type ? `&type=${sp.type}` : ""}`),
  ]);
  const tabs: [string, string, number | null][] = [
    ["pending", "Waiting for a manager", s.pending],
    ["queried", "Queried, with the seller", s.queried],
    ["md", "Status changes for the MD", s.awaitingMd],
    ["unreviewed", "Approved, not yet reviewed by the MD", s.unreviewed],
    ["md_queried", "MD queries open", s.mdQueried],
    ["all", "All", null],
  ];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Approvals</h1>
      <p className="max-w-3xl text-sm text-muted">Staff and marketers send new clients, sales, payments and status changes here. Nothing takes effect until a manager approves it. The MD is notified of every approval and can mark it reviewed, query it or reverse it. Status changes also need the MD&apos;s approval.</p>
      <nav aria-label="Approval lists" className="flex flex-wrap gap-2">
        {tabs.map(([k, l, n]) => (
          <Link key={k} href={`/admin/approvals?view=${k}${sp.type ? `&type=${sp.type}` : ""}`} aria-current={view === k ? "page" : undefined} className={`chip no-underline ${view === k ? "bg-forest text-white" : "bg-[#eceae4] text-ink"}`}>{l}{n !== null ? ` · ${n}` : ""}</Link>
        ))}
      </nav>
      <form className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="view" value={view} />
        <label className="field text-sm">Type<select name="type" defaultValue={sp.type ?? ""} className="input w-auto"><option value="">All types</option><option value="NEW_CLIENT">New clients</option><option value="NEW_SALE">New sales</option><option value="PAYMENT">Payments</option><option value="STATUS_CHANGE">Status changes</option></select></label>
        <button className="btn-dark">Filter</button>
      </form>
      <section className="card p-5"><RequestTable rows={requests} base="/admin/approvals" /></section>
    </div>
  );
}
