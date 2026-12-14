import { api } from "@/lib/api";
import type { Update } from "@/lib/types";
import { fmtDate } from "@/lib/format";

export default async function Updates() {
  const { updates } = await api<{ updates: Update[] }>("/v1/me/updates");
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-[32px] font-extrabold text-forest">Construction updates</h1>
      {updates.length === 0 && <p className="card p-6 text-muted">News and photos from the estates you own will appear here.</p>}
      {updates.map((u) => (
        <article key={u.id} className="card p-6">
          <p className="text-[13px] text-muted">{u.estate?.name}{u.propertyType ? ` · ${u.propertyType.name}` : ""} · {fmtDate(u.publishedAt, "long")}</p>
          <h2 className="mt-1 text-xl font-bold text-forest">{u.title}</h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[#2c3c34]">{u.body}</p>
          {u.photos.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{u.photos.map((p) => <img key={p} src={`/api/proxy/v1/me/files/updates/${p}`} alt="Site photo" className="aspect-[4/3] w-full rounded-xl object-cover" />)}</div>}
        </article>
      ))}
    </div>
  );
}
