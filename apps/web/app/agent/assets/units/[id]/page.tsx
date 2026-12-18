import Link from "next/link";
import { notFound } from "next/navigation";
import { apiOrNull } from "@/lib/api";
import { UnitView, type UnitDetail } from "@/components/UnitView";

export default async function AgentUnit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await apiOrNull<UnitDetail>(`/v1/assets/units/${encodeURIComponent(id)}`);
  if (!d) notFound();
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm"><Link href="/agent/assets" className="text-forest no-underline">← Asset register</Link></p>
      <UnitView d={d} />
      <div className="flex flex-wrap gap-3">
        {d.unit.status === "AVAILABLE" && <Link href="/agent/requests/new?type=NEW_SALE" className="btn-primary no-underline">Record a sale</Link>}
        <Link href="/agent/requests/new?type=STATUS_CHANGE" className="btn-outline no-underline">Request a status change</Link>
      </div>
    </div>
  );
}
