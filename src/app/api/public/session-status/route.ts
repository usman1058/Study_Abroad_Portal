import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { programSelection, publicWebsiteOrigins } from "@/lib/student-entry";

function corsHeaders(request: NextRequest) {
  const headers = new Headers({ "Cache-Control": "private, no-store, max-age=0", Vary: "Origin" });
  const origin = request.headers.get("origin");
  if (origin && publicWebsiteOrigins().has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
  }
  return headers;
}

export async function GET(request: NextRequest) {
  try {
    const user = await currentUser();
    const programId = programSelection(request.nextUrl.searchParams.get("programId"));
    const onShortlist = user?.role === "STUDENT" && programId
      ? Boolean(await prisma.shortlistItem.findFirst({ where: { programId, shortlist: { studentId: user.id } }, select: { id: true } }))
      : false;
    const response = NextResponse.json({
      state: !user ? "guest" : user.role === "STUDENT" ? "student" : "other",
      onShortlist,
    });
    corsHeaders(request).forEach((value, key) => response.headers.set(key, value));
    return response;
  } catch {
    const response = NextResponse.json({ state: "guest", onShortlist: false }, { status: 200 });
    corsHeaders(request).forEach((value, key) => response.headers.set(key, value));
    return response;
  }
}
