import { api } from "@/lib/api";
import { AssetRegisterView } from "@/components/AssetRegisterView";
import type { AssetRegister } from "@/lib/assets";

export default async function AgentAssets({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const d = await api<AssetRegister>("/v1/assets");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-extrabold text-forest">Asset register{d.estate ? `: ${d.estate.name}` : ""}</h1>
      <p className="max-w-3xl text-sm text-muted">Every block and unit, coloured by status. Green units are available to sell.</p>
      {d.estate ? <AssetRegisterView d={d} base="/agent/assets" type={type} /> : <p className="text-muted">No asset register yet.</p>}
    </div>
  );
}
