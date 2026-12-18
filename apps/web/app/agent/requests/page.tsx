import Link from "next/link";
import { api } from "@/lib/api";
import { RequestTable } from "@/components/RequestTable";
import type { RequestRow } from "@/lib/requests";

export default async function MyRequests() {
  const { requests } = await api<{ requests: RequestRow[] }>("/v1/requests/mine");
  const queried = requests.filter((r) => r.status === "QUERIED").length;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">My requests</h1>
        <Link href="/agent/requests/new" className="btn-primary no-underline">New request</Link>
      </div>
      <p className="max-w-3xl text-sm text-muted">Record new clients, sales, payments and status changes here. A manager approves each one before it takes effect; status changes also need the MD.</p>
      {queried > 0 && <p role="status" className="rounded-2xl bg-amber-bg p-4 font-semibold text-amber-ink">{queried} request{queried === 1 ? " needs" : "s need"} your answer. Open it to reply and send it again.</p>}
      <section className="card p-5"><RequestTable rows={requests} base="/agent/requests" showSender={false} /></section>
    </div>
  );
}
