import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { DashboardWorkspace } from "@/components/dashboard-workspace";

export default async function SupportLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser({ allowPlatformStaff: true });
  if (!user) redirect("/partner/login?next=%2Fsupport");
  if (user.role === "SUPER_ADMIN" && !user.mfaVerified) redirect("/two-factor/setup");

  return <DashboardWorkspace user={user}>{children}</DashboardWorkspace>;
}
