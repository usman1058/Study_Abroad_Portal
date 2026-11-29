import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { creatableRoles } from "@/lib/permissions";
import { ROLE_LABELS, roleOptionLabel } from "@/lib/constants";
import { UserForm } from "@/components/user-form";
import { InviteLinkForm } from "@/components/invite-link-form";
import { DeleteButton } from "@/components/delete-button";
import { ApproveButton } from "@/components/approve-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, fullName } from "@/lib/utils";
import { UserRoleEditor } from "@/components/user-role-editor";
import { CopyLinkButton } from "@/components/copy-link-button";
import type { Prisma, Role } from "@/generated/prisma/client";
import { CopyRecordId } from "@/components/copy-record-id";
import { ResponsiveFilterPanel } from "@/components/responsive-filter-panel";
import { FileCheck2, ShieldCheck, Users, UserPlus } from "lucide-react";

export const metadata = { title: "Users" };
const USER_PAGE_SIZE = 25;

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }> }) {
  const user = await currentUser();
  if (!user || user.role === "STUDENT") redirect("/");

  const allowed = creatableRoles(user.role);
  const accountCreationRoles = user.role === "SUPER_ADMIN" ? allowed.filter((role) => role !== "SUPER_ADMIN" && role !== "MANAGER") : allowed;
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const visibleRoles: Role[] = user.role === "SUPER_ADMIN" ? ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] : user.role === "MANAGER" ? ["MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] : user.role === "AGENCY" ? ["COUNSELOR", "STUDENT"] : ["STUDENT"];
  const roleFilter = visibleRoles.includes(params.role as Role) ? params.role : "";
  const statusFilter = ["active", "pending", "inactive", "review"].includes(params.status ?? "") ? params.status : "";
  const parsedPage = Number(params.page);
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const searchWhere = q ? { OR: [{ id: { contains: q, mode: "insensitive" as const } }, { firstName: { contains: q, mode: "insensitive" as const } }, { lastName: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { companyName: { contains: q, mode: "insensitive" as const } }] } : {};
  const baseWhere: Prisma.UserWhereInput = { AND: [visibleUserScope(user), searchWhere, ...(roleFilter ? [{ role: roleFilter as Role }] : [])] };
  const needsReviewWhere: Prisma.UserWhereInput = { AND: [baseWhere, { OR: [
    { status: "pending" },
    { role: "AGENCY", partnerDocuments: { some: { status: { not: "VERIFIED" } } } },
  ] }] };
  const listWhere: Prisma.UserWhereInput = statusFilter === "review" ? needsReviewWhere : statusFilter ? { AND: [baseWhere, { status: statusFilter }] } : baseWhere;

  const [counselors, inviteLinks, inviteCount, userCount, activeCount, pendingCount, inactiveCount, reviewCount] = await Promise.all([
    user.role === "AGENCY"
      ? prisma.user.findMany({ where: { role: "COUNSELOR", createdById: user.id }, select: { id: true, firstName: true, lastName: true } })
      : ["SUPER_ADMIN", "MANAGER"].includes(user.role)
        ? prisma.user.findMany({ where: { role: "COUNSELOR" }, select: { id: true, firstName: true, lastName: true } })
        : Promise.resolve([]),
    prisma.inviteLink.findMany({
      where: { createdById: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, token: true, expiresAt: true, revoked: true, permissionSet: true, student: { select: { firstName: true, lastName: true } } },
    }),
    prisma.inviteLink.count({ where: { createdById: user.id } }),
    prisma.user.count({ where: listWhere }),
    prisma.user.count({ where: { AND: [baseWhere, { status: "active" }] } }),
    prisma.user.count({ where: { AND: [baseWhere, { status: "pending" }] } }),
    prisma.user.count({ where: { AND: [baseWhere, { status: "inactive" }] } }),
    prisma.user.count({ where: needsReviewWhere }),
  ]);
  const pageCount = Math.max(1, Math.ceil(userCount / USER_PAGE_SIZE));
  if (userCount > 0 && requestedPage > pageCount) redirect(`/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(roleFilter ? { role: roleFilter } : {}), ...(statusFilter ? { status: statusFilter } : {}), ...(pageCount > 1 ? { page: String(pageCount) } : {}) })}`);
  const visibleUsers = await prisma.user.findMany({ where: listWhere, include: { partnerDocuments: { select: { type: true, status: true } } }, orderBy: [{ role: "asc" }, { firstName: "asc" }, { lastName: "asc" }], skip: (requestedPage - 1) * USER_PAGE_SIZE, take: USER_PAGE_SIZE });
  const roleOrder: Role[] = ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"];
  const roleSectionLabels: Record<Role, string> = { SUPER_ADMIN: "Administrators", MANAGER: "Managers", COUNSELOR: "Consultants", AGENCY: "Partner institutes", STUDENT: "Students" };
  const userGroups = roleOrder.map((role) => ({ role, label: roleSectionLabels[role], users: visibleUsers.filter((record) => record.role === role) })).filter((group) => group.users.length > 0);
  // Only students, super admins and managers have a detail page for non-student
  // accounts (for example an agency's application officer).
  const canOpenDetail = (role: string) => role === "STUDENT" || user.role === "SUPER_ADMIN" || user.role === "MANAGER" || (user.role === "AGENCY" && role === "COUNSELOR");
  const query = (page?: number) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (roleFilter) next.set("role", roleFilter);
    if (statusFilter) next.set("status", statusFilter);
    if (page && page > 1) next.set("page", String(page));
    return next.size ? `/users?${next}` : "/users";
  };
  const roleHref = (value: string) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (value) next.set("role", value);
    if (statusFilter) next.set("status", statusFilter);
    return next.size ? `/users?${next}` : "/users";
  };
  const statusHref = (value: string) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (roleFilter) next.set("role", roleFilter);
    if (value) next.set("status", value);
    return next.size ? `/users?${next}` : "/users";
  };

  return (
    <div className="min-w-0 space-y-6">
      <header className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/80 to-violet-100/80 p-5 shadow-sm dark:border-navy-700 dark:from-navy-900 dark:via-blue-950/30 dark:to-violet-950/30 sm:p-7">
        <div aria-hidden="true" className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-violet-300/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5"><div className="max-w-2xl"><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-800 dark:border-blue-900 dark:bg-navy-900/80 dark:text-blue-200"><Users aria-hidden="true" className="h-3.5 w-3.5" /> Workspace access</div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Users</h1><p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">Manage people, account access, and approvals from one place. Search by name, email, ID, or company.</p></div><div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/80 px-4 py-3 shadow-sm dark:border-navy-700 dark:bg-navy-900/80"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-700 to-violet-700 text-white"><UserPlus aria-hidden="true" className="h-5 w-5" /></span><div><p className="text-xs font-medium text-ink-muted">Accounts in this view</p><p className="text-xl font-bold">{userCount}</p></div></div></div>
      </header>

      <ResponsiveFilterPanel title="User filters" activeCount={[q, roleFilter, statusFilter].filter(Boolean).length}>
      <form method="get" role="search" className="flex flex-wrap gap-2 rounded-xl border border-line p-3">
        <label htmlFor="user-search" className="sr-only">Search users by ID, name, email, or company</label>
        <input id="user-search" name="q" defaultValue={q} placeholder="Search ID, name, email, or company" className="min-h-10 min-w-0 flex-1 rounded-lg border border-line-strong px-3 text-sm" />
        <label htmlFor="user-role" className="sr-only">Filter users by role</label>
        <select id="user-role" name="role" defaultValue={roleFilter} className="min-h-10 rounded-lg border border-line-strong px-2 text-sm"><option value="">All roles</option>{visibleRoles.map((role) => <option key={role} value={role}>{roleOptionLabel(role)}</option>)}</select>
        <label htmlFor="user-status" className="sr-only">Filter users by status</label>
        <select id="user-status" name="status" defaultValue={statusFilter} className="min-h-10 rounded-lg border border-line-strong px-2 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="inactive">Inactive</option><option value="review">Needs review</option></select>
        <button className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">Search</button>
      </form>
      </ResponsiveFilterPanel>
      <section aria-label="Account groups" className="space-y-3"><h2 className="text-sm font-bold text-ink-muted">Browse by role</h2><nav aria-label="Quick filter users by role" className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1">{[["", "All accounts"], ...visibleRoles.map((role) => [role, roleOptionLabel(role)])].map(([value, label]) => <Link key={value} href={roleHref(value)} aria-current={roleFilter === value ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-3 text-sm font-semibold ${roleFilter === value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line-strong text-ink-muted hover:bg-canvas"}`}>{label}</Link>)}</nav></section>

      <section aria-label="Filter accounts by status" className="space-y-3"><h2 className="text-sm font-bold text-ink-muted">Account status</h2><nav className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1">{[
        { value: "", label: "All", count: activeCount + pendingCount + inactiveCount },
        { value: "pending", label: "Pending", count: pendingCount },
        { value: "active", label: "Active", count: activeCount },
        { value: "inactive", label: "Inactive", count: inactiveCount },
        { value: "review", label: "Needs review", count: reviewCount },
      ].map((filter) => <Link key={filter.value || "all"} href={statusHref(filter.value)} aria-current={statusFilter === filter.value ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${statusFilter === filter.value ? "border-brand-400 bg-gradient-to-r from-blue-50 to-violet-50 text-brand-800 dark:border-brand-700 dark:from-blue-950/50 dark:to-violet-950/50 dark:text-blue-100" : "border-line-strong bg-white text-ink-muted hover:bg-canvas dark:border-navy-700 dark:bg-navy-900"}`}><span>{filter.label}</span><span className="rounded-full bg-white/80 px-2 py-0.5 text-xs text-ink-muted dark:bg-navy-800">{filter.count}</span></Link>)}</nav></section>

      {user.role === "SUPER_ADMIN" && <section aria-labelledby="admin-creator-title" className="rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-blue-50 p-4 shadow-sm dark:border-violet-900/60 dark:from-violet-950/30 dark:via-navy-900 dark:to-blue-950/30 sm:p-5"><div className="mb-4 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-700 text-white"><ShieldCheck aria-hidden="true" className="h-5 w-5" /></span><div><h2 id="admin-creator-title" className="text-lg font-bold">Admin Creator</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">Create Manager or Super Admin accounts with the right access level. Use role controls in the directory to review and update existing accounts.</p></div></div><UserForm allowedRoles={["MANAGER", "SUPER_ADMIN"]} counselors={[]} triggerLabel="Create admin" formTitle="Admin account details" /></section>}

      {accountCreationRoles.length > 0 && <UserForm allowedRoles={accountCreationRoles} counselors={counselors.map((c) => ({ id: c.id, label: `${c.firstName} ${c.lastName}` }))} />}

      <InviteLinkForm roles={allowed.filter((role) => role !== "AGENCY" && role !== "SUPER_ADMIN")} />

      <Card>
        <CardHeader>
          <CardTitle>Account directory</CardTitle>
          <p className="text-sm text-ink-muted">Accounts are grouped by role. Use the status controls above to review one workflow at a time.</p>
        </CardHeader>
        <CardContent>
          {userGroups.length === 0 ? <p className="py-8 text-center text-sm text-ink-muted">No users match these filters.</p> : <div className="space-y-6">{userGroups.map((group) => <section key={group.role} aria-labelledby={`users-${group.role.toLowerCase()}-heading`} className="overflow-hidden rounded-2xl border border-line dark:border-navy-700"><header className="flex items-center justify-between gap-3 bg-gradient-to-r from-blue-50 via-white to-violet-50 px-4 py-3 dark:from-blue-950/35 dark:via-navy-900 dark:to-violet-950/35 sm:px-5"><div><h3 id={`users-${group.role.toLowerCase()}-heading`} className="font-display text-base font-bold">{group.label}</h3><p className="text-xs text-ink-muted">{roleOptionLabel(group.role)} accounts</p></div><Badge tone="info">{group.users.length} shown</Badge></header><div className="px-4 sm:px-5"><UserAccountRows users={group.users} currentRole={user.role} allowedRoles={allowed} canOpenDetail={canOpenDetail} /></div></section>)}</div>}
        </CardContent>
      </Card>

      {userCount > 0 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><p className="text-ink-muted">Showing {(requestedPage - 1) * USER_PAGE_SIZE + 1}–{Math.min(requestedPage * USER_PAGE_SIZE, userCount)} of {userCount} accounts.</p>{pageCount > 1 && <nav aria-label="User pages" className="flex items-center gap-2">{requestedPage > 1 && <Link className="inline-flex min-h-9 items-center rounded-lg border px-3" href={query(requestedPage - 1)}>Previous</Link>}<span>Page {requestedPage} of {pageCount}</span>{requestedPage < pageCount && <Link className="inline-flex min-h-9 items-center rounded-lg border px-3" href={query(requestedPage + 1)}>Next</Link>}</nav>}</div>}

      <Card>
        <CardHeader>
          <CardTitle>Account invitations &amp; guest links (latest 10 of {inviteCount})</CardTitle>
        </CardHeader>
        <CardContent>
          {inviteLinks.length === 0 ? (
            <p className="text-sm text-ink-muted">No invite links created yet.</p>
          ) : (
            <ul className="divide-y divide-line dark:divide-navy-700">
              {inviteLinks.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-xs">
                      {(() => {
                        const details = l.permissionSet && typeof l.permissionSet === "object" ? l.permissionSet as { kind?: string; email?: string; role?: Role } : null;
                        return details?.kind === "account_invitation" && details.email && details.role
                          ? `${details.email} · ${roleOptionLabel(details.role)}`
                          : l.student ? `Guest view · ${l.student.firstName} ${l.student.lastName}` : "Legacy guest link";
                      })()} · expires {formatDate(l.expiresAt)}
                    </p>
                    <Link href={`/invite/${l.token}`} target="_blank" rel="noreferrer" className="inline-flex min-h-6 items-center text-xs text-brand-600 hover:underline">Open invite</Link>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyLinkButton path={`/invite/${l.token}`} label="Copy invite" />
                    {l.revoked ? (
                      <Badge tone="red">Revoked</Badge>
                    ) : new Date(l.expiresAt) < new Date() ? (
                      <Badge tone="slate">Expired</Badge>
                    ) : (
                      <Badge tone="green">Active</Badge>
                    )}
                    {!l.revoked && <DeleteButton endpoint={`/api/invites/${l.id}`} confirmText="Revoke this invite link?" label="Revoke" />}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

type ListedUser = Prisma.UserGetPayload<{ include: { partnerDocuments: { select: { type: true; status: true } } } }>;

function hasPartnerDocuments(user: ListedUser) {
  return user.role === "AGENCY" && user.partnerDocuments.length > 0;
}

function PartnerDocumentReviewButton({ user }: { user: ListedUser }) {
  const pendingCount = user.partnerDocuments.filter((document) => document.status === "PENDING").length;
  const rejectedCount = user.partnerDocuments.filter((document) => document.status === "REJECTED").length;
  const attentionCount = pendingCount + rejectedCount;
  const filter = pendingCount > 0 ? "pending" : rejectedCount > 0 ? "rejected" : "all";
  const label = attentionCount > 0 ? "Review documents" : "View documents";
  return <Link href={`/documents?agency=${encodeURIComponent(user.id)}&docs=${filter}#partner-institutions`} aria-label={`${label} for ${user.companyName || fullName(user)}${attentionCount > 0 ? `; ${attentionCount} need attention` : ""}`} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-violet-50 px-3 text-xs font-bold text-blue-900 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:border-blue-900/70 dark:from-blue-950/60 dark:to-violet-950/60 dark:text-blue-100"><FileCheck2 aria-hidden="true" className="h-4 w-4" />{label}{attentionCount > 0 && <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] dark:bg-navy-900">{attentionCount}</span>}</Link>;
}

function UserAccountRows({ users, currentRole, allowedRoles, canOpenDetail }: { users: ListedUser[]; currentRole: Role; allowedRoles: Role[]; canOpenDetail: (role: string) => boolean }) {
  return <>
    <ul className="divide-y divide-line lg:hidden">{users.map((u) => <li key={u.id} className="space-y-2 py-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><CopyRecordId id={u.id} />{canOpenDetail(u.role) ? <Link href={`/users/${u.id}`} className="inline-flex min-h-7 items-center font-semibold hover:underline">{u.userTitle ? `${u.userTitle} ` : ""}{fullName(u)}</Link> : <span className="inline-flex min-h-7 items-center font-semibold">{u.userTitle ? `${u.userTitle} ` : ""}{fullName(u)}</span>}<p className="break-all text-xs text-ink-muted">{u.email}</p>{hasPartnerDocuments(u) && <div className="mt-2"><PartnerDocumentReviewButton user={u} /></div>}</div><Badge tone={u.role === "AGENCY" ? "brand" : u.role === "STUDENT" ? "green" : "slate"}>{roleOptionLabel(u.role)}</Badge></div><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-ink-muted">{u.phone ?? "No phone"} · {u.status}</span><div className="flex flex-wrap gap-2">{u.status === "pending" && <ApproveButton userId={u.id} email={u.email} disabled={u.role === "AGENCY" && !partnerDocumentsReady(u)} />}{u.role !== "SUPER_ADMIN" && !(currentRole === "AGENCY" && u.role === "STUDENT") && allowedRoles.some((candidate) => candidate !== u.role) && <UserRoleEditor userId={u.id} role={u.role} allowedRoles={allowedRoles} />}<DeleteButton endpoint={`/api/users/${u.id}`} confirmText={`Delete ${u.email}?`} label="Delete" /></div></div></li>)}</ul>
    <div className="hidden min-w-0 max-w-full overflow-x-auto lg:block" tabIndex={0} role="region" aria-label="User accounts table"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-xs uppercase text-ink-muted dark:border-navy-700"><th scope="col" className="pb-2 pr-4">ID</th><th scope="col" className="pb-2 pr-4">Name</th><th scope="col" className="pb-2 pr-4">Email</th><th scope="col" className="pb-2 pr-4">Role</th><th scope="col" className="pb-2 pr-4">Phone</th><th scope="col" className="pb-2 pr-4">Status</th><th scope="col" className="pb-2 pr-4">Created</th><th scope="col" className="pb-2 text-right">Actions</th></tr></thead><tbody className="divide-y divide-line dark:divide-navy-700">{users.map((u) => <tr key={u.id} className="hover:bg-canvas dark:hover:bg-navy-800/40"><td className="py-2.5 pr-4"><CopyRecordId id={u.id} /></td><td className="py-2.5 pr-4">{canOpenDetail(u.role) ? <Link href={`/users/${u.id}`} className="inline-flex min-h-7 items-center font-semibold hover:underline">{u.userTitle ? `${u.userTitle} ` : ""}{fullName(u)}</Link> : <span className="inline-flex min-h-7 items-center font-semibold">{u.userTitle ? `${u.userTitle} ` : ""}{fullName(u)}</span>}</td><td className="py-2.5 pr-4 text-ink-muted">{u.email}</td><td className="py-2.5 pr-4"><Badge tone={u.role === "AGENCY" ? "brand" : u.role === "STUDENT" ? "green" : "slate"}>{roleOptionLabel(u.role)}</Badge></td><td className="py-2.5 pr-4 text-ink-muted">{u.phone ?? "—"}</td><td className="py-2.5 pr-4"><Badge tone={u.status === "active" ? "green" : u.status === "pending" ? "amber" : "red"}>{u.status}</Badge></td><td className="py-2.5 pr-4 text-ink-muted">{formatDate(u.createdAt)}</td><td className="py-2.5 text-right"><div className="flex items-center justify-end gap-2">{hasPartnerDocuments(u) && <PartnerDocumentReviewButton user={u} />}{u.status === "pending" && <ApproveButton userId={u.id} email={u.email} disabled={u.role === "AGENCY" && !partnerDocumentsReady(u)} />}{u.role !== "SUPER_ADMIN" && !(currentRole === "AGENCY" && u.role === "STUDENT") && allowedRoles.some((candidate) => candidate !== u.role) && <UserRoleEditor userId={u.id} role={u.role} allowedRoles={allowedRoles} />}<DeleteButton endpoint={`/api/users/${u.id}`} confirmText={`Delete ${u.email}?`} label="Delete" /></div></td></tr>)}</tbody></table></div>
  </>;
}

function visibleUserScope(user: { id: string; role: string }): Prisma.UserWhereInput {
  if (user.role === "SUPER_ADMIN" || user.role === "MANAGER") {
    return user.role === "SUPER_ADMIN" ? {} : { role: { not: "SUPER_ADMIN" } };
  }
  if (user.role === "AGENCY") {
    return { role: { in: ["STUDENT", "COUNSELOR"] }, createdById: user.id };
  }
  return { role: "STUDENT", assignedCounselorId: user.id };
}

function partnerDocumentsReady(user: { partnerDocuments: { type: string; status: string }[] }): boolean {
  return user.partnerDocuments.some((document) => document.type === "BUSINESS_REGISTRATION") &&
    user.partnerDocuments.every((document) => document.status === "VERIFIED");
}
