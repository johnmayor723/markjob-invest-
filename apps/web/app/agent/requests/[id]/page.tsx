import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/lib/api";
import { RequestView } from "@/components/RequestView";
import { RequestActions, type Btn } from "@/components/RequestActions";
import { RequestForm } from "@/components/RequestForm";
import type { RequestDetail, RequestOptions } from "@/lib/requests";

export default async function MyRequest({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> }) {
  const { id } = await params;
  const { sent } = await searchParams;
  const d = await apiOrNull<{ request: RequestDetail }>(`/v1/requests/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const r = d.request;
  const options = r.status === "QUERIED" ? await api<RequestOptions>("/v1/requests/options") : null;
  const buttons: Btn[] = [{ key: "c", path: `/v1/requests/${r.id}/comment`, comment: true, label: "Add comment", tone: "outline", needsNote: true }];
  if (r.status === "PENDING" || r.status === "QUERIED") buttons.push({ key: "w", path: `/v1/requests/${r.id}/withdraw`, label: "Withdraw request", tone: "danger", confirm: "Withdraw this request?" });
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <p className="text-sm"><Link href="/agent/requests" className="text-forest no-underline">← My requests</Link></p>
      {sent && <p role="status" className="rounded-2xl bg-mint p-4 text-teal-dark">Sent. A manager will review it, and you&apos;ll get a notification when they do.</p>}
      <RequestView r={r} />
      {options && (
        <section className="card p-6">
          <h2 className="mb-1 text-lg font-bold text-forest">Answer the query and send again</h2>
          <p className="mb-4 text-sm text-muted">Correct the details below and say what changed in the note.</p>
          <RequestForm options={options} type={r.type} initial={r.data} resubmitId={r.id} lockType />
        </section>
      )}
      <RequestActions title="Comment or withdraw" buttons={buttons} />
    </div>
  );
}
