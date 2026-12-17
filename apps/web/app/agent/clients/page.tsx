import { formatNaira } from "@markjob/shared";
import { api } from "@/lib/api";
import { agentMe } from "@/lib/agent";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";
import { InviteForm } from "@/components/SalesActions";

type Client = { id: string; firstName: string; lastName: string; email: string; phone: string; kycStatus: string; createdAt: string; holdings: { unitLabel: string; status: string }[]; paid: number; balance: number };

export default async function AgentClients() {
  const me = await agentMe();
  const { clients } = await api<{ clients: Client[] }>("/v1/agent/clients");
  const active = me.seller.sellerProfile.status === "ACTIVE";
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">My clients</h1>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[820px]">
            <thead><tr><th>Name</th><th>Contact</th><th>ID check</th><th>Properties</th><th className="text-right">Paid</th><th className="text-right">Balance</th><th>Joined</th></tr></thead>
            <tbody>{clients.map((c) => (
              <tr key={c.id}>
                <td className="font-semibold">{c.firstName} {c.lastName}</td>
                <td className="text-sm">{c.email}<br />{c.phone}</td>
                <td><Status value={c.kycStatus} /></td>
                <td className="text-sm">{c.holdings.length ? c.holdings.map((h) => <span key={h.unitLabel} className="block">{h.unitLabel} <Status value={h.status} /></span>) : <span className="text-muted">None yet</span>}</td>
                <td className="text-right">{formatNaira(c.paid)}</td>
                <td className="text-right">{formatNaira(c.balance)}</td>
                <td>{fmtDate(c.createdAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {clients.length === 0 && <p className="text-muted">No clients yet. Share your client link from the overview page, or add a client below.</p>}
      </section>
      <section className="card p-5">
        <h2 className="text-lg font-bold text-forest">Add a client</h2>
        {active ? (
          <>
            <p className="mb-4 mt-1 text-sm text-muted">We&apos;ll create their account and link it to you. Send them the set-password link so they can sign in, complete their ID check and choose a property. Clients always pay Markjob directly.</p>
            <InviteForm path="/v1/agent/clients" submit="Create client account" note="Send this link to your client. It lets them choose a password and works for 7 days.">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="field">First name<input name="firstName" required className="input" /></label>
                <label className="field">Last name<input name="lastName" required className="input" /></label>
                <label className="field">Email<input name="email" type="email" required className="input" /></label>
                <label className="field">Phone<input name="phone" type="tel" required className="input" /></label>
              </div>
            </InviteForm>
          </>
        ) : <p className="mt-2 text-sm text-muted">You can add clients once Markjob approves your account.</p>}
      </section>
    </div>
  );
}
