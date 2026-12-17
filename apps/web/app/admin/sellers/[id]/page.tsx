import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";
import { ApiForm, StatusSelect } from "@/components/AdminActions";
import { NewLinkButton } from "@/components/SalesActions";
import { PerfTiles, OnboardingList } from "@/components/SalesBits";
import type { Commission, Seller } from "@/lib/sales";

type Client = { id: string; firstName: string; lastName: string; email: string; phone: string; kycStatus: string; createdAt: string; holdings: number; paid: number; balance: number };
type Sale = { id: string; reference: string; unitLabel: string; status: string; purchasedAt: string; purchasePrice: number; totalPayable: number; amountPaid: number; client: { id: string; firstName: string; lastName: string }; plot: { id: string; number: number } | null };

export default async function SellerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireStaff("sellers.manage");
  const { id } = await params;
  const { from = "", to = "" } = await searchParams;
  const qs = new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString();
  const d = await apiOrNull<{ seller: Seller; clients: Client[]; sales: Sale[]; commissions: Commission[] }>(`/v1/admin/sellers/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`);
  if (!d) notFound();
  const s = d.seller;
  const p = s.sellerProfile;
  const independent = p.type === "INDEPENDENT";
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/admin/sellers" className="text-forest no-underline">← Staff and marketers</Link></p>
      <section className="card flex flex-wrap justify-between gap-4 p-6">
        <div>
          <h1 className="text-[26px] font-extrabold text-forest">{s.firstName} {s.lastName}</h1>
          <p className="text-muted">{s.email} · {s.phone}</p>
          <p className="mt-1 text-sm text-muted">{independent ? "Independent marketer" : "Staff"} · code <span className="font-mono font-semibold text-ink">{p.code}</span> · {p.commissionRate}% commission · joined {fmtDate(s.createdAt)}{p.region ? ` · ${p.region}` : ""}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusSelect path={`/v1/admin/sellers/${s.id}`} value={p.status} label="Account status" options={[["PENDING", "Pending"], ["ACTIVE", "Active (approved)"], ["SUSPENDED", "Suspended"]]} />
          <NewLinkButton path={`/v1/admin/sellers/${s.id}/invite`} />
        </div>
      </section>

      {independent && (
        <section className="card p-6">
          <h2 className="mb-3 text-lg font-bold text-forest">Onboarding</h2>
          <OnboardingList o={s.onboarding} />
          <div className="mt-4 grid gap-2 text-sm md:grid-cols-3">
            <p><span className="text-muted">Bank:</span> {p.bankName ?? "Not set"}</p>
            <p><span className="text-muted">Account:</span> {p.accountName ?? ""} {p.accountNumber ?? ""}</p>
            <p><span className="text-muted">Agreement:</span> {p.agreementAcceptedAt ? `accepted ${fmtDate(p.agreementAcceptedAt)}` : "not yet"}</p>
          </div>
          {s.kycStatus === "PENDING" && <p className="mt-3 text-sm"><Link href="/admin/kyc" className="font-semibold text-forest">Review their ID in ID checks →</Link></p>}
          {p.experience && <p className="mt-3 text-sm"><span className="text-muted">Experience they shared:</span> {p.experience}</p>}
        </section>
      )}

      <section className="card p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-bold text-forest">Performance</h2>
          <form className="flex flex-wrap items-end gap-2">
            <label className="field text-sm">From<input type="date" name="from" defaultValue={from} className="input w-auto" /></label>
            <label className="field text-sm">To<input type="date" name="to" defaultValue={to} className="input w-auto" /></label>
            <button className="btn-dark">Apply</button>
          </form>
        </div>
        <PerfTiles p={s.performance} />
      </section>

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">Settings</h2>
        <ApiForm path={`/v1/admin/sellers/${s.id}`} method="PATCH" submit="Save" reset={false} className="grid gap-4 md:grid-cols-3">
          <label className="field">Commission %<input name="commissionRate" type="number" min={0} max={50} step="0.5" defaultValue={p.commissionRate} className="input" /></label>
          <label className="field">Region<input name="region" defaultValue={p.region ?? ""} className="input" /></label>
          <label className="field">Bank<input name="bankName" defaultValue={p.bankName ?? ""} className="input" /></label>
          <label className="field">Account name<input name="accountName" defaultValue={p.accountName ?? ""} className="input" /></label>
          <label className="field">Account number<input name="accountNumber" inputMode="numeric" defaultValue={p.accountNumber ?? ""} className="input" /></label>
          <label className="field md:col-span-3">Private notes<textarea name="notes" rows={2} defaultValue={p.notes ?? ""} className="input" /></label>
        </ApiForm>
        <p className="mt-2 text-xs text-muted">A new commission rate applies to payments confirmed from now on.</p>
      </section>

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">Clients ({d.clients.length})</h2>
        <div className="hscroll"><table className="tbl min-w-[720px]">
          <thead><tr><th>Name</th><th>Contact</th><th>ID check</th><th className="text-right">Properties</th><th className="text-right">Paid</th><th className="text-right">Balance</th></tr></thead>
          <tbody>{d.clients.map((c) => <tr key={c.id}><td><Link href={`/admin/investors/${c.id}`} className="font-semibold text-forest">{c.firstName} {c.lastName}</Link></td><td className="text-sm">{c.email}<br />{c.phone}</td><td><Status value={c.kycStatus} /></td><td className="text-right">{c.holdings}</td><td className="text-right">{formatNaira(c.paid)}</td><td className="text-right">{formatNaira(c.balance)}</td></tr>)}</tbody>
        </table></div>
        {d.clients.length === 0 && <p className="text-sm text-muted">No clients yet.</p>}
      </section>

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold text-forest">Sales ({d.sales.length})</h2>
        <div className="hscroll"><table className="tbl min-w-[760px]">
          <thead><tr><th>Date</th><th>Property</th><th>Client</th><th>Status</th><th className="text-right">Price</th><th className="text-right">Paid</th></tr></thead>
          <tbody>{d.sales.map((h) => <tr key={h.id}><td>{fmtDate(h.purchasedAt)}</td><td>{h.plot ? <Link href={`/admin/plots/${h.plot.id}`} className="text-forest">{h.unitLabel}</Link> : h.unitLabel}</td><td><Link href={`/admin/investors/${h.client.id}`} className="text-forest">{h.client.firstName} {h.client.lastName}</Link></td><td><Status value={h.status} /></td><td className="text-right">{formatNaira(h.purchasePrice)}</td><td className="text-right">{formatNaira(h.amountPaid)}</td></tr>)}</tbody>
        </table></div>
        {d.sales.length === 0 && <p className="text-sm text-muted">No sales yet.</p>}
      </section>

      <section className="card p-6">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold text-forest">Commission</h2><Link href={`/admin/commissions?sellerId=${s.id}`} className="text-sm font-semibold text-forest">Manage →</Link></div>
        <div className="hscroll"><table className="tbl min-w-[640px]">
          <thead><tr><th>Date</th><th>Payment</th><th className="text-right">Payment amount</th><th className="text-right">Commission</th><th>Status</th></tr></thead>
          <tbody>{d.commissions.map((c) => <tr key={c.id}><td>{fmtDate(c.createdAt)}</td><td className="text-sm">{c.payment.reference}<br /><span className="text-muted">{c.holding.unitLabel}</span></td><td className="text-right">{formatNaira(c.baseAmount)}</td><td className="text-right">{formatNaira(c.amount)} <span className="text-xs text-muted">({c.rate}%)</span></td><td><Status value={c.status} /></td></tr>)}</tbody>
        </table></div>
        {d.commissions.length === 0 && <p className="text-sm text-muted">No commission yet.</p>}
      </section>
    </div>
  );
}
