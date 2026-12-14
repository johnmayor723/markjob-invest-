import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { Status } from "@/components/Status";
import { fmtDate } from "@/lib/format";

export default async function Investors({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { investors } = await api<{ investors: (User & { holdings: number; paid: number; balance: number })[] }>(`/v1/admin/investors${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">Investors</h1>
        <form className="flex gap-2" role="search">
          <label className="sr-only" htmlFor="q">Search investors</label>
          <input id="q" name="q" defaultValue={q} placeholder="Name, email or phone" className="input w-64" />
          <button className="btn-dark">Search</button>
        </form>
      </div>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[820px]">
            <thead><tr><th>Name</th><th>Contact</th><th>ID check</th><th>Properties</th><th className="text-right">Paid</th><th className="text-right">Balance</th><th>Joined</th></tr></thead>
            <tbody>
              {investors.map((u) => (
                <tr key={u.id}>
                  <td><Link href={`/admin/investors/${u.id}`} className="font-semibold text-forest">{u.firstName} {u.lastName}</Link></td>
                  <td className="text-sm">{u.email}<br />{u.phone}</td>
                  <td><Status value={u.kycStatus} /></td>
                  <td>{u.holdings}</td>
                  <td className="text-right">{formatNaira(u.paid)}</td>
                  <td className="text-right">{formatNaira(u.balance)}</td>
                  <td>{fmtDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {investors.length === 0 && <p className="text-muted">No investors found.</p>}
      </section>
    </div>
  );
}
