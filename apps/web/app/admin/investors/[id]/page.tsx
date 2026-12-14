import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import type { HoldingSummary, Payment, User } from "@/lib/types";
import { Status } from "@/components/Status";
import { ActionButton, ApiForm } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

export default async function Investor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await apiOrNull<{ investor: User; holdings: HoldingSummary[]; payments: Payment[]; kyc: { id: string; idType: string; status: string; createdAt: string; reviewNote: string | null }[] }>(`/v1/admin/investors/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const u = d.investor;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/admin/investors" className="text-forest no-underline">← Investors</Link></p>
      <section className="card flex flex-wrap justify-between gap-4 p-6">
        <div>
          <h1 className="text-[26px] font-extrabold text-forest">{u.firstName} {u.lastName}</h1>
          <p className="text-muted">{u.email} · {u.phone}</p>
          <p className="mt-1 text-sm text-muted">Joined {fmtDate(u.createdAt)} · referral code {u.referralCode}{u.address ? ` · ${u.address}` : ""}</p>
          {u.nextOfKinName && <p className="text-sm text-muted">Next of kin: {u.nextOfKinName} {u.nextOfKinPhone}</p>}
        </div>
        <div><Status value={u.kycStatus} /></div>
      </section>

      {d.holdings.map((h) => (
        <section key={h.id} className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-forest">{h.unitLabel}</h2>
              <p className="text-sm text-muted">{h.reference} · {h.plan.name} · bought {fmtDate(h.purchasedAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Status value={h.status} />
              {h.status === "PAID" && <ActionButton path={`/v1/admin/holdings/${h.id}/allocate`} label="Mark allocated" className="btn-primary" confirm="Mark this property as allocated to the investor?" />}
              {h.status === "PENDING_DEPOSIT" && h.amountPaid === 0 && <ActionButton path={`/v1/admin/holdings/${h.id}/cancel`} label="Cancel reservation" className="btn-outline" confirm="Cancel and put the plot back on sale?" />}
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
            {[["Price", formatNaira(h.purchasePrice)], ["Total payable", formatNaira(h.totalPayable)], ["Paid", formatNaira(h.amountPaid)], ["Balance", formatNaira(h.balance)], ["Value now", formatNaira(h.currentValue)]].map(([k, v]) => (
              <div key={k}><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-forest">Upload a document for this property</summary>
            <ApiForm path={`/v1/admin/holdings/${h.id}/documents`} submit="Upload" success="Uploaded. The investor can see it now (title documents only once fully paid)." className="mt-3 flex flex-wrap items-end gap-3">
              <label className="field">Type
                <select name="kind" className="input">
                  <option value="SURVEY_PLAN">Survey plan</option><option value="DEED">Deed of assignment</option><option value="ALLOCATION_LETTER">Allocation letter</option>
                  <option value="CONTRACT">Signed contract</option><option value="OFFER_LETTER">Signed offer letter</option><option value="OTHER">Other</option>
                </select>
              </label>
              <label className="field">Title<input name="title" required className="input" /></label>
              <label className="field">File<input name="file" type="file" required accept="image/*,application/pdf" className="text-sm font-normal" /></label>
            </ApiForm>
          </details>
        </section>
      ))}

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">Payments</h2>
        <div className="hscroll">
          <table className="tbl min-w-[640px]">
            <thead><tr><th>Date</th><th>Property</th><th>Reference</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
            <tbody>{d.payments.map((p) => <tr key={p.id}><td>{fmtDate(p.paidAt ?? p.createdAt)}</td><td>{p.holding?.unitLabel}</td><td className="text-sm">{p.bankReference ?? p.reference}</td><td className="text-right">{formatNaira(p.amount)}</td><td><Status value={p.status} /></td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
