import type { Prisma, UnitStatus } from "@prisma/client";

type Tx = Prisma.TransactionClient;

/** "Harmony Block – Flat 3", or "Mercy Villa" for a single-unit block. */
export function unitName(u: { number: number; block: { name: string; assetType: { blockSuffix: string; unitWord: string; unitsPerBlock: number } } }) {
  const b = `${u.block.name} ${u.block.assetType.blockSuffix}`;
  return u.block.assetType.unitsPerBlock === 1 ? b : `${b} – ${u.block.assetType.unitWord} ${u.number}`;
}

export const unitInclude = { block: { include: { assetType: true } } } as const;

export function logUnitEvent(tx: Tx, e: { unitId: string; type: string; fromStatus?: UnitStatus | null; toStatus?: UnitStatus | null; holdingId?: string | null; actorId?: string | null; note?: string }) {
  return tx.unitEvent.create({ data: { ...e, fromStatus: e.fromStatus ?? undefined, toStatus: e.toStatus ?? undefined } });
}
