import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";

type Sale = { id: string; reference: string; unitLabel: string; status: string; purchasedAt: string; purchasePrice: number; totalPayable: number; amountPaid: number; balance: number; client: { firstName: string; lastName: string }; plot: { id: string; number: number } | null; estate: { name: string } };

export default async function AgentSales() {
  const { sales } = await api<{ sales: Sale[] }>("/v1/agent/sales");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">My sales</h1>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[860px]">
            <thead><tr><th>Date</th><th>Property</th><th>Client</th><th>Status</th><th className="text-right">Price</th><th className="text-right">Paid</th><th className="text-right">Balance</th></tr></thead>
            <tbody>{sales.map((s) => (
              <tr key={s.id}>
                <td>{fmtDate(s.purchasedAt)}</td>
                <td>{s.plot ? <Link href={`/agent/plots?number=${s.plot.number}`} className="text-forest">{s.unitLabel}</Link> : s.unitLabel}<br /><span className="text-xs text-muted">{s.reference}</span></td>
                <td>{s.client.firstName} {s.client.lastName}</td>
                <td><Status value={s.status} /></td>
                <td className="text-right">{formatNaira(s.purchasePrice)}</td>
                <td className="text-right">{formatNaira(s.amountPaid)}</td>
                <td className="text-right">{formatNaira(s.balance)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {sales.length === 0 && <p className="text-muted">No sales yet. When a client linked to you buys, it shows here.</p>}
      </section>
    </div>
  );
}
