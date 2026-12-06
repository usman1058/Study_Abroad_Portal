import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { workspaceContactScope } from "@/lib/permissions";
import { parsePaginationParams, buildPaginatedQuery, paginateResults } from "@/lib/pagination";
import { idField } from "@/lib/validation";
import { getPlatformChatAdmin, getStudentSupportContacts } from "@/lib/student-support-contacts";

const createSchema = z.object({
  recipientId: idField(),
  body: z.string().trim().min(1).max(5000),
});

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const { recipientId } = parsed.data;
    const recipient = await prisma.user.findUnique({ where: { id: recipientId }, select: { id: true, role: true } });
    if (!recipient) return fail("Recipient not found", 404);

    // Student -> staff message
    if (user.role === "STUDENT") {
      const contacts = await getStudentSupportContacts(user.id);
      if (!contacts.some((contact) => contact.id === recipientId)) {
        return fail("Choose a contact from your support team.", 403);
      }
    } else if (!await prisma.user.findFirst({ where: { AND: [{ id: recipientId }, workspaceContactScope(user)] }, select: { id: true } })) {
      return fail("This contact is outside your workspace.", 403);
    }
    if (user.role !== "SUPER_ADMIN" && user.role !== "STUDENT" && recipient.role === "SUPER_ADMIN" &&
        recipient.id !== (await getPlatformChatAdmin())?.id) {
      return fail("Open Talk with the admin to message CheckMyUni Support.", 403);
    }

    const message = await prisma.message.create({
      data: { senderId: user.id, recipientId, body: parsed.data.body },
      select: { id: true },
    });

    return ok({ id: message.id }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const { cursor, limit } = parsePaginationParams(req, 50, 100);

    const studentContactIds = user.role === "STUDENT"
      ? (await getStudentSupportContacts(user.id)).map((contact) => contact.id)
      : [];
    const where = user.role === "STUDENT"
      ? {
          OR: [
            { senderId: user.id, recipientId: { in: studentContactIds } },
            { recipientId: user.id, senderId: { in: studentContactIds } },
          ],
        }
      : { OR: [{ senderId: user.id, recipient: workspaceContactScope(user) }, { recipientId: user.id, sender: workspaceContactScope(user) }] };

    const baseQuery = {
      where,
      orderBy: { createdAt: "desc" as const },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, role: true } },
        recipient: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
    };

    const query = buildPaginatedQuery(baseQuery, { cursor, limit });
    const messages = await prisma.message.findMany(query);

    // Mark only the fetched messages addressed to this user as read.
    const fetchedIds = messages.map((m) => m.id);
    await prisma.message.updateMany({
      where: { id: { in: fetchedIds }, recipientId: user.id, readAt: null },
      data: { readAt: new Date() },
    });

    const { data, nextCursor, hasMore } = paginateResults(messages, limit);

    return ok({ data, nextCursor, hasMore });
  } catch (e) {
    return serverError(e);
  }
}
