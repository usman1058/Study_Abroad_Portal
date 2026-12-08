import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { fail, ok, serverError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { TICKET_CATEGORIES, ticketViewer } from "@/lib/support-tickets";
import { getPlatformChatAdmin } from "@/lib/student-support-contacts";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendSupportTicketActivityEmail, sendSupportTicketUpdateEmail } from "@/lib/mail";
import { SUPPORT_UPLOAD_BYTES, supportFileContentType, supportFileSelectionError } from "@/lib/support-attachments";
import { readBoundedBody } from "@/lib/bounded-body";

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
    const multipart = request.headers.get("content-type")?.startsWith("multipart/form-data");
    const content = await readBoundedBody(request, multipart ? SUPPORT_UPLOAD_BYTES + 64 * 1024 : 32 * 1024);
    if (!content) {
      return fail(multipart ? "Attachments must total 4 MB or less." : "Ticket details are too large.", 413);
    }
    const form = multipart ? await content.formData().catch(() => null) : null;
    if (multipart && !form) return fail("The attachment upload could not be read.", 422);
    const result = update.safeParse(form ? Object.fromEntries(form) : await content.json().catch(() => null));
    if (!result.success) return fail(result.error.issues[0]?.message ?? "Check the ticket details.", 422);
    const data = result.data;
    if (data.action === "reply" && !await checkRateLimit({ keyPrefix: "support-reply", maxRequests: 60, windowMs: 15 * 60 * 1000 }, user.id)) {
      return fail("Too many replies. Wait a few minutes before replying again.", 429);
    }
    const files = (form?.getAll("attachments") ?? []).filter((value) => typeof value === "string" || value.name !== "");
    if (!files.every((file): file is File => typeof file !== "string") || (files.length && data.action !== "create" && data.action !== "reply")) {
      return fail("Files can only be attached to a new ticket or reply.", 422);
    }
    const uploadError = supportFileSelectionError(files);
    if (uploadError) return fail(uploadError, 422);
    const attachments: Prisma.SupportAttachmentCreateWithoutReplyInput[] = [];
    for (const file of files) {
      const content = new Uint8Array(await file.arrayBuffer());
      const contentType = supportFileContentType(file.name, content);
      if (!contentType) return fail("An attachment does not match its file type.", 415);
      const name = file.name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").slice(0, 180);
      attachments.push({ name, contentType, size: content.byteLength, content });
    }

    if (data.action === "create") {
      if (!await checkRateLimit({ keyPrefix: "support-create", maxRequests: 10, windowMs: 60 * 60 * 1000 }, user.id)) {
        return fail("Too many tickets. Reply in an existing ticket or try again later.", 429);
      }
      const assignedAdmin = await getPlatformChatAdmin();
      const ticket = await prisma.$transaction(async (tx) => {
        const created = await tx.supportTicket.create({
          data: { subject: data.subject, category: data.category, requesterId: user.id,
            replies: { create: { body: data.body, authorId: user.id, attachments: { create: attachments } } } },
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
        await tx.supportReply.create({ data: { ticketId: data.id, authorId: user.id, fromSupport, body: data.body, attachments: { create: attachments } } });
      }
      if (fromSupport && data.action !== "reopen") {
        await tx.notification.create({ data: {
          userId: ticket.requesterId, type: "support",
          title: data.action === "reply" ? "Support replied to your ticket" : "Your support ticket was resolved",
          body: "Open the ticket to see its latest activity.", data: { ticketId: data.id },
        } });
      }
      if (assignedAdmin && assignedAdmin.id !== user.id) await tx.notification.create({ data: {
        userId: assignedAdmin.id, type: "support", title: "New support ticket reply",
        body: "A requester replied to their ticket.", data: { ticketId: data.id },
      } });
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
