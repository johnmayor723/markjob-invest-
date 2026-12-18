import Link from "next/link";
import { formatNaira, LABELS, UNIT_STATUSES } from "@markjob/shared";
import { Status } from "./Status";
import { ApiForm } from "./AdminActions";
import { fmtDate } from "@/lib/format";

type P = { id: string; firstName: string; lastName: string };
export interface UnitDetail {
  unit: { id: string; label: string; status: string; estate: { id: string; name: string }; block: { id: string; name: string; code: string }; type: { name: string; code: string } };
  full: boolean;
  current?: null | { id: string; reference: string; status: string; source: string; purchasePrice: number; totalPayable: number; amountPaid: number; balance: number; purchasedAt: string; user: P & { email: string; phone: string }; soldBy: P | null; plan: { name: string }; payments: { id: string; reference: string; amount: number; status: string; paidAt: string | null; channel: string | null }[] };
  history?: { id: string; reference: string; status: string; createdAt: string; user: P }[];
  events?: { id: string; type: string; fromStatus: string | null; toStatus: string | null; note: string | null; createdAt: string; actor: { firstName: string; lastName: string } | null }[];
  requests?: { id: string; reference: string; type: string; status: string; createdAt: string }[];
}

const EV: Record<string, string> = { RESERVED: "Reserved", DEPOSIT_PAID: "Deposit paid, unit sold", FULLY_PAID: "Paid in full", RELEASED: "Released", STATUS_CHANGED: "Status changed", PAYMENT_REVERSED: "Payment reversed" };

export function UnitView({ d, admin, canEditStatus, canRename }: { d: UnitDetail; admin?: boolean; canEditStatus?: boolean; canRename?: boolean }) {
  const c = d.current;
  return (
    <div className="flex flex-col gap-5">
      <section className="card flex flex-wrap items-start justify-between gap-4 p-6">
        <div>
          <p className="eyebrow">{d.unit.estate.name} · {d.unit.type.name}</p>
          <h1 className="text-[30px] font-extrabold text-forest">{d.unit.label}</h1>
          <p className="text-muted">Block {d.unit.block.code}</p>
        </div>
        <Status value={d.unit.status} />
      </section>

      {canEditStatus && (
        <section className="card p-5">
          <h2 className="font-bold text-forest">Change status (MD)</h2>
          <ApiForm path={`/v1/assets/units/${d.unit.id}`} method="PATCH" submit="Save status" className="mt-3 flex flex-wrap items-end gap-3">
            <label className="field">Status<select name="status" defaultValue={d.unit.status} className="input w-auto">{UNIT_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}</select></label>
            <label className="field">Reason<input name="note" required minLength={3} maxLength={300} className="input w-72" placeholder="e.g. Keys handed over 12 Dec" /></label>
          </ApiForm>
          {canRename && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-forest">Rename the {d.unit.block.name} block</summary>
              <ApiForm path={`/v1/assets/blocks/${d.unit.block.id}`} method="PATCH" submit="Rename" className="mt-3 flex flex-wrap items-end gap-3">
                <label className="field">New name<input name="name" required defaultValue={d.unit.block.name} className="input w-56" /></label>
              </ApiForm>
            </details>
          )}
        </section>
      )}

      {!d.full ? (
        <section className="card p-6"><p className="text-muted">{d.unit.status === "AVAILABLE" ? "This unit is available to sell. Send a “New sale” request to reserve it for your client." : "This unit isn't available."}</p></section>
      ) : (
        <>
          <section className="card p-6">
            <h2 className="mb-3 text-lg font-bold text-forest">Current owner</h2>
            {c ? (
              <div className="grid gap-4 md:grid-cols-3">
                <div><p className="text-sm text-muted">Client</p><p className="font-semibold">{admin ? <Link href={`/admin/investors/${c.user.id}`} className="text-forest">{c.user.firstName} {c.user.lastName}</Link> : `${c.user.firstName} ${c.user.lastName}`}</p><p className="text-sm text-muted">{c.user.email} · {c.user.phone}</p></div>
                <div><p className="text-sm text-muted">Sold by</p><p className="font-semibold">{c.soldBy ? `${c.soldBy.firstName} ${c.soldBy.lastName}` : "House sale"}</p><p className="text-sm text-muted">{c.source === "OFFICE" ? "Office sale (approved request)" : "Online"}</p></div>
                <div><p className="text-sm text-muted">Purchase</p><p className="font-semibold">{c.reference} <Status value={c.status} /></p><p className="text-sm text-muted">{c.plan.name} · {fmtDate(c.purchasedAt)}</p></div>
                <div><p className="text-sm text-muted">Price</p><p className="font-semibold">{formatNaira(c.purchasePrice)}</p></div>
                <div><p className="text-sm text-muted">Paid</p><p className="font-semibold">{formatNaira(c.amountPaid)} of {formatNaira(c.totalPayable)}</p></div>
                <div><p className="text-sm text-muted">Balance</p><p className="font-semibold">{formatNaira(c.balance)}</p></div>
              </div>
            ) : <p className="text-muted">Nobody holds this unit.</p>}
            {c && c.payments.length > 0 && (
              <div className="hscroll mt-4"><table className="tbl min-w-[520px]"><thead><tr><th>Date</th><th>Reference</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
                <tbody>{c.payments.map((p) => <tr key={p.id}><td>{p.paidAt ? fmtDate(p.paidAt) : ""}</td><td className="text-sm">{p.reference}{p.channel ? ` · ${p.channel}` : ""}</td><td className="text-right">{formatNaira(p.amount)}</td><td><Status value={p.status} /></td></tr>)}</tbody></table></div>
            )}
          </section>
          <section className="card p-6">
            <h2 className="mb-3 text-lg font-bold text-forest">History</h2>
            {!d.events?.length ? <p className="text-sm text-muted">No changes recorded yet.</p> : (
              <ol className="flex flex-col gap-3 border-l-2 border-line pl-5">
                {d.events.map((e) => (
                  <li key={e.id} className="relative">
                    <span aria-hidden className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-teal" />
                    <p className="font-semibold">{EV[e.type] ?? e.type}{e.fromStatus && e.toStatus ? ` · ${LABELS[e.fromStatus]} → ${LABELS[e.toStatus]}` : ""}</p>
                    <p className="text-sm text-muted">{fmtDate(e.createdAt, "long")}{e.actor ? ` · by ${e.actor.firstName} ${e.actor.lastName}` : " · automatic"}</p>
                    {e.note && <p className="text-sm">{e.note}</p>}
                  </li>
                ))}
              </ol>
            )}
            {!!d.requests?.length && (
              <>
                <h3 className="mb-2 mt-5 font-bold text-forest">Requests about this unit</h3>
                <ul className="text-sm">{d.requests.map((r) => <li key={r.id}><Link href={`/admin/approvals/${r.id}`} className="text-forest">{r.reference}</Link> · {LABELS[r.type]} · {fmtDate(r.createdAt)} · <Status value={r.status} /></li>)}</ul>
              </>
            )}
            {!!d.history?.length && (
              <>
                <h3 className="mb-2 mt-5 font-bold text-forest">Earlier purchases</h3>
                <ul className="text-sm">{d.history.map((h) => <li key={h.id}>{h.reference} · {h.user.firstName} {h.user.lastName} · {fmtDate(h.createdAt)} · <Status value={h.status} /></li>)}</ul>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
