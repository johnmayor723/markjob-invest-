export interface AssetUnit { id: string; number: number; status: string; label: string; pending: boolean }
export interface AssetType {
  id: string; code: string; name: string; blockSuffix: string; unitWord: string; unitsPerBlock: number; totalUnits: number; counts: Record<string, number>;
  propertyType: { id: string; name: string; price: number | null } | null;
  costPerSqm?: number; gfaPerBlock?: number; costPerBlock?: number; costPerUnit?: number;
  blocks: { id: string; name: string; code: string; label: string; units: AssetUnit[] }[];
}
export interface AssetRegister { estates: { id: string; name: string }[]; estate: { id: string; name: string } | null; types: AssetType[] }
export const UNIT_TONE: Record<string, string> = {
  AVAILABLE: "bg-mint text-teal-dark border-[#9fd9c6]",
  RESERVED: "bg-amber-bg text-amber-ink border-[#f0c98a]",
  SOLD: "bg-[#dfe7f5] text-[#1e3a6e] border-[#a9bde3]",
  ALLOCATED: "bg-[#e7e0f3] text-[#4a2c7a] border-[#c4b1e3]",
  HANDED_OVER: "bg-[#14213d] text-white border-[#14213d]",
  NOT_RELEASED: "bg-[#eceae4] text-muted border-line",
};
