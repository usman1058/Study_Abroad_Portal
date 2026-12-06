import { currentUser } from "@/lib/session";

export const TICKET_CATEGORIES = ["Technical issue", "Account", "Applications", "Billing", "Other"] as const;
export const TICKET_STATUSES = [
  { value: "open", label: "Open" },
  { value: "waiting", label: "Waiting for your reply" },
  { value: "resolved", label: "Resolved" },
] as const;

export async function ticketViewer() {
  const user = await currentUser({ allowPlatformStaff: true });
  if (!user || user.mustChangePassword || (user.role === "SUPER_ADMIN" && !user.mfaVerified)) return null;
  return { ...user, isSupport: user.role === "SUPER_ADMIN" };
}
