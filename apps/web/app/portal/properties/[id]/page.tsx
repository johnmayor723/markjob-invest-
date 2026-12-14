import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import type { DocumentItem, HoldingSummary, Payment, Update } from "@/lib/types";
import { Status } from "@/components/Status";
import { ValueChart } from "@/components/ValueChart";
import { fmtDate } from "@/lib/format";
import { PayPanel } from "./PayPanel";

const stepTone = { DONE: "border-teal", IN_PROGRESS: "border-[#e08a2b]", NOT_STARTED: "border-[#d6d2c7]" } as const;
const stepText = { DONE: "Done", IN_PROGRESS: "In progress", NOT_STARTED: "Not started" } as const;

export default async function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await apiOrNull<{ holding: HoldingSummary; payments: Payment[]; documents: DocumentItem[]; updates: Update[] }>(`/v1/me/holdings/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const { holding: h, payments, documents, updates } = d;
  const image = h.propertyType.image ?? h.estate.heroImage;
  const left = h.instalments.filter((i) => i.status === "DUE").length;
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted"><Link href="/portal" className="text-forest no-underline">Portfolio</Link> / {h.plot ? `Plot ${h.plot.number}` : h.propertyType.name}</p>

      <section className="card flex flex-wrap overflow-hidden">
        {image && <div className="relative min-h-[240px] flex-[1_1_340px]"><Image src={image} alt="" fill sizes="480px" className="object-cover" /></div>}
        <div className="flex flex-[1.4_1_420px] flex-col gap-3 p-7">
          <div className="flex flex-wrap gap-2"><Status value={h.status} />{h.status === "PAYING" && <span className="chip bg-[#eceae4] text-[#3d4a44]">{left} {left === 1 ? "payment" : "payments"} left</span>}</div>
          <h1 className="text-[28px] font-extrabold text-forest">{h.unitLabel}</h1>
          <p className="text-[15px] text-muted">{h.plan.name} plan · bought {fmtDate(h.purchasedAt, "long")} · ref {h.reference}</p>
          <div className="mt-2 grid grid-cols-3 gap-3">
            <div><p className="text-[13px] text-muted">Price paid</p><p className="font-display text-[21px] font-extrabold text-forest">{formatNaira(h.purchasePrice)}</p></div>
            <div><p className="text-[13px] text-muted">Current value</p><p className="font-display text-[21px] font-extrabold text-forest">{formatNaira(h.currentValue)}</p></div>
            <div><p className="text-[13px] text-muted">Gain</p><p className={`font-display text-[21px] font-extrabold ${h.gain >= 0 ? "text-teal-dark" : "text-danger"}`}>{formatNaira(h.gain, { sign: true })}</p></div>
          </div>
          {h.estate.tourUrl && <a href={h.estate.tourUrl} target="_blank" rel="noopener" className="btn-outline mt-2 self-start">Open 3D tour</a>}
        </div>
      </section>

      <div className="flex flex-wrap gap-4">
        <section className="card min-w-0 flex-[3_1_460px] p-6">
          <h2 className="text-lg font-bold text-forest">Value history</h2>
          <p className="mb-2 text-[13px] text-muted">Updated when Markjob posts a new valuation. Valuations are estimates, not a guaranteed sale price.</p>
          <ValueChart points={h.valueHistory} invested={h.purchasePrice} label={`Value of ${h.unitLabel}: ${formatNaira(h.currentValue)}`} />
        </section>
        <section id="pay" className="card flex min-w-0 flex-[2_1_300px] flex-col gap-3 p-6">
          <h2 className="text-lg font-bold text-forest">Payments</h2>
          <div className="h-2.5 rounded bg-[#e9e6dd]"><div className="h-2.5 rounded bg-teal" style={{ width: `${Math.min(100, h.paidPercent)}%` }} /></div>
          <div className="flex justify-between text-sm"><span><strong>{formatNaira(h.amountPaid)}</strong> paid</span><span className="text-muted">{formatNaira(h.balance)} left</span></div>
          {h.balance > 0 && h.status !== "CANCELLED" ? (
            <PayPanel holdingId={h.id} nextDue={h.nextInstalment} balance={h.balance} depositOnly={h.status === "PENDING_DEPOSIT"} />
          ) : <p className="rounded-xl bg-mint p-4 text-[15px] text-teal-ink">{h.status === "CANCELLED" ? "This reservation was cancelled." : "Fully paid. Thank you."}</p>}
        </section>
      </div>

      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold text-forest">{h.propertyType.kind === "LAND" ? "Estate works" : "Construction progress"}</h2>
        <ol className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
          {h.milestones.map((m) => (
            <li key={m.id} className={`border-t-4 pt-2.5 ${stepTone[m.status]}`}><strong>{m.name}</strong><br /><span className={m.status === "IN_PROGRESS" ? "text-amber-ink" : "text-muted"}>{m.status === "DONE" && m.completedAt ? `Done ${fmtDate(m.completedAt, "short")}` : stepText[m.status]}</span></li>
          ))}
        </ol>
        {updates.length > 0 && (
          <ul className="mt-6 flex flex-col gap-4">
            {updates.map((u) => (
              <li key={u.id} className="border-t border-line pt-4">
                <p className="text-[13px] text-muted">{fmtDate(u.publishedAt)}</p>
                <p className="font-semibold">{u.title}</p>
                <p className="text-[15px] text-[#2c3c34]">{u.body}</p>
                {u.photos.length > 0 && <div className="mt-2 grid grid-cols-3 gap-2">{u.photos.map((ph) => <img key={ph} src={`/api/proxy/v1/me/files/updates/${ph}`} alt="Site photo" className="aspect-[4/3] w-full rounded-xl object-cover" />)}</div>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-4">
        <section className="card min-w-0 flex-[3_1_460px] p-6">
          <h2 className="mb-3 text-lg font-bold text-forest">Payment schedule</h2>
          <div className="hscroll">
            <table className="tbl min-w-[460px]">
              <thead><tr><th>Payment</th><th>Due</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
              <tbody>
                {h.instalments.map((i) => {
                  const late = i.status === "DUE" && new Date(i.dueDate) < new Date();
                  return (
                    <tr key={i.id}>
                      <td>{i.label}</td><td>{fmtDate(i.dueDate)}</td><td className="text-right">{formatNaira(i.amount)}</td>
                      <td>{i.status === "PAID" ? <Status value="PAID" label="Paid" /> : late ? <Status value="FAILED" label="Overdue" /> : i.paidAmount > 0 ? <Status value="PENDING" label={`${formatNaira(i.paidAmount)} paid`} /> : <span className="text-sm text-muted">Due</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {payments.length > 0 && (
            <>
              <h3 className="mb-2 mt-6 font-bold text-forest">Payment history</h3>
              <div className="hscroll">
                <table className="tbl min-w-[460px]">
                  <thead><tr><th>Date</th><th>Reference</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
                  <tbody>{payments.map((p) => (
                    <tr key={p.id}><td>{fmtDate(p.paidAt ?? p.createdAt)}</td><td className="text-sm">{p.reference}</td><td className="text-right">{formatNaira(p.amount)}</td><td><Status value={p.status} /></td></tr>
                  ))}</tbody>
                </table>
              </div>
            </>
          )}
        </section>
        <section className="card flex min-w-0 flex-[2_1_300px] flex-col gap-2 p-6">
          <h2 className="mb-2 text-lg font-bold text-forest">Documents</h2>
          {documents.filter((x) => x.kind !== "RECEIPT").map((doc) => (
            doc.status === "AVAILABLE" ? (
              <a key={doc.id} href={`/api/proxy/v1/me/documents/${doc.id}/download`} target="_blank" rel="noopener" className="flex justify-between rounded-xl bg-sand-2 px-4 py-3 text-[15px] text-ink no-underline hover:bg-mint"><span>{doc.title}</span><span className="font-semibold text-teal-dark">Open</span></a>
            ) : (
              <p key={doc.id} className="flex justify-between rounded-xl bg-sand-2 px-4 py-3 text-[15px]"><span>{doc.title}</span><span className="text-muted">On full payment</span></p>
            )
          ))}
          <Link href="/portal/documents" className="mt-2 text-sm font-semibold text-forest">All documents and receipts →</Link>
        </section>
      </div>
    </div>
  );
}
