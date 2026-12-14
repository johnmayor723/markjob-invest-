import { api } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { Status } from "@/components/Status";
import { fmtDate } from "@/lib/format";
import { KycForm, ProfileForm } from "./forms";

export default async function Profile({ searchParams }: { searchParams: Promise<{ welcome?: string; next?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const { submission } = await api<{ submission: { idType: string; status: string; reviewNote: string | null; createdAt: string } | null }>("/v1/me/kyc");
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-[32px] font-extrabold text-forest">Profile and ID check</h1>
      {sp.welcome && <p role="status" className="rounded-2xl bg-mint p-5 text-[15px]">Welcome, {user.firstName}. Verify your ID below so you can reserve a property.</p>}
      <section id="kyc" className="card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-forest">Identity check</h2>
          <Status value={user.kycStatus} label={{ NONE: "Not started", PENDING: "Being checked", APPROVED: "Verified", REJECTED: "Needs attention" }[user.kycStatus]} />
        </div>
        {user.kycStatus === "APPROVED" ? <p className="text-[15px] text-muted">Your identity is verified.</p>
          : user.kycStatus === "PENDING" ? <p className="text-[15px] text-muted">You sent your {submission?.idType.replace(/_/g, " ").toLowerCase()} on {fmtDate(submission?.createdAt)}. We&apos;ll update you once it&apos;s checked.</p>
          : <>
            {submission?.reviewNote && <p className="mb-4 rounded-xl bg-[#fbe6e1] p-3 text-sm text-danger">Last upload: {submission.reviewNote}</p>}
            <KycForm next={sp.next} />
          </>}
      </section>
      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold text-forest">Your details</h2>
        <ProfileForm user={user} />
      </section>
    </div>
  );
}
