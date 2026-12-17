import { requireStaff } from "@/lib/session";
import { api } from "@/lib/api";
import { ActionButton, ApiForm } from "@/components/AdminActions";
import type { Update } from "@/lib/types";
import { fmtDate } from "@/lib/format";

interface EstateFull { id: string; name: string; propertyTypes: { id: string; name: string }[] }

export default async function AdminUpdates() {
  await requireStaff("updates.post");
  const [{ updates }, { estates }] = await Promise.all([api<{ updates: (Update & { id: string })[] }>("/v1/admin/updates"), api<{ estates: { id: string }[] }>("/v1/admin/estates")]);
  const full = await Promise.all(estates.map((e) => api<{ estate: EstateFull }>(`/v1/admin/estates/${e.id}`).then((r) => r.estate)));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Site updates</h1>
      <section className="card p-5">
        <h2 className="mb-3 text-[17px] font-bold text-forest">Post an update</h2>
        <p className="mb-4 text-sm text-muted">Investors who own property in the estate see it in their account. Pick a property type to show it only to its owners.</p>
        <ApiForm path="/v1/admin/updates" submit="Post update" success="Posted">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="field">Estate<select name="estateId" required className="input">{full.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
            <label className="field">Only for (optional)<select name="propertyTypeId" className="input"><option value="">Everyone in the estate</option>{full.map((e) => e.propertyTypes.map((pt) => <option key={pt.id} value={pt.id}>{e.name}: {pt.name}</option>))}</select></label>
          </div>
          <label className="field">Title<input name="title" required className="input" /></label>
          <label className="field">What happened<textarea name="body" required rows={4} className="input" /></label>
          <label className="field">Photos (up to 6)<input name="photos" type="file" multiple accept="image/*" className="text-sm font-normal" /></label>
        </ApiForm>
      </section>
      {updates.map((u) => (
        <article key={u.id} className="card flex flex-wrap items-start justify-between gap-3 p-5">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-muted">{u.estate?.name}{u.propertyType ? ` · ${u.propertyType.name}` : ""} · {fmtDate(u.publishedAt)} · {u.photos.length} photos</p>
            <h2 className="font-bold text-forest">{u.title}</h2>
            <p className="text-[15px]">{u.body}</p>
          </div>
          <ActionButton path={`/v1/admin/updates/${u.id}`} method="DELETE" label="Delete" className="btn-outline" confirm="Delete this update?" />
        </article>
      ))}
    </div>
  );
}
