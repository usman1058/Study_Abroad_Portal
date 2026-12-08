import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";

export const applicationDocumentIds = z.array(z.string().min(1).max(64)).max(30)
  .transform((ids) => [...new Set(ids)]).optional();

export class ApplicationDocumentSelectionError extends Error {}

export async function attachSelectedApplicationDocuments(
  transaction: Prisma.TransactionClient,
  ownerId: string,
  applicationId: string,
  ids: string[],
) {
  if (!ids.length) return;
  const attached = await transaction.document.updateMany({
    where: { id: { in: ids }, ownerId, applicationId: null },
    data: { applicationId },
  });
  if (attached.count !== ids.length) {
    throw new ApplicationDocumentSelectionError();
  }
}
