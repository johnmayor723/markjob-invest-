import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import type { Payment } from "@/lib/types";
import { Status } from "@/components/Status";
import { fmtDate } from "@/lib/format";

const how = { PAYSTACK: "Paystack", MOCK: "Test checkout", BANK_TRANSFER: "Bank transfer" };

export default async function Payments() {
  const { payments } = await api<{ payments: Payment[] }>("/v1/me/payments");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] font-extrabold text-forest">Payments</h1>
      <section className="card p-6">
        {payments.length === 0 ? <p className="text-muted">No payments yet.</p> : (
          <div className="hscroll">
            <table className="tbl min-w-[760px]">
              <thead><tr><th>Date</th><th>Property</th><th>Method</th><th>Reference</th><th className="text-right">Amount</th><th>Status</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{fmtDate(p.paidAt ?? p.createdAt)}</td>
                    <td>{p.holding ? <Link href={`/portal/properties/${p.holding.id}`} className="text-forest">{p.holding.unitLabel}</Link> : "—"}</td>
                    <td>{how[p.provider]}{p.channel ? ` · ${p.channel}` : ""}</td>
                    <td className="text-sm">{p.reference}</td>
                    <td className="text-right">{formatNaira(p.amount)}</td>
                    <td><Status value={p.status} />{p.failureReason && <span className="block text-[13px] text-muted">{p.failureReason}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
