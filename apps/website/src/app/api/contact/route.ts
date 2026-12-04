import { NextRequest } from "next/server";
import { apiBase } from "@/lib/portal";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const response = await fetch(`${apiBase()}/api/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const body = await response.json().catch(() => ({ error: "The enquiry could not be submitted." }));
    return Response.json(body, { status: response.status });
  } catch {
    return Response.json({ success: false, error: "We couldn't reach the enquiry service. Please try again shortly." }, { status: 503 });
  }
}
