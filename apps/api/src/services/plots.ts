import type { Prisma, PlotEventType, PlotStatus } from "@prisma/client";

type Tx = Prisma.TransactionClient;

export function logPlotEvent(
  tx: Tx,
  e: { plotId: string; type: PlotEventType; fromStatus?: PlotStatus | null; toStatus?: PlotStatus | null; holdingId?: string | null; actorId?: string | null; note?: string; data?: Prisma.InputJsonValue },
) {
  return tx.plotEvent.create({ data: { ...e, fromStatus: e.fromStatus ?? undefined, toStatus: e.toStatus ?? undefined } });
}
