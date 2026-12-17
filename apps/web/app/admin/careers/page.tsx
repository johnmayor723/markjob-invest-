import Link from "next/link";
import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { Status } from "@/components/Status";
import { ApiForm } from "@/components/AdminActions";
import { JobFields } from "@/components/JobFields";
import type { Job } from "@/lib/careers";

export default async function Careers() {
  await requireStaff("careers.manage");
  const { jobs } = await api<{ jobs: Job[] }>("/v1/admin/jobs");
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">Careers</h1>
        <Link href="/careers" className="btn-outline no-underline">View careers page</Link>
      </div>
      <section className="card p-5">
        <div className="hscroll">
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Role</th><th>Department</th><th>Status</th><th>Closes</th><th className="text-right">Applications</th></tr></thead>
            <tbody>{jobs.map((j) => (
              <tr key={j.id}>
                <td><Link href={`/admin/careers/${j.id}`} className="font-semibold text-forest">{j.title}</Link><br /><span className="text-sm text-muted">{j.location}</span></td>
                <td>{j.department}</td>
                <td><Status value={j.status!} /></td>
                <td>{j.closesAt ? fmtDate(j.closesAt) : "Open-ended"}</td>
                <td className="text-right">{j.applications}{j.newApplications ? <span className="chip ml-2 bg-amber-bg text-amber-ink">{j.newApplications} new</span> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {jobs.length === 0 && <p className="text-muted">No roles yet.</p>}
      </section>
      <details className="card p-5">
        <summary className="cursor-pointer font-bold text-forest">Post a new role</summary>
        <ApiForm path="/v1/admin/jobs" submit="Save role" success="Saved. Open roles appear on the careers page straight away." className="mt-4 flex flex-col gap-4"><JobFields /></ApiForm>
      </details>
    </div>
  );
}
