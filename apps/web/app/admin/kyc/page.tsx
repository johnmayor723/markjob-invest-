import { requireStaff } from "@/lib/session";
import { api } from "@/lib/api";
import { ActionButton } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

interface Sub { id: string; idType: string; idNumber: string; bvnLast4: string | null; selfieFile: string | null; createdAt: string; user: { firstName: string; lastName: string; email: string; phone: string } }

export default async function Kyc() {
  await requireStaff("kyc.review");
  const { submissions } = await api<{ submissions: Sub[] }>("/v1/admin/kyc?status=PENDING");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">ID checks</h1>
      {submissions.length === 0 && <p className="card p-6 text-muted">No ID checks waiting.</p>}
      {submissions.map((s) => (
        <section key={s.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-lg font-bold text-forest">{s.user.firstName} {s.user.lastName}</p>
            <p className="text-sm text-muted">{s.user.email} · {s.user.phone}</p>
            <p className="mt-1 text-[15px]">{s.idType.replace(/_/g, " ")} · {s.idNumber}{s.bvnLast4 ? ` · BVN ••••${s.bvnLast4}` : ""} · sent {fmtDate(s.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`/api/proxy/v1/admin/kyc/${s.id}/id`} target="_blank" rel="noopener" className="btn-outline min-h-10 px-4 py-2 text-sm">View ID</a>
            {s.selfieFile && <a href={`/api/proxy/v1/admin/kyc/${s.id}/selfie`} target="_blank" rel="noopener" className="btn-outline min-h-10 px-4 py-2 text-sm">View selfie</a>}
            <ActionButton path={`/v1/admin/kyc/${s.id}/review`} body={{ decision: "REJECTED" }} label="Reject" className="btn-outline" askReason="What's wrong with this ID? The investor will see this." />
            <ActionButton path={`/v1/admin/kyc/${s.id}/review`} body={{ decision: "APPROVED" }} label="Approve" className="btn-primary" confirm="Approve this ID?" />
          </div>
        </section>
      ))}
    </div>
  );
}
