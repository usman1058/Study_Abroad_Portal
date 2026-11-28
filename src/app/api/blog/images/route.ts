import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { buildMediaKey, putObject, StorageError } from "@/lib/storage";
import { getMaxUploadSizeBytes } from "@/lib/upload-limit-server";
import { formatUploadSizeMB } from "@/lib/upload-limits";
import { portalBaseUrl } from "@/lib/portal-url";
import { detectMimeFromBase64 } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can upload blog images.", 403);

    const maxBytes = await getMaxUploadSizeBytes();
    if (Number(req.headers.get("content-length") ?? 0) > Math.ceil(maxBytes * 4 / 3) + 16_384) {
      return fail(`Image is too large (maximum ${formatUploadSizeMB(maxBytes / (1024 * 1024))}).`, 413);
    }
    const body = await req.json() as { dataUrl?: unknown };
    if (typeof body.dataUrl !== "string" || !body.dataUrl.startsWith("data:image/")) return fail("Choose a JPG, PNG, or WebP image.", 422);
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.dataUrl);
    if (!match) return fail("Choose a valid JPG, PNG, or WebP image.", 415);
    const bytes = Buffer.from(match[2], "base64");
    if (!bytes.length || bytes.byteLength > maxBytes) return fail(`Image is too large (maximum ${formatUploadSizeMB(maxBytes / (1024 * 1024))}).`, 413);
    const mime = detectMimeFromBase64(body.dataUrl);
    if (mime !== match[1]) return fail("The selected image does not match its file type.", 415);

    const ref = await putObject(buildMediaKey("blog-media", user.id, mime), bytes, mime);
    const imageUrl = new URL("/api/public/blog-image", portalBaseUrl());
    imageUrl.searchParams.set("ref", ref);
    return ok({ imageUrl: imageUrl.toString() }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof StorageError) return fail(error.message, error.status);
    return serverError(error);
  }
}
