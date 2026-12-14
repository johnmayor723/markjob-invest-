import Image from "next/image";
import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { getUser } from "@/lib/session";
import type { HoldingSummary, Update } from "@/lib/types";
import { Status } from "@/components/Status";
import { ValueChart } from "@/components/ValueChart";
import { fmtDate } from "@/lib/format";

interface Portfolio {
  totals: { invested: number; currentValue: number; paid: number; balance: number; gain: number; gainPercent: number };
  nextPayment: { holdingId: string; unitLabel: string; label: string; dueDate: string; amount: number } | null;
  holdings: HoldingSummary[];
  series: { date: string; value: number; invested: number }[];
}

function greeting() {
  const h = Number(new Date().toLocaleString("en-NG", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const [user, p, { updates }] = await Promise.all([getUser(), api<Portfolio>("/v1/me/portfolio"), api<{ updates: Update[] }>("/v1/me/updates")]);
  const { totals, nextPayment, holdings } = p;
  const overdue = nextPayment && new Date(nextPayment.dueDate) < new Date();
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[15px] text-muted">{greeting()}, {user?.firstName}</p>
          <h1 className="mt-1 text-[32px] font-extrabold text-forest">Your portfolio</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {nextPayment && <Link href={`/portal/properties/${nextPayment.holdingId}#pay`} className="btn-outline">Make a payment</Link>}
          <Link href="/estates" className="btn-primary">Buy more</Link>
        </div>
      </div>

      {user?.kycStatus !== "APPROVED" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-bg p-5 text-amber-ink">
          <p className="text-[15px]">{user?.kycStatus === "PENDING" ? "We're checking your ID. We'll let you know when it's done." : "Verify your identity before you reserve a property."}</p>
          {user?.kycStatus !== "PENDING" && <Link href="/portal/profile#kyc" className="btn-dark">Verify now</Link>}
        </div>
      )}

      {holdings.length === 0 ? (
        <div className="card flex flex-wrap items-center gap-8 overflow-hidden">
          <div className="relative aspect-[4/3] w-full max-w-[420px] flex-[1_1_300px]"><Image src="/img/duplex.jpg" alt="" fill sizes="420px" className="object-cover" /></div>
          <div className="flex-[1_1_320px] p-8">
            <h2 className="text-2xl font-bold text-forest">You don&apos;t own anything yet</h2>
            <p className="mt-2 text-muted">Pick a plot at Heirs Garden from the 3D map and pay the deposit to reserve it.</p>
            <Link href="/estates/heirs-garden" className="btn-primary mt-5">See Heirs Garden</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-5"><p className="text-sm text-muted">Total invested</p><p className="mt-2 font-display text-[26px] font-extrabold text-forest">{formatNaira(totals.invested)}</p><p className="mt-1 text-[13px] text-muted">across {holdings.length} {holdings.length === 1 ? "property" : "properties"}</p></div>
            <div className="rounded-2xl bg-forest p-5 text-white"><p className="text-sm text-[#b9d3c9]">Current value</p><p className="mt-2 font-display text-[26px] font-extrabold">{formatNaira(totals.currentValue)}</p><p className="mt-1 text-[13px] text-[#7fe0c4]">From Markjob&apos;s latest valuations</p></div>
            <div className="card p-5"><p className="text-sm text-muted">Total gain</p><p className={`mt-2 font-display text-[26px] font-extrabold ${totals.gain >= 0 ? "text-teal-dark" : "text-danger"}`}>{formatNaira(totals.gain, { sign: true })}</p><p className={`mt-1 text-[13px] font-semibold ${totals.gain >= 0 ? "text-teal-dark" : "text-danger"}`}>{totals.gainPercent > 0 ? "+" : ""}{totals.gainPercent}%</p></div>
            <div className="card p-5"><p className="text-sm text-muted">Balance to pay</p><p className="mt-2 font-display text-[26px] font-extrabold text-forest">{formatNaira(totals.balance)}</p>
              <p className={`mt-1 text-[13px] font-semibold ${overdue ? "text-danger" : "text-amber-ink"}`}>{nextPayment ? `${overdue ? "Overdue" : "Next"}: ${formatNaira(nextPayment.amount)} ${overdue ? "since" : "on"} ${fmtDate(nextPayment.dueDate)}` : "Nothing due"}</p></div>
          </div>

          <div className="flex flex-wrap gap-4">
            <section className="card min-w-0 flex-[2_1_480px] p-6">
              <h2 className="text-lg font-bold text-forest">Portfolio value</h2>
              <p className="mb-2 text-[13px] text-muted">Solid line: value. Dashed line: amount invested.</p>
              <ValueChart points={p.series} label={`Portfolio value now ${formatNaira(totals.currentValue)} against ${formatNaira(totals.invested)} invested`} />
            </section>
            <section className="card flex min-w-0 flex-[1_1_280px] flex-col gap-3 p-6">
              <h2 className="text-lg font-bold text-forest">Latest from site</h2>
              {updates.length ? (
                <>
                  {updates[0].photos[0] && <img src={`/api/proxy/v1/me/files/updates/${updates[0].photos[0]}`} alt="" className="h-40 w-full rounded-xl object-cover" />}
                  <p className="font-semibold">{updates[0].title}</p>
                  <p className="text-[15px] text-muted">{updates[0].body}</p>
                  <p className="text-[13px] text-muted">{updates[0].estate?.name} · {fmtDate(updates[0].publishedAt)}</p>
                  <Link href="/portal/updates" className="mt-auto font-bold text-forest no-underline">All updates →</Link>
                </>
              ) : <p className="text-muted">Site updates for your estates will appear here.</p>}
            </section>
          </div>

          <section className="card p-6">
            <h2 className="mb-3 text-lg font-bold text-forest">Your properties</h2>
            <div className="hscroll">
              <table className="tbl min-w-[820px]">
                <thead><tr><th>Property</th><th>Bought</th><th className="text-right">Price paid</th><th className="text-right">Current value</th><th className="text-right">Gain</th><th>Paid</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {holdings.map((h) => (
                    <tr key={h.id}>
                      <td><strong className="text-forest">{h.plot ? `Plot ${h.plot.number}` : h.propertyType.name}</strong><br /><span className="text-[13px] text-muted">{h.estate.name}{h.plot ? ` · ${h.plot.sizeSqm} m²` : ""}</span></td>
                      <td>{fmtDate(h.purchasedAt)}</td>
                      <td className="text-right">{formatNaira(h.purchasePrice)}</td>
                      <td className="text-right">{formatNaira(h.currentValue)}</td>
                      <td className={`text-right font-semibold ${h.gain >= 0 ? "text-teal-dark" : "text-danger"}`}>{h.gainPercent > 0 ? "+" : ""}{h.gainPercent}%</td>
                      <td><div className="h-2 w-28 rounded bg-[#e9e6dd]"><div className="h-2 rounded bg-teal" style={{ width: `${Math.min(100, h.paidPercent)}%` }} /></div><span className="text-[13px] text-muted">{h.paidPercent}%</span></td>
                      <td><Status value={h.status} /></td>
                      <td><Link href={`/portal/properties/${h.id}`} className="font-semibold text-forest">View</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-mint p-6">
        <div><h2 className="text-lg font-bold text-forest">Invite a friend</h2><p className="mt-1 text-[15px] text-[#2c3c34]">Earn a reward when someone you refer makes their first payment.</p></div>
        <Link href="/portal/referrals" className="btn-dark">Get my link</Link>
      </section>
    </div>
  );
}
