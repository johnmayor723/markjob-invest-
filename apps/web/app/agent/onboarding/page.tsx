import Link from "next/link";
import { agentMe } from "@/lib/agent";
import { fmtDate } from "@/lib/format";
import { OnboardingList } from "@/components/SalesBits";
import { KycForm } from "@/app/portal/profile/forms";
import { OnboardingForm } from "./form";

export default async function AgentOnboarding({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const d = await agentMe();
  const p = d.seller.sellerProfile;
  const idStep = d.onboarding.steps.find((s) => s.key === "id")!;
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Onboarding</h1>
      {welcome && <p role="status" className="rounded-2xl bg-mint p-4 text-teal-dark">Thanks for applying to sell with Markjob. Complete the steps below and we&apos;ll review your account.</p>}
      <section className="card p-6"><OnboardingList o={d.onboarding} /></section>

      <section className="card p-6">
        <h2 className="text-lg font-bold text-forest">1. Identity check</h2>
        {idStep.done ? <p className="mt-2 text-sm text-muted">{idStep.approved ? "Your ID is approved." : "Your ID has been sent. Our team will check it shortly."}</p> : (
          <div className="mt-3"><p className="mb-3 text-sm text-muted">We confirm the identity of everyone who sells for Markjob.</p><KycForm /></div>
        )}
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-bold text-forest">2. Payout details and agreement</h2>
        <p className="mb-4 mt-1 text-sm text-muted">Commission is paid by bank transfer to an account in your own name.</p>
        <OnboardingForm defaults={{ bankName: p.bankName ?? "", accountName: p.accountName ?? `${d.seller.firstName} ${d.seller.lastName}`, accountNumber: p.accountNumber ?? "", region: p.region ?? "" }} accepted={p.agreementAcceptedAt ? fmtDate(p.agreementAcceptedAt) : null} rate={p.commissionRate} />
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-bold text-forest">3. Approval</h2>
        <p className="mt-2 text-sm text-muted">{p.status === "ACTIVE" ? `Approved${p.approvedAt ? ` on ${fmtDate(p.approvedAt)}` : ""}. You're ready to sell.` : "Once the steps above are done, Markjob reviews your account, usually within two working days. We may call you first."}</p>
        {p.status === "ACTIVE" && <Link href="/agent" className="btn-primary mt-3 no-underline">Go to your sales portal</Link>}
      </section>
    </div>
  );
}
