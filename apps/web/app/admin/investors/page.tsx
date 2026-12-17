import { requireStaff } from "@/lib/session";
import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { Status } from "@/components/Status";
import { fmtDate } from "@/lib/format";
import type { SellerOption } from "@/components/SalesActions";

export default async function Investors({ searchParams }: { searchParams: Promise<{ q?: string; sellerId?: string }> }) {
  await requireStaff("clients.view_all");
  const { q = "", sellerId = "" } = await searchParams;
  const qs = new URLSearchParams({ ...(q ? { q } : {}), ...(sellerId ? { sellerId } : {}) }).toString();
  const { sellers } = await api<{ sellers: SellerOption[] }>("/v1/admin/seller-options");
  const { investors } = await api<{ investors: (User & { holdings: number; paid: number; balance: number; assignedSeller: { id: string; firstName: string; lastName: string } | null })[] }>(`/v1/admin/investors${qs ? `?${qs}` : ""}`);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">Clients</h1>
        <form className="flex gap-2" role="search">
          <label className="sr-only" htmlFor="q">Search investors</label>
          <input id="q" name="q" defaultValue={q} placeholder="Name, email or phone" className="input w-64" />
          <label className="sr-only" htmlFor="sellerId">Marketer</label>
          <select id="sellerId" name="sellerId" defaultValue={sellerId} className="input w-auto"><option value="">All marketers</option><option value="none">No marketer</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select>
          <button className="btn-dark">Search</button>
        </form>
      </div>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[940px]">
            <thead><tr><th>Name</th><th>Contact</th><th>Marketer</th><th>ID check</th><th>Properties</th><th className="text-right">Paid</th><th className="text-right">Balance</th><th>Joined</th></tr></thead>
            <tbody>
              {investors.map((u) => (
                <tr key={u.id}>
                  <td><Link href={`/admin/investors/${u.id}`} className="font-semibold text-forest">{u.firstName} {u.lastName}</Link></td>
                  <td className="text-sm">{u.email}<br />{u.phone}</td>
                  <td className="text-sm">{u.assignedSeller ? <Link href={`/admin/sellers/${u.assignedSeller.id}`} className="text-forest">{u.assignedSeller.firstName} {u.assignedSeller.lastName}</Link> : <span className="text-muted">None</span>}</td>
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
