import Link from "next/link";
import { formatNaira, LABELS } from "@markjob/shared";
import { Status } from "./Status";
import { fmtDate } from "@/lib/format";
import { METHODS, NOTE_LABEL, type RequestDetail } from "@/lib/requests";

const when = (d: string) => `${fmtDate(d, "long")} ${new Date(d).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}`;

/** A request with its details and the full conversation. `admin` adds links into the back office. */
export function RequestView({ r, admin }: { r: RequestDetail; admin?: boolean }) {
  const d = r.data;
  const rows: [string, React.ReactNode][] = [];
  if (r.type === "NEW_CLIENT") rows.push(["Name", `${d.firstName} ${d.lastName}`], ["Email", d.email], ["Phone", d.phone], ...(d.address ? [["Address", d.address] as [string, React.ReactNode]] : []));
  if (r.client && r.type !== "NEW_CLIENT") rows.push(["Client", admin ? <Link href={`/admin/investors/${r.client.id}`} className="text-forest">{r.client.firstName} {r.client.lastName}</Link> : `${r.client.firstName} ${r.client.lastName}`]);
  if (r.unit) rows.push(["Unit", admin ? <Link href={`/admin/assets/units/${r.unit.id}`} className="text-forest">{r.unit.label}</Link> : r.unit.label], ["Unit status now", <Status key="s" value={r.unit.status} />]);
  if (r.plot) rows.push(["Plot", admin ? <Link href={`/admin/plots/${r.plot.id}`} className="text-forest">Plot {r.plot.number} · {r.plot.sizeSqm} m²</Link> : `Plot ${r.plot.number} · ${r.plot.sizeSqm} m²`], ["Plot status now", <Status key="p" value={r.plot.status} />]);
  if (r.type === "NEW_SALE") rows.push(["Payment plan", r.plan?.name ?? ""], ["Agreed price", d.agreedPrice ? formatNaira(Number(d.agreedPrice)) : "List price"]);
  if (r.type === "PAYMENT") {
    if (r.holding) rows.push(["Purchase", `${r.holding.unitLabel} (${r.holding.reference})`], ["Balance now", formatNaira(r.holding.totalPayable - r.holding.amountPaid)]);
    rows.push(["Amount", <b key="a">{formatNaira(Number(d.amount))}</b>], ["Paid on", fmtDate(String(d.paidOn), "long")], ["Method", METHODS.find(([k]) => k === d.method)?.[1] ?? d.method], ["Reference", d.bankReference || "None"]);
  }
  if (r.type === "STATUS_CHANGE") rows.push(["Change to", <Status key="t" value={String(d.toStatus)} />], ["Reason", d.reason]);
  if (r.holding && r.type === "NEW_SALE") rows.push(["Purchase created", admin ? <Link href={`/admin/investors/${r.client?.id}`} className="text-forest">{r.holding.reference}</Link> : r.holding.reference]);

  return (
    <div className="flex flex-col gap-5">
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{LABELS[r.type]} · {r.reference}</p>
            <h1 className="mt-1 text-[26px] font-extrabold leading-tight text-forest">{r.title}</h1>
            <p className="mt-1 text-sm text-muted">Sent by {r.submittedBy?.firstName} {r.submittedBy?.lastName} on {when(r.createdAt)}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Status value={r.status} />
            {r.status === "APPROVED" && <span className="text-xs text-muted">{r.mdReviewedAt ? "Reviewed by the MD" : "Waiting for MD review"}</span>}
            {r.mdQueried && <span className="chip bg-amber-bg text-amber-ink">MD query open</span>}
          </div>
        </div>
        <dl className="mt-5 grid gap-x-8 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
          {rows.map(([k, val]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold">{val}</dd></div>)}
        </dl>
        {r.proofFile && <p className="mt-4"><a href={`/api/proxy/v1/requests/${r.id}/proof`} target="_blank" rel="noopener" className="font-semibold text-forest">Open proof of payment</a></p>}
      </section>

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">History</h2>
        <ol className="flex flex-col gap-3 border-l-2 border-line pl-5">
          {r.notes.map((n) => (
            <li key={n.id} className="relative">
              <span aria-hidden className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full ${n.action.includes("QUER") || n.action.includes("REJECT") || n.action === "REVERSED" ? "bg-[#c2410c]" : "bg-teal"}`} />
              <p className="font-semibold">{NOTE_LABEL[n.action] ?? n.action} <span className="font-normal text-muted">· {n.author.firstName} {n.author.lastName} · {when(n.createdAt)}</span></p>
              {n.body && <p className="whitespace-pre-line">{n.body}</p>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
