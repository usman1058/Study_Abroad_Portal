import { z } from "zod";
import { fail, ok, serverError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { TICKET_CATEGORIES, ticketViewer } from "@/lib/support-tickets";
import { getPlatformChatAdmin } from "@/lib/student-support-contacts";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendSupportTicketActivityEmail, sendSupportTicketUpdateEmail } from "@/lib/mail";

const id = z.string().min(1).max(64);
const body = z.string().trim().min(1).max(5000);
const update = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), subject: z.string().trim().min(3).max(140), category: z.enum(TICKET_CATEGORIES), body }),
  z.object({ action: z.literal("reply"), id, body }),
  z.object({ action: z.literal("resolve"), id }),
  z.object({ action: z.literal("reopen"), id }),
]);

async function ticketEmailResult(delivery: Promise<"sent" | "logged">) {
  try {
    return { emailSent: await delivery === "sent" };
  } catch {
    console.error("[support] ticket email could not be delivered");
    return { emailSent: false };
  }
}

export async function POST(request: Request) {
  try {
    const user = await ticketViewer();
    if (!user) return fail("Sign in to access support tickets.", 401);
    const result = update.safeParse(await request.json().catch(() => null));
    if (!result.success) return fail(result.error.issues[0]?.message ?? "Check the ticket details.", 422);
    const data = result.data;

    if (data.action === "create") {
      if (!await checkRateLimit({ keyPrefix: "support-create", maxRequests: 10, windowMs: 60 * 60 * 1000 }, user.id)) {
        return fail("Too many tickets. Reply in an existing ticket or try again later.", 429);
      }
      const assignedAdmin = await getPlatformChatAdmin();
      const ticket = await prisma.$transaction(async (tx) => {
        const created = await tx.supportTicket.create({
          data: { subject: data.subject, category: data.category, requesterId: user.id, replies: { create: { body: data.body, authorId: user.id } } },
          select: { id: true },
        });
        if (assignedAdmin && assignedAdmin.id !== user.id) await tx.notification.create({ data: {
          userId: assignedAdmin.id, type: "support", title: "New support ticket",
          body: "A requester has opened a ticket.", data: { ticketId: created.id },
        } });
        return created;
      });
      const email = assignedAdmin && assignedAdmin.id !== user.id
        ? await ticketEmailResult(sendSupportTicketActivityEmail(assignedAdmin.email, ticket.id, "created"))
        : {};
      return ok({ ...ticket, ...email }, { status: 201 });
    }

    const scope = { id: data.id, ...(user.isSupport ? {} : { requesterId: user.id }) };
    const ticket = await prisma.supportTicket.findFirst({
      where: scope,
      select: { requesterId: true, status: true, requester: { select: { email: true, firstName: true, role: true } } },
    });
    if (!ticket) return fail("Ticket not found.", 404);
    const fromSupport = user.isSupport && ticket.requesterId !== user.id;
    if (data.action === "resolve" && !fromSupport) return fail("Only support can resolve this ticket.", 403);
    if (data.action === "resolve" && ticket.status === "resolved") return fail("This ticket is already resolved.", 409);
    if (data.action === "reply" && ticket.status === "resolved") return fail("Reopen the ticket before replying.", 409);
    if (data.action === "reopen" && ticket.status !== "resolved") return fail("This ticket is already open.", 409);
    const assignedAdmin = data.action === "reply" && !fromSupport ? await getPlatformChatAdmin() : null;
    const status = data.action === "resolve" ? "resolved" : data.action === "reply" && fromSupport ? "waiting" : "open";

    const saved = await prisma.$transaction(async (tx) => {
      const changed = await tx.supportTicket.updateMany({ where: { ...scope, status: ticket.status }, data: { status } });
      if (!changed.count) return false;
      if (data.action === "reply") {
        await tx.supportReply.create({ data: { ticketId: data.id, authorId: user.id, fromSupport, body: data.body } });
      }
      if (fromSupport && data.action !== "reopen") {
        await tx.notification.create({ data: {
          userId: ticket.requesterId, type: "support",
          title: data.action === "reply" ? "Support replied to your ticket" : "Your support ticket was resolved",
          body: "Open the ticket to see its latest activity.", data: { ticketId: data.id },
        } });
      }
      return true;
    });
    if (!saved) return fail("The ticket changed. Refresh it and try again.", 409);
    if (fromSupport && (data.action === "reply" || data.action === "resolve")) {
      const email = await ticketEmailResult(sendSupportTicketUpdateEmail(ticket.requester.email, {
        firstName: ticket.requester.firstName,
        ticketId: data.id,
        event: data.action === "reply" ? "reply" : "resolved",
        student: ticket.requester.role === "STUDENT",
      }));
      return ok({ id: data.id, ...email });
    }
    if (assignedAdmin && assignedAdmin.id !== user.id) {
      const email = await ticketEmailResult(sendSupportTicketActivityEmail(assignedAdmin.email, data.id, "reply"));
      return ok({ id: data.id, ...email });
    }
    return ok({ id: data.id });
  } catch (error) {
    return serverError(error);
  }
}
