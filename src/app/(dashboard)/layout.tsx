import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { DashboardWorkspace } from "@/components/dashboard-workspace";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) {
    redirect("/");
  }
  // Keep all dashboard pages, including routes omitted from proxy matchers,
  // behind the same Super Admin MFA enrollment gate.
  if (user.role === "SUPER_ADMIN" && !user.mfaVerified) {
    redirect("/two-factor/setup");
  }

  return <DashboardWorkspace user={user}>{children}</DashboardWorkspace>;
}
