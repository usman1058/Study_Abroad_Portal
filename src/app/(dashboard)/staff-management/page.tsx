import { notFound } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { UserForm } from "@/components/user-form";
import { PlatformStaffForm } from "@/components/platform-staff-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "Platform staff" };

export default async function StaffManagementPage() {
  const user = await currentUser();
  if (user?.role !== "SUPER_ADMIN" || !user.mfaVerified) notFound();
  const accounts = await prisma.user.findMany({
    where: { role: "PLATFORM_STAFF" },
    select: { id: true, firstName: true, lastName: true, email: true, status: true, staffPermissions: true },
    orderBy: [{ status: "asc" }, { firstName: "asc" }, { id: "asc" }],
  });

  return <div className="space-y-5">
    <header data-admin-page-heading>
      <h1>Platform staff</h1>
      <p className="mt-2 max-w-prose text-sm text-ink-muted">Create accounts for staff who work for CheckMyUni. Choose what each person can do with platform student records, applications, and documents.</p>
      <Link href="/users?role=AGENCY" className="portal-secondary mt-3">Manage agency owners and other users</Link>
    </header>
    <Card><CardHeader><h2 className="font-semibold">Add platform staff</h2></CardHeader><CardContent><PlatformStaffForm /></CardContent></Card>
    <section aria-labelledby="staff-accounts" className="space-y-3">
      <h2 id="staff-accounts" className="text-lg font-semibold">Staff accounts</h2>
      {accounts.length ? accounts.map((account) => <details key={account.id} className="rounded-xl border border-line bg-white dark:bg-navy-900">
        <summary className="cursor-pointer p-4 break-words"><strong>{account.firstName} {account.lastName}</strong><span className="ml-2 text-sm text-ink-muted">{account.status}</span><span className="block break-all text-sm text-ink-muted">{account.email}</span></summary>
        <div className="border-t border-line p-4"><PlatformStaffForm key={account.status + account.staffPermissions.join(",")} account={account} /></div>
      </details>) : <p className="rounded-xl border border-line p-4 text-sm text-ink-muted">No platform staff accounts yet.</p>}
    </section>
    <details className="rounded-xl border border-line bg-white dark:bg-navy-900">
      <summary className="cursor-pointer p-4 font-semibold">Super Admin accounts</summary>
      <div className="space-y-3 border-t border-line p-4">
        <p className="text-sm text-ink-muted">A Super Admin has full platform access, including Platform staff management.</p>
        <UserForm allowedRoles={["SUPER_ADMIN"]} counselors={[]} triggerLabel="Create Super Admin account" formTitle="New Super Admin account" />
      </div>
    </details>
  </div>;
}
