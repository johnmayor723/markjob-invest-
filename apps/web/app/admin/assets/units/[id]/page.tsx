import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { UnitView, type UnitDetail } from "@/components/UnitView";

export default async function UnitPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("assets.view");
  const { id } = await params;
  const d = await apiOrNull<UnitDetail>(`/v1/assets/units/${encodeURIComponent(id)}`);
  if (!d) notFound();
  const md = can(me.role, "assets.status");
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/admin/assets" className="text-forest no-underline">← Asset register</Link></p>
      <UnitView d={d} admin canEditStatus={md} canRename={md} />
      {!md && can(me.role, "sales.own") && <p className="text-sm"><Link href="/agent/requests/new?type=STATUS_CHANGE" className="font-semibold text-forest">Request a status change →</Link></p>}
    </div>
  );
}
