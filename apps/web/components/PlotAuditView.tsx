import Link from "next/link";
import { formatNaira, LABELS } from "@markjob/shared";
import { Status } from "./Status";
import { fmtDate } from "@/lib/format";

type Person = { id: string; firstName: string; lastName: string };
export interface PlotAudit {
  plot: { id: string; number: number; sizeSqm: number; status: string; estate: { id: string; name: string; location: string } };
  current: null | {
    id: string; reference: string; status: string; unitLabel: string; purchasedAt: string; purchasePrice: number; totalPayable: number; amountPaid: number; balance: number; paidPercent: number; overdue: number; allocatedAt: string | null;
    user: Person & { email: string; phone: string; kycStatus: string; assignedSeller: Person | null };
    soldBy: (Person & { role: string; sellerProfile: { code: string; type: string } | null }) | null;
    plan: { name: string; months: number };
    payments: { id: string; reference: string; amount: number; channel: string | null; status: string; paidAt: string | null; createdAt: string }[];
    instalments: { seq: number; label: string; amount: number; paidAmount: number; dueDate: string; status: string }[];
    documents: { id: string; kind: string; title: string; status: string; file: string | null }[];
    commissions: { id: string; amount: number; status: string }[];
  };
  history: { id: string; reference: string; status: string; createdAt: string; amountPaid: number; user: Person; soldBy: Person | null }[];
  events: { id: string; type: string; fromStatus: string | null; toStatus: string | null; note: string | null; createdAt: string; actor: { firstName: string; lastName: string; role: string } | null }[];
}

const EVENT: Record<string, string> = {
  RESERVED: "Reserved", DEPOSIT_PAID: "Deposit paid, plot sold", FULLY_PAID: "Paid in full", ALLOCATED: "Allocated to owner",
  RELEASED: "Released back to sale", STATUS_CHANGED: "Status changed", SELLER_CHANGED: "Seller changed",
};

/** Everything about one plot: status, owner, who sold it, money, documents and its full history. */
export function PlotAuditView({ a, links = "admin" }: { a: PlotAudit; links?: "admin" | "agent" }) {
  const c = a.current;
  const person = (p: Person, href: string) => (links === "admin" ? <Link href={href} className="font-semibold text-forest">{p.firstName} {p.lastName}</Link> : <span className="font-semibold">{p.firstName} {p.lastName}</span>);
  return (
    <div className="flex flex-col gap-5">
      <section className="card flex flex-wrap items-start justify-between gap-4 p-6">
        <div>
          <p className="eyebrow">{a.plot.estate.name}</p>
          <h1 className="text-[30px] font-extrabold text-forest">Plot {a.plot.number}</h1>
          <p className="text-muted">{a.plot.sizeSqm} m² · {a.plot.estate.location}</p>
        </div>
        <div className="text-right">
          <Status value={a.plot.status} />
          <p className="mt-2 text-sm text-muted">{a.plot.status === "AVAILABLE" ? "On sale" : a.plot.status === "RESERVED" ? "Held, waiting for deposit" : ""}</p>
        </div>
      </section>

      {c ? (
        <section className="card p-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <h2 className="text-sm font-semibold text-muted">Owner</h2>
              <p className="mt-1">{person(c.user, `/admin/investors/${c.user.id}`)}</p>
              <p className="text-sm text-muted">{c.user.email}<br />{c.user.phone}</p>
              <p className="mt-1 text-sm">ID check: <Status value={c.user.kycStatus} /></p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-muted">Sold by</h2>
              {c.soldBy ? (
                <>
                  <p className="mt-1">{person(c.soldBy, `/admin/sellers/${c.soldBy.id}`)}</p>
                  <p className="text-sm text-muted">{c.soldBy.sellerProfile?.code} · {c.soldBy.sellerProfile?.type === "INDEPENDENT" ? "Independent marketer" : "Staff"}</p>
                </>
              ) : <p className="mt-1 font-semibold">House sale (no marketer)</p>}
              {c.commissions.length > 0 && <p className="mt-1 text-sm text-muted">Commission so far: {formatNaira(c.commissions.filter((x) => x.status !== "VOID").reduce((s, x) => s + x.amount, 0))}</p>}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-muted">Purchase</h2>
              <p className="mt-1 font-semibold">{c.reference} <Status value={c.status} /></p>
              <p className="text-sm text-muted">{c.plan.name} · bought {fmtDate(c.purchasedAt)}{c.allocatedAt ? ` · allocated ${fmtDate(c.allocatedAt)}` : ""}</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm md:grid-cols-5">
            {[["Price", formatNaira(c.purchasePrice)], ["Total payable", formatNaira(c.totalPayable)], ["Paid", `${formatNaira(c.amountPaid)} (${c.paidPercent}%)`], ["Balance", formatNaira(c.balance)], ["Overdue", formatNaira(c.overdue)]].map(([k, v]) => (
              <div key={k}><dt className="text-muted">{k}</dt><dd className={`font-semibold ${k === "Overdue" && c.overdue > 0 ? "text-danger" : ""}`}>{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 font-bold text-forest">Payments</h3>
              <div className="hscroll"><table className="tbl min-w-[440px]">
                <thead><tr><th>Date</th><th>Reference</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
                <tbody>{c.payments.map((p) => <tr key={p.id}><td>{fmtDate(p.paidAt ?? p.createdAt)}</td><td className="text-sm">{p.reference}</td><td className="text-right">{formatNaira(p.amount)}</td><td><Status value={p.status} /></td></tr>)}</tbody>
              </table></div>
              {c.payments.length === 0 && <p className="text-sm text-muted">No payments yet.</p>}
            </div>
            <div>
              <h3 className="mb-2 font-bold text-forest">Schedule</h3>
              <div className="hscroll"><table className="tbl min-w-[440px]">
                <thead><tr><th>Due</th><th>Instalment</th><th className="text-right">Paid / due</th><th>Status</th></tr></thead>
                <tbody>{c.instalments.map((i) => <tr key={i.seq}><td>{fmtDate(i.dueDate)}</td><td>{i.label}</td><td className="text-right text-sm">{formatNaira(i.paidAmount)} / {formatNaira(i.amount)}</td><td><Status value={i.status} /></td></tr>)}</tbody>
              </table></div>
            </div>
          </div>
          <h3 className="mb-2 mt-5 font-bold text-forest">Documents</h3>
          <ul className="flex flex-wrap gap-2">{c.documents.map((d) => <li key={d.id} className="rounded-xl border border-line px-3 py-2 text-sm">{d.title} <Status value={d.status} /></li>)}</ul>
        </section>
      ) : (
        <section className="card p-6"><p className="text-muted">Nobody owns or holds this plot right now.</p></section>
      )}

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">History</h2>
        {a.events.length === 0 ? <p className="text-sm text-muted">No recorded changes yet.</p> : (
          <ol className="flex flex-col gap-3 border-l-2 border-line pl-5">
            {a.events.map((e) => (
              <li key={e.id} className="relative">
                <span aria-hidden className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-teal" />
                <p className="font-semibold">{EVENT[e.type] ?? e.type}{e.fromStatus && e.toStatus ? ` · ${LABELS[e.fromStatus] ?? e.fromStatus} → ${LABELS[e.toStatus] ?? e.toStatus}` : ""}</p>
                <p className="text-sm text-muted">{fmtDate(e.createdAt, "long")} {new Date(e.createdAt).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}{e.actor ? ` · by ${e.actor.firstName} ${e.actor.lastName}` : " · automatic"}</p>
                {e.note && <p className="text-sm">{e.note}</p>}
              </li>
            ))}
          </ol>
        )}
        {a.history.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 font-bold text-forest">Earlier purchases of this plot</h3>
            <ul className="text-sm">{a.history.map((h) => <li key={h.id}>{h.reference} · {h.user.firstName} {h.user.lastName} · {fmtDate(h.createdAt)} · <Status value={h.status} />{h.soldBy ? ` · sold by ${h.soldBy.firstName} ${h.soldBy.lastName}` : ""}</li>)}</ul>
          </>
        )}
      </section>
    </div>
  );
}
