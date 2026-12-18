import Link from "next/link";
import { api } from "@/lib/api";
import { agentMe } from "@/lib/agent";
import { RequestForm } from "@/components/RequestForm";
import type { RequestOptions } from "@/lib/requests";

export default async function NewRequest({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const [me, options] = await Promise.all([agentMe(), api<RequestOptions>("/v1/requests/options")]);
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <p className="text-sm"><Link href="/agent/requests" className="text-forest no-underline">← My requests</Link></p>
      <h1 className="text-[28px] font-extrabold text-forest">New request</h1>
      {me.seller.sellerProfile.status !== "ACTIVE" ? (
        <p className="card p-6 text-muted">You can send requests once Markjob approves your account.</p>
      ) : <section className="card p-6"><RequestForm options={options} type={type} /></section>}
    </div>
  );
}
