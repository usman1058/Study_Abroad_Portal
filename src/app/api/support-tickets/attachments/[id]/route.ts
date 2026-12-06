import { fail, serverError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { canPreviewSupportFile } from "@/lib/support-attachments";
import { ticketViewer } from "@/lib/support-tickets";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await ticketViewer();
    if (!user) return fail("Sign in to download this attachment.", 401);
    const { id } = await params;
    if (id.length > 64) return fail("Attachment not found.", 404);
    const file = await prisma.supportAttachment.findFirst({
      where: { id, ...(user.isSupport ? {} : { reply: { ticket: { requesterId: user.id } } }) },
      select: { name: true, contentType: true, size: true, content: true },
    });
    if (!file) return fail("Attachment not found.", 404);

    const inline = new URL(request.url).searchParams.get("preview") === "1" && canPreviewSupportFile(file.contentType);
    const encodedName = encodeURIComponent(Buffer.from(file.name).toString("utf8")).replace(/[!'()*]/g, (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase());
    return new Response(file.content, { headers: {
      "Content-Type": inline ? file.contentType : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodedName}`,
      "Content-Length": String(file.size),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    } });
  } catch (error) {
    return serverError(error);
  }
}
