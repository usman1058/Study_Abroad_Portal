import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { staffCan, type StaffPermission } from "@/lib/staff-permissions";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, data }, init);
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ success: false, error: message, ...extra }, { status });
}

export async function requireUser({ allowPasswordChange = false, staff }: { allowPasswordChange?: boolean; staff?: StaffPermission } = {}) {
  const user = await currentUser({ allowPlatformStaff: Boolean(staff) });
  if (!user) {
    return { error: fail("Unauthorized", 401) as Response, user: null as null };
  }
  if (user.role === "SUPER_ADMIN" && !user.mfaVerified && !(allowPasswordChange && user.mustChangePassword)) {
    return { error: fail("Complete Super Admin two-factor authentication before accessing this resource.", 403) as Response, user: null as null };
  }
  if (user.mustChangePassword && !allowPasswordChange) {
    return { error: fail("Change your temporary password before continuing.", 403) as Response, user: null as null };
  }
  if (user.role === "PLATFORM_STAFF" && (!staff || !staffCan(user.staffPermissions, staff))) {
    return { error: fail("Your staff account does not have this permission.", 403) as Response, user: null as null };
  }
  return { error: null, user };
}

export function serverError(e: unknown) {
  const summary = e instanceof Error ? e.name : typeof e;
  const code = e && typeof e === "object" && "code" in e && typeof e.code === "string" ? e.code : undefined;
  console.error("[api] unhandled error", { summary, ...(code ? { code } : {}) });
  return fail("Internal server error", 500);
}
