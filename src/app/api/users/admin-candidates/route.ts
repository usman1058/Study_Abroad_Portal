import { NextRequest } from "next/server";
import type { Prisma, Role } from "@/generated/prisma/client";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { prisma } from "@/lib/db";

const roles: Role[] = ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"];

export async function GET(request: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only Super Admins can manage administrative roles.", 403);

    const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100) ?? "";
    const roleParam = request.nextUrl.searchParams.get("role") ?? "";
    if (roleParam && !roles.includes(roleParam as Role)) return fail("Choose a valid account role.", 422);
    if (query.length < 2 && !roleParam) return ok({ users: [] }, { headers: { "Cache-Control": "no-store, max-age=0" } });

    const searchWhere: Prisma.UserWhereInput = query ? { OR: [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { companyName: { contains: query, mode: "insensitive" } },
    ] } : {};
    const users = await prisma.user.findMany({
      where: { AND: [searchWhere, ...(roleParam ? [{ role: roleParam as Role }] : [])] },
      orderBy: [{ role: "asc" }, { firstName: "asc" }, { lastName: "asc" }],
      take: 50,
      select: { id: true, role: true, firstName: true, lastName: true, email: true, companyName: true },
    });
    return ok({ users }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    return serverError(error);
  }
}
