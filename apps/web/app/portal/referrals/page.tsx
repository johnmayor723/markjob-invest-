import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { SITE_URL } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { CopyButton } from "@/components/CopyButton";
import { Status } from "@/components/Status";

export default async function Referrals() {
  const d = await api<{ referralCode: string; totalEarned: number; referred: { firstName: string; joinedAt: string; reward: { status: string; amount: number } | null }[] }>("/v1/me/referrals");
  const link = `${SITE_URL}/register?ref=${d.referralCode}`;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-[32px] font-extrabold text-forest">Refer and earn</h1>
      <section className="rounded-2xl bg-mint p-6">
        <p className="text-[15px] text-[#2c3c34]">Share your link. When someone signs up with it and makes their first payment, you earn a reward.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <code className="rounded-xl bg-white px-4 py-3 text-[15px]">{link}</code>
          <CopyButton text={link} />
        </div>
        <p className="mt-3 text-sm">Your code: <strong>{d.referralCode}</strong> · Earned so far: <strong>{formatNaira(d.totalEarned)}</strong></p>
      </section>
      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">People you&apos;ve referred</h2>
        {d.referred.length === 0 ? <p className="text-muted">No one yet.</p> : (
          <table className="tbl"><thead><tr><th>Name</th><th>Joined</th><th>Reward</th></tr></thead>
            <tbody>{d.referred.map((r, i) => <tr key={i}><td>{r.firstName}</td><td>{fmtDate(r.joinedAt)}</td><td>{r.reward ? <><Status value={r.reward.status === "PAID" ? "PAID" : "PENDING"} label={r.reward.status === "PAID" ? "Paid" : "Earned"} /> {formatNaira(r.reward.amount)}</> : <span className="text-muted">After their first payment</span>}</td></tr>)}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
