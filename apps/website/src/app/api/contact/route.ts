import { NextRequest } from "next/server";
import { enquiryFieldErrors, enquirySchema } from "@/lib/contact";
import { apiBase } from "@/lib/portal";

export async function POST(request: NextRequest) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const payload = await request.json().catch(() => null);
  if (payload === null) return Response.json({ success: false, error: "We couldn’t read the enquiry. Please check the form and try again." }, { status: 400, headers });

  const parsed = enquirySchema.safeParse(payload);
  if (!parsed.success) return Response.json({ success: false, error: "Check the highlighted fields.", fields: enquiryFieldErrors(parsed.error) }, { status: 422, headers });

  try {
    const response = await fetch(`${apiBase()}/api/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const body = await response.json().catch(() => null);
    const retryAfter = response.headers.get("Retry-After");
    if (retryAfter) headers.set("Retry-After", retryAfter);
    if (response.ok && body?.success === true) return Response.json({ success: true }, { status: 201, headers });
    if (response.status === 429) return Response.json({ success: false, error: "Too many enquiries were sent recently. Please wait a few minutes and try again." }, { status: 429, headers });
    if (response.status === 422) return Response.json({ success: false, error: "The enquiry service couldn’t accept those details. Check your email and phone number, then try again." }, { status: 422, headers });
    return Response.json({ success: false, error: "We couldn’t confirm your enquiry was sent. Your details are still here if you’d like to try again." }, { status: 502, headers });
  } catch {
    return Response.json({ success: false, error: "We couldn’t reach the enquiry service. Your details are still here if you’d like to try again." }, { status: 503, headers });
  }
}
