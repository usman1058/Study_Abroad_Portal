import { NextRequest } from "next/server";
import { readPublicBlogImage, StorageError } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  try {
    const image = await readPublicBlogImage(ref);
    return new Response(Buffer.from(image.bytes), {
      headers: {
        "Content-Type": image.contentType,
        "Content-Length": String(image.bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "cross-origin",
      },
    });
  } catch (error) {
    const status = error instanceof StorageError ? error.status : 404;
    return Response.json({ error: "Blog image not found." }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
