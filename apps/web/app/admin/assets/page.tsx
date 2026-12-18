import { api } from "@/lib/api";
import { requireStaff } from "@/lib/session";
import { AssetRegisterView } from "@/components/AssetRegisterView";
import type { AssetRegister } from "@/lib/assets";

export default async function Assets({ searchParams }: { searchParams: Promise<{ type?: string; estateId?: string }> }) {
  await requireStaff("assets.view");
  const sp = await searchParams;
  const d = await api<AssetRegister>(`/v1/assets${sp.estateId ? `?estateId=${sp.estateId}` : ""}`);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Asset register{d.estate ? `: ${d.estate.name}` : ""}</h1>
      <p className="max-w-3xl text-sm text-muted">Every building and unit from the project budget. Blocks are named after virtues. Select a unit for its owner and history. Only the MD can change a unit&apos;s status; others send a status-change request.</p>
      {d.estate ? <AssetRegisterView d={d} base="/admin/assets" type={sp.type} /> : <p className="text-muted">No asset register yet.</p>}
    </div>
  );
}
