import type { Prisma } from "@/generated/prisma/client";

export const ACTIVE_APPLICATION_STAGES = ["SUBMITTED", "UNDER_REVIEW", "OFFER", "DEPOSIT_PAID", "VISA"] as const;
export const FOLLOW_UP_DAYS = 7;
export const CASE_QUEUES = [
  { key: "new", label: "New submissions", description: "Open the case and check the required documents before starting review." },
  { key: "documents", label: "Documents to replace", description: "Check the rejected files and contact the student about a replacement." },
  { key: "follow-up", label: "Follow up", description: "Active cases with no application update for at least seven days." },
  { key: "visa", label: "Visa stage", description: "Review each application’s visa status and confirm the next action." },
] as const;

export type QueueKey = (typeof CASE_QUEUES)[number]["key"];

export function followUpCutoff(now: Date) {
  return new Date(now.getTime() - FOLLOW_UP_DAYS * 86_400_000);
}

export function getCaseQueue(value: unknown) {
  return CASE_QUEUES.find(({ key }) => key === value);
}

export function recentEnrollmentCutoff(now: Date) {
  return new Date(now.getTime() - 30 * 86_400_000);
}

export function caseQueueFilter(queue: QueueKey, now: Date): Prisma.ApplicationWhereInput {
  switch (queue) {
    case "new": return { stage: "SUBMITTED" };
    case "documents": return { stage: { in: [...ACTIVE_APPLICATION_STAGES, "DRAFT"] }, documents: { some: { status: "REJECTED" } } };
    case "follow-up": return { stage: { in: [...ACTIVE_APPLICATION_STAGES] }, updatedAt: { lte: followUpCutoff(now) } };
    case "visa": return { stage: "VISA" };
  }
}
