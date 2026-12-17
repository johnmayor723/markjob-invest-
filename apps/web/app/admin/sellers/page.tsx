import Link from "next/link";
import { can, formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { Status } from "@/components/Status";
import { InviteForm } from "@/components/SalesActions";
import type { Seller } from "@/lib/sales";

export default async function Sellers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireStaff("sellers.manage");
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => ["type", "status", "q"].includes(k) && v) as [string, string][]).toString();
  const { sellers } = await api<{ sellers: Seller[] }>(`/v1/admin/sellers${qs ? `?${qs}` : ""}`);
  const waiting = sellers.filter((s) => s.sellerProfile.status === "PENDING" && s.onboarding.steps.filter((x) => x.key !== "approval").every((x) => x.done)).length;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">Staff and marketers</h1>
        <Link href="/admin/performance" className="btn-outline no-underline">Sales performance</Link>
      </div>
      {waiting > 0 && <Link href="/admin/sellers?status=PENDING" className="rounded-2xl bg-amber-bg p-4 font-semibold text-amber-ink no-underline">{waiting} marketer{waiting === 1 ? " has" : "s have"} finished onboarding and {waiting === 1 ? "is" : "are"} waiting for approval →</Link>}
      <section className="card p-5">
        <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
          <label className="field text-sm">Search<input name="q" defaultValue={sp.q} placeholder="Name, email or code" className="input w-56" /></label>
          <label className="field text-sm">Type<select name="type" defaultValue={sp.type ?? ""} className="input w-auto"><option value="">All</option><option value="INDEPENDENT">Independent marketers</option><option value="STAFF">Staff</option></select></label>
          <label className="field text-sm">Status<select name="status" defaultValue={sp.status ?? ""} className="input w-auto"><option value="">All</option><option value="PENDING">Pending</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select></label>
          <button className="btn-dark">Filter</button>
        </form>
        <div className="hscroll">
          <table className="tbl min-w-[960px]">
            <thead><tr><th>Name</th><th>Code</th><th>Type</th><th>Status</th><th>Onboarding</th><th className="text-right">Clients</th><th className="text-right">Sales</th><th className="text-right">Collected</th><th className="text-right">Commission</th></tr></thead>
            <tbody>
              {sellers.map((s) => {
                const done = s.onboarding.steps.filter((x) => x.done).length;
                return (
                  <tr key={s.id}>
                    <td><Link href={`/admin/sellers/${s.id}`} className="font-semibold text-forest">{s.firstName} {s.lastName}</Link><br /><span className="text-sm text-muted">{s.email}</span></td>
                    <td className="font-mono text-sm">{s.sellerProfile.code}</td>
                    <td className="text-sm">{s.sellerProfile.type === "INDEPENDENT" ? "Independent" : s.role === "MANAGER" ? "Staff (manager)" : "Staff"}</td>
                    <td><Status value={s.sellerProfile.status} /></td>
                    <td className="text-sm">{s.sellerProfile.type === "INDEPENDENT" ? `${done} of ${s.onboarding.steps.length}` : "n/a"}</td>
                    <td className="text-right">{s.performance.clients}</td>
                    <td className="text-right">{s.performance.sales}</td>
                    <td className="text-right">{formatNaira(s.performance.collected)}</td>
                    <td className="text-right">{formatNaira(s.performance.commissionEarned)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {sellers.length === 0 && <p className="text-muted">Nobody matches.</p>}
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold text-forest">Add a staff member or marketer</h2>
        <p className="mb-4 mt-1 text-sm text-muted">Staff accounts are active straight away. Independent marketers finish onboarding (ID check, bank details, agreement) and then need approval. Marketers can also apply themselves at /marketers.</p>
        <InviteForm path="/v1/admin/sellers" submit="Create account" note="Send this link to the person so they can choose a password. It works for 7 days. (Email sending isn't connected yet.)">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="field">First name<input name="firstName" required className="input" /></label>
            <label className="field">Last name<input name="lastName" required className="input" /></label>
            <label className="field">Email<input name="email" type="email" required className="input" /></label>
            <label className="field">Phone<input name="phone" type="tel" required className="input" /></label>
            <label className="field">Account type
              <select name="role" className="input" defaultValue="MARKETER">
                <option value="MARKETER">Independent marketer</option>
                <option value="STAFF">Staff (sales and operations)</option>
                <option value="MANAGER">Sales manager</option>
                {can(me.role, "staff.manage") && <option value="ADMIN">Admin</option>}
              </select>
            </label>
            <label className="field">Commission % (optional)<input name="commissionRate" type="number" min={0} max={50} step="0.5" placeholder="Default" className="input" /></label>
            <label className="field md:col-span-3">Region (optional)<input name="region" className="input" placeholder="e.g. Lekki, Badagry, Abuja" /></label>
          </div>
        </InviteForm>
      </section>
    </div>
  );
}
