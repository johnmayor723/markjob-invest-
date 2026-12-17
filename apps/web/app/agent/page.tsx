import Link from "next/link";
import { agentMe } from "@/lib/agent";
import { Status } from "@/components/Status";
import { CopyButton } from "@/components/CopyButton";
import { PerfTiles } from "@/components/SalesBits";

export default async function AgentHome() {
  const d = await agentMe();
  const p = d.seller.sellerProfile;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold text-forest">Welcome, {d.seller.firstName}</h1>
        <Status value={p.status} label={p.status === "ACTIVE" ? "Active" : p.status === "PENDING" ? "Awaiting approval" : "Suspended"} />
      </div>

      {p.status === "PENDING" && (
        <Link href="/agent/onboarding" className="rounded-2xl bg-amber-bg p-5 text-amber-ink no-underline">
          <p className="font-bold">{d.onboarding.steps.filter((s) => s.key !== "approval").every((s) => s.done) ? "Thanks. Markjob is reviewing your account." : "Finish onboarding to start earning"}</p>
          <p className="text-sm">{d.onboarding.steps.filter((s) => s.done).length} of {d.onboarding.steps.length} steps done. You can sell once your account is approved. →</p>
        </Link>
      )}

      <section className="card p-6">
        <h2 className="text-lg font-bold text-forest">Your client link</h2>
        <p className="mt-1 text-sm text-muted">Clients who sign up with this link, or enter your code <span className="font-mono font-semibold text-ink">{p.code}</span>, are linked to you. You earn {p.commissionRate}% of every payment they make{p.status !== "ACTIVE" ? " once you're approved" : ""}.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <code className="break-all rounded-xl bg-sand-2 px-4 py-3 text-sm">{d.shareLink}</code>
          <CopyButton text={d.shareLink} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-forest">This month</h2>
        <PerfTiles p={d.performance.thisMonth} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold text-forest">All time</h2>
        <PerfTiles p={d.performance.allTime} />
      </section>
    </div>
  );
}
