import { prisma } from "@/lib/db";
import { followUpCutoff, recentEnrollmentCutoff, ACTIVE_APPLICATION_STAGES } from "@/lib/admissions-work";
import { Prisma } from "@/generated/prisma/client";

type Workload = {
  id: string;
  name: string;
  status: string;
  students: number;
  active: number;
  waiting: number;
  followUp: number;
  completed: number;
  lastUpdate: Date | null;
};

export async function consultantWorkload(now: Date, agencyOwnerId: string) {
  const cutoff = followUpCutoff(now);
  const monthAgo = recentEnrollmentCutoff(now);
  const active = Prisma.join(ACTIVE_APPLICATION_STAGES);
  return prisma.$queryRaw<Workload[]>`
    WITH workload AS (
      SELECT s."assignedCounselorId" AS consultant,
        COUNT(DISTINCT s.id)::int AS students,
        COUNT(a.id) FILTER (WHERE a.stage::text IN (${active}))::int AS active,
        COUNT(a.id) FILTER (WHERE a.stage = 'SUBMITTED')::int AS waiting,
        COUNT(a.id) FILTER (WHERE a.stage::text IN (${active}) AND a."updatedAt" <= ${cutoff})::int AS "followUp",
        COUNT(a.id) FILTER (WHERE a.stage = 'ENROLLED' AND a."decisionAt" >= ${monthAgo})::int AS completed,
        MAX(a."updatedAt") AS "lastUpdate"
      FROM "User" s LEFT JOIN "Application" a ON a."studentId" = s.id
      WHERE s.role = 'STUDENT' AND s."agencyOwnerId" = ${agencyOwnerId}
      GROUP BY s."assignedCounselorId"
    )
    SELECT c.id, concat_ws(' ', c."firstName", c."lastName") AS name, c.status,
      COALESCE(w.students, 0) AS students, COALESCE(w.active, 0) AS active,
      COALESCE(w.waiting, 0) AS waiting, COALESCE(w."followUp", 0) AS "followUp",
      COALESCE(w.completed, 0) AS completed, w."lastUpdate"
    FROM "User" c LEFT JOIN workload w ON w.consultant = c.id
    WHERE c.role = 'COUNSELOR' AND c."agencyOwnerId" = ${agencyOwnerId}
    ORDER BY "followUp" DESC, waiting DESC, active DESC, name ASC, c.id ASC
  `;
}
