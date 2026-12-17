import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { agentMe } from "@/lib/agent";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";
import { maskAcct, type Commission } from "@/lib/sales";

export default async function AgentCommissions() {
  const [me, { commissions }] = await Promise.all([agentMe(), api<{ commissions: Commission[] }>("/v1/agent/commissions")]);
  const p = me.performance.allTime;
  const sp = me.seller.sellerProfile;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Commission</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Earned", p.commissionEarned], ["Waiting for approval", p.commissionPending], ["Approved, to be paid", p.commissionApproved], ["Paid to you", p.commissionPaid]].map(([k, v]) => (
          <div key={k as string} className="card p-4"><p className="text-[13px] text-muted">{k}</p><p className="mt-1 font-display text-[22px] font-extrabold">{formatNaira(v as number)}</p></div>
        ))}
      </div>
      <p className="text-sm text-muted">You earn {sp.commissionRate}% of each payment your clients make. Payouts go to {sp.bankName ?? "your bank"} {maskAcct(sp.accountNumber)}.</p>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[720px]">
            <thead><tr><th>Date</th><th>Client payment</th><th className="text-right">Payment</th><th className="text-right">Your commission</th><th>Status</th></tr></thead>
            <tbody>{commissions.map((c) => (
              <tr key={c.id}>
                <td>{fmtDate(c.createdAt)}</td>
                <td className="text-sm">{c.holding.user?.firstName} {c.holding.user?.lastName}<br /><span className="text-muted">{c.holding.unitLabel}</span></td>
                <td className="text-right">{formatNaira(c.baseAmount)}</td>
                <td className="text-right font-semibold">{formatNaira(c.amount)}</td>
                <td><Status value={c.status} />{c.paidAt && <p className="text-xs text-muted">Paid {fmtDate(c.paidAt)}</p>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {commissions.length === 0 && <p className="text-muted">No commission yet.</p>}
      </section>
    </div>
  );
}
