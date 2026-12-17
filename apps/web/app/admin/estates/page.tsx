import { requireStaff } from "@/lib/session";
import Link from "next/link";
import { api } from "@/lib/api";
import { Status } from "@/components/Status";
import { getUser } from "@/lib/session";
import { ApiForm } from "@/components/AdminActions";

export default async function AdminEstates() {
  await requireStaff("estates.manage");
  const user = await getUser();
  const { estates } = await api<{ estates: { id: string; slug: string; name: string; location: string; status: string; published: boolean; _count: { plots: number; holdings: number } }[] }>("/v1/admin/estates");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Estates and plots</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {estates.map((e) => (
          <Link key={e.id} href={`/admin/estates/${e.id}`} className="card p-5 text-ink no-underline hover:border-teal">
            <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold text-forest">{e.name}</h2><Status value={e.status} /></div>
            <p className="text-sm text-muted">{e.location}</p>
            <p className="mt-2 text-sm">{e._count.plots} plots · {e._count.holdings} purchases{e.published ? "" : " · hidden from site"}</p>
          </Link>
        ))}
      </div>
      {user?.role === "ADMIN" && (
        <details className="card p-5">
          <summary className="cursor-pointer font-bold text-forest">Add an estate</summary>
          <ApiForm path="/v1/admin/estates" submit="Create estate" className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="field">Name<input name="name" required className="input" /></label>
            <label className="field">Web address (slug)<input name="slug" required pattern="[a-z0-9-]+" placeholder="new-estate" className="input" /></label>
            <label className="field">Location<input name="location" required className="input" /></label>
            <label className="field">Status<select name="status" className="input"><option value="PLANNED">Planned</option><option value="OFF_PLAN">Off-plan</option><option value="UNDER_CONSTRUCTION">Under construction</option><option value="COMPLETED">Completed</option></select></label>
            <label className="field md:col-span-2">Summary<input name="summary" required className="input" /></label>
            <label className="field md:col-span-2">Description<textarea name="description" rows={4} required className="input" /></label>
            <label className="field">Hero image path<input name="heroImage" placeholder="/img/…" className="input" /></label>
            <label className="field">Title document<input name="titleDocument" className="input" /></label>
            <input type="hidden" name="published" value="" />
          </ApiForm>
        </details>
      )}
    </div>
  );
}
