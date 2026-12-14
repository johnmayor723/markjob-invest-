import type { Prisma } from "@prisma/client";
import { prisma } from "../db";

export function audit(actorId: string | undefined, action: string, entity: string, entityId?: string, data?: Prisma.InputJsonValue) {
  return prisma.auditLog.create({ data: { actorId, action, entity, entityId, data } }).catch((e) => console.error("audit", e));
}
