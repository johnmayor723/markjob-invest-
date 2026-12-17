import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { ApiForm, StatusSelect } from "@/components/AdminActions";
import { JobFields } from "@/components/JobFields";
import { APP_STATUSES, type Job } from "@/lib/careers";

type Application = { id: string; name: string; email: string; phone: string; location: string | null; linkedin: string | null; coverNote: string | null; status: string; notes: string | null; createdAt: string };

export default async function JobAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> }) {
  await requireStaff("careers.manage");
  const { id } = await params;
  const { status = "" } = await searchParams;
  const d = await apiOrNull<{ job: Job }>(`/v1/admin/jobs/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const { applications } = await api<{ applications: Application[] }>(`/v1/admin/applications?jobId=${d.job.id}${status ? `&status=${status}` : ""}`);
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/admin/careers" className="text-forest no-underline">← Careers</Link></p>
      <h1 className="text-[28px] font-extrabold text-forest">{d.job.title}</h1>
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-forest">Applications ({applications.length})</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href={`/admin/careers/${d.job.id}`} className={`chip no-underline ${!status ? "bg-forest text-white" : "bg-[#eceae4] text-ink"}`}>All</Link>
            {APP_STATUSES.map(([v, l]) => <Link key={v} href={`/admin/careers/${d.job.id}?status=${v}`} className={`chip no-underline ${status === v ? "bg-forest text-white" : "bg-[#eceae4] text-ink"}`}>{l}</Link>)}
          </div>
        </div>
        <ul className="flex flex-col gap-3">
          {applications.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{a.name}</p>
                  <p className="text-sm text-muted">{a.email} · {a.phone}{a.location ? ` · ${a.location}` : ""} · applied {fmtDate(a.createdAt)}</p>
                  <p className="mt-1 flex flex-wrap gap-3 text-sm">
                    <a href={`/api/proxy/v1/admin/applications/${a.id}/cv`} target="_blank" rel="noopener" className="font-semibold text-forest">Open CV (PDF)</a>
                    {a.linkedin && <a href={a.linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest">LinkedIn</a>}
                  </p>
                </div>
                <StatusSelect path={`/v1/admin/applications/${a.id}`} value={a.status} label={`Status for ${a.name}`} options={APP_STATUSES} />
              </div>
              {a.coverNote && <p className="mt-3 whitespace-pre-line text-sm">{a.coverNote}</p>}
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-semibold text-forest">{a.notes ? "Notes" : "Add notes"}</summary>
                <ApiForm path={`/v1/admin/applications/${a.id}`} method="PATCH" submit="Save notes" reset={false} className="mt-2 flex flex-col gap-2">
                  <textarea name="notes" rows={3} defaultValue={a.notes ?? ""} className="input" aria-label={`Notes on ${a.name}`} />
                </ApiForm>
              </details>
            </li>
          ))}
        </ul>
        {applications.length === 0 && <p className="text-muted">No applications{status ? " with this status" : " yet"}.</p>}
      </section>
      <details className="card p-5">
        <summary className="cursor-pointer font-bold text-forest">Edit this role</summary>
        <ApiForm path={`/v1/admin/jobs/${d.job.id}`} method="PATCH" submit="Save changes" reset={false} className="mt-4 flex flex-col gap-4"><JobFields job={d.job} /></ApiForm>
      </details>
    </div>
  );
}
