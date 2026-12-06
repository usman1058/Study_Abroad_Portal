import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ok, requireUser, serverError } from "@/lib/api";
import { isAgencyOwner, studentScopeWhere } from "@/lib/permissions";
import { parsePaginationParams, buildPaginatedQuery, paginateResults } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const { cursor, limit } = parsePaginationParams(req, 50, 100);

    const baseQuery = {
      where: { userId: user.id },
      orderBy: { createdAt: "desc" as const },
    };

    const query = buildPaginatedQuery(baseQuery, { cursor, limit });
    const notifications = await prisma.notification.findMany(query);

    const { data, nextCursor, hasMore } = paginateResults(notifications, limit);

    if (!isAgencyOwner(user.role) && user.role !== "COUNSELOR") return ok({ data, nextCursor, hasMore });

    const references: Record<string, unknown>[] = data.map(({ data: payload }) =>
      payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {});
    const ids = (key: string) => references.flatMap((reference) => typeof reference[key] === "string" ? [reference[key]] : []);
    const student = studentScopeWhere(user);
    const [students, applications, documents] = await Promise.all([
      prisma.user.findMany({ where: { ...student, id: { in: ids("studentId") } }, select: { id: true } }),
      prisma.application.findMany({ where: { student, id: { in: ids("applicationId") } }, select: { id: true } }),
      prisma.document.findMany({ where: { owner: student, id: { in: ids("documentId") } }, select: { id: true } }),
    ]);
    const visible = {
      studentId: new Set(students.map(({ id }) => id)),
      applicationId: new Set(applications.map(({ id }) => id)),
      documentId: new Set(documents.map(({ id }) => id)),
    };
    return ok({ data: data.filter(({ type }, index) => type !== "partner_request" &&
      Object.entries(visible).every(([field, permitted]) => {
        const id = references[index][field];
        return typeof id !== "string" || permitted.has(id);
      })), nextCursor, hasMore });
  } catch (e) {
    return serverError(e);
  }
}

export async function PUT() {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
    return ok({ marked: true });
  } catch (e) {
    return serverError(e);
  }
}