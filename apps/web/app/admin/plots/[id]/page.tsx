import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { PlotAuditView, type PlotAudit } from "@/components/PlotAuditView";
import { ApiForm } from "@/components/AdminActions";

export default async function PlotPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("plots.view");
  const { id } = await params;
  const a = await apiOrNull<PlotAudit>(`/v1/admin/plots/${encodeURIComponent(id)}`);
  if (!a) notFound();
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href={`/admin/plots?estateId=${a.plot.estate.id}`} className="text-forest no-underline">← Plot audit</Link></p>
      <PlotAuditView a={a} />
      {can(me.role, "plots.update") && !a.current && (
        <details className="card p-5">
          <summary className="cursor-pointer font-bold text-forest">Change this plot&apos;s status</summary>
          <p className="mt-2 text-sm text-muted">For plots sold or held outside the app. Every change is recorded in the history above.</p>
          <ApiForm path={`/v1/admin/plots/${a.plot.id}`} method="PATCH" submit="Save status" className="mt-3 flex flex-wrap items-end gap-3">
            <label className="field">Status
              <select name="status" defaultValue={a.plot.status} className="input w-auto"><option value="AVAILABLE">Available</option><option value="RESERVED">Reserved</option><option value="SOLD">Sold</option></select>
            </label>
            <label className="field">Reason<input name="note" required maxLength={300} className="input w-72" placeholder="e.g. Sold offline, file MJ/2024/118" /></label>
          </ApiForm>
        </details>
      )}
    </div>
  );
}
