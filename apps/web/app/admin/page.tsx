import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { can } from "@markjob/shared";
import { requireStaff } from "@/lib/session";

interface Overview {
  collectedThisMonth: number; overdueAmount: number; overdueHoldings: number; plotsTaken: number; plotsTotal: number; kycPending: number; newLeads7d: number; paymentsAwaiting: number;
  recentPayments: { id: string; amount: number; paidAt: string; reference: string; user: { firstName: string; lastName: string }; holding: { unitLabel: string } }[];
}

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const me = await requireStaff();
  const o = await api<Overview>("/v1/admin/overview");
  const isMd = can(me.role, "approvals.md");
  const ap = can(me.role, "approvals.decide") ? await api<{ pending: number; awaitingMd: number; unreviewed: number; mdQueried: number }>("/v1/admin/approvals/summary") : null;
  const kpis: [string, string, string?, string?][] = [
    ["Collected this month", formatNaira(o.collectedThisMonth, { compact: true })],
    ["Overdue", `${formatNaira(o.overdueAmount, { compact: true })} · ${o.overdueHoldings}`, "text-danger", "/admin/investors"],
    ["Plots taken", `${o.plotsTaken} / ${o.plotsTotal}`, undefined, "/admin/plots"],
    ["ID checks waiting", String(o.kycPending), undefined, "/admin/kyc"],
    ["New leads (7 days)", String(o.newLeads7d), undefined, "/admin/leads"],
  ];
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[28px] font-extrabold text-forest">Overview</h1>
      {denied && <p role="alert" className="rounded-2xl bg-amber-bg p-4 text-amber-ink">Your role doesn&apos;t have access to that page. Ask an admin if you need it.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map(([k, v, tone, href]) => {
          const inner = <><p className="text-[13px] text-muted">{k}</p><p className={`mt-1.5 font-display text-[22px] font-extrabold ${tone ?? "text-ink"}`}>{v}</p></>;
          return href ? <Link key={k} href={href} className="card p-4 no-underline hover:border-teal">{inner}</Link> : <div key={k} className="card p-4">{inner}</div>;
        })}
      </div>
      {ap && (
        <section aria-label="Approvals" className="grid gap-3 md:grid-cols-3">
          {(isMd
            ? [["Approved, waiting for your review", ap.unreviewed, "unreviewed"], ["Status changes for your approval", ap.awaitingMd, "md"], ["Requests waiting for a manager", ap.pending, "pending"]]
            : [["Requests waiting for your decision", ap.pending, "pending"], ["Status changes with the MD", ap.awaitingMd, "md"], ["Open MD queries", ap.mdQueried, "md_queried"]]
          ).map(([l, n, v]) => (
            <Link key={v as string} href={`/admin/approvals?view=${v}`} className={`card flex items-center justify-between p-5 no-underline ${Number(n) > 0 ? "border-teal bg-mint" : ""}`}>
              <span className="font-semibold text-ink">{l}</span><span className="font-display text-[28px] font-extrabold text-forest">{n}</span>
            </Link>
          ))}
        </section>
      )}
      {o.paymentsAwaiting > 0 && (
        <Link href="/admin/payments?status=AWAITING_CONFIRMATION" className="flex items-center justify-between rounded-2xl bg-amber-bg p-5 text-amber-ink no-underline">
          <span className="font-semibold">{o.paymentsAwaiting} bank {o.paymentsAwaiting === 1 ? "transfer needs" : "transfers need"} confirming</span><span className="font-bold">Review →</span>
        </Link>
      )}
      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">Recent payments</h2>
        <div className="hscroll">
          <table className="tbl min-w-[640px]">
            <thead><tr><th>Date</th><th>Investor</th><th>Property</th><th className="text-right">Amount</th></tr></thead>
            <tbody>{o.recentPayments.map((p) => <tr key={p.id}><td>{fmtDate(p.paidAt)}</td><td>{p.user.firstName} {p.user.lastName}</td><td>{p.holding.unitLabel}</td><td className="text-right">{formatNaira(p.amount)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
