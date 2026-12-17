import { requireStaff } from "@/lib/session";
import { api } from "@/lib/api";
import { StatusSelect } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

interface Row { id: string; name: string; phone: string; email: string | null; message: string | null; source?: string | null; status: string; createdAt: string; estate: { name: string } | null; preferredDate?: string }
const opts: [string, string][] = [["NEW", "New"], ["CONTACTED", "Contacted"], ["CLOSED", "Closed"]];

export default async function Leads() {
  await requireStaff("leads.manage");
  const { leads, visits } = await api<{ leads: Row[]; visits: Row[] }>("/v1/admin/leads");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Leads and site visits</h1>
      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">Site visits</h2>
        <div className="hscroll">
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Visit date</th><th>Name</th><th>Phone</th><th>Estate</th><th>Note</th><th>Status</th></tr></thead>
            <tbody>{visits.map((v) => <tr key={v.id}><td className="font-semibold">{fmtDate(v.preferredDate)}</td><td>{v.name}</td><td><a href={`tel:${v.phone}`}>{v.phone}</a></td><td>{v.estate?.name}</td><td className="text-sm">{v.message}</td><td><StatusSelect label={`Visit by ${v.name}`} path={`/v1/admin/site-visits/${v.id}`} value={v.status} options={opts} /></td></tr>)}</tbody>
          </table>
        </div>
        {visits.length === 0 && <p className="text-muted">No visits booked.</p>}
      </section>
      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">Enquiries</h2>
        <div className="hscroll">
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Received</th><th>Name</th><th>Contact</th><th>Estate</th><th>Message</th><th>Status</th></tr></thead>
            <tbody>{leads.map((l) => <tr key={l.id}><td>{fmtDate(l.createdAt)}</td><td>{l.name}</td><td className="text-sm"><a href={`tel:${l.phone}`}>{l.phone}</a><br />{l.email}</td><td>{l.estate?.name}</td><td className="text-sm">{l.message}</td><td><StatusSelect label={`Lead ${l.name}`} path={`/v1/admin/leads/${l.id}`} value={l.status} options={opts} /></td></tr>)}</tbody>
          </table>
        </div>
        {leads.length === 0 && <p className="text-muted">No enquiries yet.</p>}
      </section>
    </div>
  );
}
