import { requireStaff } from "@/lib/session";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { ActionButton } from "@/components/AdminActions";
import { Status } from "@/components/Status";
import { fmtDate } from "@/lib/format";

export default async function Rewards() {
  await requireStaff("commissions.view_all");
  const { rewards } = await api<{ rewards: { id: string; amount: number; status: string; createdAt: string; referrer: { firstName: string; lastName: string; email: string }; referee: { firstName: string; lastName: string } }[] }>("/v1/admin/rewards");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Referral rewards</h1>
      <section className="card p-5">
        {rewards.length === 0 ? <p className="text-muted">No rewards earned yet.</p> : (
          <div className="hscroll">
            <table className="tbl min-w-[720px]">
              <thead><tr><th>Earned</th><th>Referrer</th><th>Referred</th><th className="text-right">Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{rewards.map((r) => (
                <tr key={r.id}><td>{fmtDate(r.createdAt)}</td><td>{r.referrer.firstName} {r.referrer.lastName}<br /><span className="text-[13px] text-muted">{r.referrer.email}</span></td><td>{r.referee.firstName} {r.referee.lastName}</td><td className="text-right">{formatNaira(r.amount)}</td>
                  <td><Status value={r.status === "PAID" ? "PAID" : "PENDING"} label={r.status === "PAID" ? "Paid" : "To pay"} /></td>
                  <td>{r.status !== "PAID" && <ActionButton path={`/v1/admin/rewards/${r.id}/paid`} label="Mark paid" confirm="Have you paid this reward?" />}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
