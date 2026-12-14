import { api } from "@/lib/api";
import type { DocumentItem } from "@/lib/types";
import { fmtDate } from "@/lib/format";

export default async function Documents() {
  const { documents } = await api<{ documents: DocumentItem[] }>("/v1/me/documents");
  const groups = new Map<string, DocumentItem[]>();
  for (const d of documents) {
    const k = d.holding?.unitLabel ?? "General";
    groups.set(k, [...(groups.get(k) ?? []), d]);
  }
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] font-extrabold text-forest">Documents</h1>
      {documents.length === 0 && <p className="card p-6 text-muted">Your offer letters, receipts and title documents will appear here.</p>}
      {[...groups].map(([label, docs]) => (
        <section key={label} className="card p-6">
          <h2 className="mb-3 text-lg font-bold text-forest">{label}</h2>
          <ul className="flex flex-col gap-2">
            {docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand-2 px-4 py-3 text-[15px]">
                <span>{d.title} <span className="text-[13px] text-muted">· {fmtDate(d.createdAt)}</span></span>
                {d.status === "AVAILABLE" ? <a href={`/api/proxy/v1/me/documents/${d.id}/download`} target="_blank" rel="noopener" className="font-semibold text-teal-dark">Open</a> : <span className="text-muted">Released on full payment</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
