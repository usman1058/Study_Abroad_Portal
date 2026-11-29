import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { canAccessStudent } from "@/lib/permissions";
import { detectMimeFromBase64, isAllowedMimeType } from "@/lib/utils";
import {
  buildMediaKey,
  deleteObject,
  parseDataUrl,
  putObject,
  readStoredFile,
  StorageError,
} from "@/lib/storage";
import { getMaxUploadSizeBytes } from "@/lib/upload-limit-server";
import { formatUploadSizeMB } from "@/lib/upload-limits";
import { sendShortCourseReceiptReceivedEmail } from "@/lib/mail";
import { notifyShortCourseStaff } from "@/lib/short-course-notifications";

const uploadSchema = z.object({
  fileName: z.string().min(1).max(255),
  base64: z.string().min(1),
});

const MIME_EXTENSIONS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

/**
 * Inline receipt viewer.
 *
 * Receipts are stored in object storage, so without this endpoint
 * staff could see "receipt under review" but never open the file. Students may
 * read their own receipt; staff are scoped by canAccessStudent.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;

    const requested = req.nextUrl.searchParams.get("studentId");
    const studentId = user.role === "STUDENT" ? user.id : requested;
    if (!studentId) return new Response("studentId is required", { status: 400 });

    const enrollment = await prisma.shortCourseEnrollment.findUnique({
      where: { studentId_shortCourseId: { studentId, shortCourseId: id } },
      include: { student: true },
    });
    if (!enrollment?.receiptUrl) return new Response("Receipt not found", { status: 404 });
    if (user.role !== "STUDENT" && !(await canAccessStudent(user, enrollment.student))) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const file = await readStoredFile(enrollment.receiptUrl);
      if (!isAllowedMimeType(file.contentType)) {
        return new Response("Receipt type is not allowed", { status: 415 });
      }
      return new Response(new Uint8Array(file.bytes), {
        headers: {
          "Content-Type": file.contentType,
          "Content-Disposition": `inline; filename="receipt-${id}.${MIME_EXTENSIONS[file.contentType] ?? "bin"}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      if (error instanceof StorageError) return new Response(error.message, { status: error.status });
      throw error;
    }
  } catch (e) {
    console.error("[api] receipt read failed", { name: e instanceof Error ? e.name : "unknown" });
    return new Response("Failed to read receipt", { status: 500 });
  }
}


function dataUrlByteLength(value: string): number {
  const payload = value.split(",", 2)[1];
  if (!payload) return 0;
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;

    const enrollment = await prisma.shortCourseEnrollment.findUnique({
      where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
    });

    if (!enrollment) return fail("Not enrolled in this course", 403);
    if (enrollment.status !== "pending_payment" && enrollment.status !== "rejected") {
      return fail("Cannot upload receipt for this enrollment status", 400);
    }

    const body = await req.json();
    const parsed = uploadSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const { fileName, base64 } = parsed.data;
    const maxBytes = await getMaxUploadSizeBytes();

    if (dataUrlByteLength(base64) > maxBytes) return fail(`File is too large (maximum ${formatUploadSizeMB(maxBytes / (1024 * 1024))})`, 413);

    const mime = detectMimeFromBase64(base64);
    if (!mime || !isAllowedMimeType(mime)) {
      return fail("File type not allowed. Allowed: PDF, JPEG, PNG, DOC, DOCX", 415);
    }

    const previousReceipt = enrollment.receiptUrl;

    const bytes = parseDataUrl(base64);
    if (!bytes) return fail("Invalid file data", 422);

    let receiptUrl: string;
    try {
      receiptUrl = await putObject(buildMediaKey("receipts", user.id, mime), bytes.bytes, mime);
    } catch (error) {
      if (error instanceof StorageError) return fail(error.message, error.status);
      throw error;
    }

    let updated: { id: string };
    try {
      const result = await prisma.shortCourseEnrollment.updateMany({
        where: {
          studentId: user.id,
          shortCourseId: id,
          status: { in: ["pending_payment", "rejected"] },
        },
        data: {
          receiptUrl,
          status: "pending_approval",
          approvedAt: null,
          approvedById: null,
        },
      });
      if (!result.count) {
        await deleteObject(receiptUrl);
        return fail("The enrollment status changed. Refresh the page before uploading another receipt.", 409);
      }
      updated = await prisma.shortCourseEnrollment.findUniqueOrThrow({
        where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
        select: { id: true },
      });
    } catch (error) {
      // Do not leave an orphaned object when the row could not be updated.
      await deleteObject(receiptUrl);
      throw error;
    }
    await deleteObject(previousReceipt);

    await logAudit({
      actorId: user.id,
      action: "upload_receipt",
      entityType: "ShortCourseEnrollment",
      entityId: updated.id,
      after: { fileName, bytes: dataUrlByteLength(base64), mime },
    });

    const course = await prisma.shortCourse.findUnique({ where: { id }, select: { title: true } });
    if (course) {
      await Promise.allSettled([
        sendShortCourseReceiptReceivedEmail(user.email, { studentName: user.name, courseTitle: course.title, courseId: id, enrollmentId: updated.id }),
        notifyShortCourseStaff({ studentId: user.id, studentName: user.name, studentEmail: user.email, courseTitle: course.title, courseId: id, enrollmentId: updated.id, receiptUploaded: true }),
      ]);
    }

    return ok({ id: updated.id }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}
