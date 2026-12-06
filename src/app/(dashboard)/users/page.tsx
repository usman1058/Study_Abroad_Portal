import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { creatableRoles, isAgencyOwner, agencyConsultantScope, userDirectoryScope } from "@/lib/permissions";
import { roleOptionLabel } from "@/lib/constants";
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
import { ArrowUpRight, ChevronDown, FileCheck2, Search, Users, UserPlus } from "lucide-react";

export const metadata = { title: "Users" };
const USER_PAGE_SIZE = 25;

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }> }) {
  const user = await currentUser();
  if (!user || user.role === "STUDENT") redirect("/");

  const allowed = creatableRoles(user.role);
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const visibleRoles: Role[] = user.role === "SUPER_ADMIN" ? ["SUPER_ADMIN", "AGENCY", "COUNSELOR", "STUDENT"] : isAgencyOwner(user.role) ? ["COUNSELOR", "STUDENT"] : ["STUDENT"];
  const requestedRole = params.role === "MANAGER" ? "AGENCY" : params.role;
  const roleFilter = visibleRoles.includes(requestedRole as Role) ? requestedRole : "";
  const consultantsView = roleFilter === "COUNSELOR";
  const statusFilter = ["active", "pending", "inactive", "review"].includes(params.status ?? "") ? params.status : "";
  const parsedPage = Number(params.page);
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const searchWhere = q ? { OR: [{ id: { contains: q, mode: "insensitive" as const } }, { firstName: { contains: q, mode: "insensitive" as const } }, { lastName: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { companyName: { contains: q, mode: "insensitive" as const } }] } : {};
  const baseWhere: Prisma.UserWhereInput = { AND: [userDirectoryScope(user), searchWhere, ...(roleFilter ? [{ role: roleFilter === "AGENCY" ? { in: ["AGENCY", "MANAGER"] as Role[] } : roleFilter as Role }] : [])] };
  const needsReviewWhere: Prisma.UserWhereInput = { AND: [baseWhere, { OR: [
    { status: "pending" },
    { role: "AGENCY", partnerDocuments: { some: { status: { not: "VERIFIED" } } } },
  ] }] };
  const listWhere: Prisma.UserWhereInput = statusFilter === "review" ? needsReviewWhere : statusFilter ? { AND: [baseWhere, { status: statusFilter }] } : baseWhere;

  const [counselors, inviteLinks, inviteCount, userCount, activeCount, pendingCount, inactiveCount, reviewCount] = await Promise.all([
    isAgencyOwner(user.role)
      ? prisma.user.findMany({ where: { ...agencyConsultantScope(user), status: "active" }, select: { id: true, firstName: true, lastName: true } })
      : user.role === "SUPER_ADMIN"
        ? prisma.user.findMany({ where: { role: "COUNSELOR", agencyOwnerId: null, status: "active" }, select: { id: true, firstName: true, lastName: true } })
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
  const visibleUsers = await prisma.user.findMany({ where: listWhere, include: { partnerDocuments: { select: { type: true, status: true } } }, orderBy: [{ role: "asc" }, { firstName: "asc" }, { lastName: "asc" }, { id: "asc" }], skip: (requestedPage - 1) * USER_PAGE_SIZE, take: USER_PAGE_SIZE });
  const roleOrder: Role[] = ["SUPER_ADMIN", "AGENCY", "COUNSELOR", "STUDENT"];
  const roleSectionLabels: Record<Role, string> = { SUPER_ADMIN: "Administrators", MANAGER: "Managers", COUNSELOR: "Consultants", AGENCY: "Agency owners", STUDENT: "Students", PLATFORM_STAFF: "Platform staff" };
  const userGroups = roleOrder.map((role) => ({ role, label: roleSectionLabels[role], users: visibleUsers.filter((record) => record.role === role || (role === "AGENCY" && record.role === "MANAGER")) })).filter((group) => group.users.length > 0);
  const canOpenDetail = (role: Role) => role === "STUDENT" || (user.role === "SUPER_ADMIN" && role !== "SUPER_ADMIN") || (isAgencyOwner(user.role) && role === "COUNSELOR");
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
      <header data-admin-page-heading className="rounded-xl border border-line bg-canvas-subtle p-5 dark:border-navy-700 dark:bg-navy-900 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 max-w-2xl">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-muted"><Users aria-hidden="true" className="size-4" /> Workspace access</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{consultantsView ? "Consultant directory" : "Users"}</h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">{consultantsView ? "Find a consultant by name, email, or company. Open their profile to see the students they manage." : "Manage people, account access, and approvals. Search by name, email, ID, or company."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {allowed.length > 0 && <a href="#add-accounts" className="portal-primary"><UserPlus className="size-4" aria-hidden="true" /> Add or invite users</a>}
              {user.role === "SUPER_ADMIN" && <Link href="/staff-management" className="portal-secondary">Manage platform staff</Link>}
            </div>
            {consultantsView && <nav className="mt-3 flex flex-wrap gap-2" aria-label="Consultant directory shortcuts">
              <a href="#account-directory" className="portal-primary">Jump to consultants</a>
              <Link href={roleHref("")} className="portal-secondary">All account roles</Link>
            </nav>}
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 dark:bg-navy-900"><span className="grid size-10 place-items-center rounded-lg bg-brand-700 text-white"><UserPlus aria-hidden="true" className="size-5" /></span><div><p className="text-xs text-ink-muted">{consultantsView ? "Matching consultants" : "Accounts in this view"}</p><p className="text-xl font-bold">{userCount}</p></div></div>
        </div>
      </header>

      <ResponsiveFilterPanel title="User filters" activeCount={[q, roleFilter, statusFilter].filter(Boolean).length}>
      <form method="get" role="search" className="grid gap-2 rounded-xl border border-line bg-white p-3 shadow-sm dark:bg-navy-900 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label htmlFor="user-search" className="sr-only">Search users by ID, name, email, or company</label>
        <input id="user-search" name="q" defaultValue={q} placeholder="Search ID, name, email, or company" className="min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-sm sm:col-span-2 xl:col-span-1" />
        <label htmlFor="user-role" className="sr-only">Filter users by role</label>
        <select id="user-role" name="role" defaultValue={roleFilter} className="min-h-11 min-w-0 rounded-lg border border-line-strong bg-canvas px-2 text-sm"><option value="">All roles</option>{visibleRoles.map((role) => <option key={role} value={role}>{roleOptionLabel(role)}</option>)}</select>
        <label htmlFor="user-status" className="sr-only">Filter users by status</label>
        <select id="user-status" name="status" defaultValue={statusFilter} className="min-h-11 min-w-0 rounded-lg border border-line-strong bg-canvas px-2 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="inactive">Inactive</option><option value="review">Needs review</option></select>
        <button className="portal-primary sm:col-span-2 xl:col-span-1"><Search className="size-4" aria-hidden="true" /> Search</button>
      </form>
      </ResponsiveFilterPanel>
      <section aria-label="Account groups" className="space-y-3"><h2 className="text-sm font-bold text-ink-muted">Browse by role</h2><nav aria-label="Quick filter users by role" className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1">{[["", "All accounts"], ...visibleRoles.map((role) => [role, roleOptionLabel(role)])].map(([value, label]) => <Link key={value} href={roleHref(value)} aria-current={roleFilter === value ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-3 text-sm font-semibold ${roleFilter === value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line-strong text-ink-muted hover:bg-canvas"}`}>{label}</Link>)}</nav></section>

      <section aria-label="Filter accounts by status" className="space-y-3"><h2 className="text-sm font-bold text-ink-muted">Account status</h2><nav className="flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1">{[
        { value: "", label: "All", count: activeCount + pendingCount + inactiveCount },
        { value: "pending", label: "Pending", count: pendingCount },
        { value: "active", label: "Active", count: activeCount },
        { value: "inactive", label: "Inactive", count: inactiveCount },
        { value: "review", label: "Needs review", count: reviewCount },
      ].map((filter) => <Link key={filter.value || "all"} href={statusHref(filter.value)} aria-current={statusFilter === filter.value ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${statusFilter === filter.value ? "border-brand-400 bg-brand-50 text-brand-800 dark:border-brand-700 dark:bg-brand-900 dark:text-brand-200" : "border-line-strong bg-white text-ink-muted hover:bg-canvas dark:border-navy-700 dark:bg-navy-900"}`}><span>{filter.label}</span><span className="rounded-full bg-white/80 px-2 py-0.5 text-xs text-ink-muted dark:bg-navy-800">{filter.count}</span></Link>)}</nav></section>



      <section aria-labelledby="account-directory" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="account-directory" tabIndex={-1} className="scroll-mt-24 text-xl font-semibold">{consultantsView ? "Consultant accounts" : "Account directory"}</h2>
            <p className="mt-1 text-sm text-ink-muted">Open an account to see its profile and associated records.</p>
          </div>
          {(q || roleFilter || statusFilter) && <Link href="/users" className="portal-secondary">Clear filters</Link>}
        </div>
        {userGroups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-10 text-center text-sm text-ink-muted">
            {q || roleFilter || statusFilter ? "No users match these filters." : "There are no accounts in this workspace yet."}
          </p>
        ) : userGroups.map((group) => (
          <section key={group.role} aria-labelledby={`users-${group.role.toLowerCase()}-heading`} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm dark:bg-navy-900">
            <header className="flex items-center justify-between gap-3 border-b border-line bg-canvas-subtle px-4 py-3 sm:px-5">
              <h3 id={`users-${group.role.toLowerCase()}-heading`} className="font-semibold">{group.label}</h3>
              <Badge tone="brand">{group.users.length} shown</Badge>
            </header>
            <UserAccountRows users={group.users} currentRole={user.role} allowedRoles={allowed} canOpenDetail={canOpenDetail} />
          </section>
        ))}
      </section>

      {userCount > 0 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><p className="text-ink-muted">Showing {(requestedPage - 1) * USER_PAGE_SIZE + 1}–{Math.min(requestedPage * USER_PAGE_SIZE, userCount)} of {userCount} accounts.</p>{pageCount > 1 && <nav aria-label="User pages" className="flex items-center gap-2">{requestedPage > 1 && <Link className="inline-flex min-h-9 items-center rounded-lg border px-3" href={query(requestedPage - 1)}>Previous</Link>}<span>Page {requestedPage} of {pageCount}</span>{requestedPage < pageCount && <Link className="inline-flex min-h-9 items-center rounded-lg border px-3" href={query(requestedPage + 1)}>Next</Link>}</nav>}</div>}

      <section id="add-accounts" aria-label="Add accounts and invitations" className="scroll-mt-24 space-y-3">
        {allowed.length > 0 && <UserForm allowedRoles={allowed} counselors={counselors.map((c) => ({ id: c.id, label: fullName(c) }))} />}
        <InviteLinkForm roles={allowed} />
      </section>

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
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="break-all text-xs">
                      {(() => {
                        const details = l.permissionSet && typeof l.permissionSet === "object" ? l.permissionSet as { kind?: string; email?: string; role?: Role } : null;
                        return details?.kind === "account_invitation" && details.email && details.role
                          ? `${details.email} · ${roleOptionLabel(details.role)}`
                          : l.student ? `Guest view · ${l.student.firstName} ${l.student.lastName}` : "Legacy guest link";
                      })()} · expires {formatDate(l.expiresAt)}
                    </p>
                    <Link href={`/invite/${l.token}`} target="_blank" rel="noreferrer" className="inline-flex min-h-6 items-center text-xs text-brand-600 hover:underline">Open invite</Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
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
  return isAgencyOwner(user.role) && user.partnerDocuments.length > 0;
}

function PartnerDocumentReviewButton({ user }: { user: ListedUser }) {
  const pendingCount = user.partnerDocuments.filter((document) => document.status === "PENDING").length;
  const rejectedCount = user.partnerDocuments.filter((document) => document.status === "REJECTED").length;
  const attentionCount = pendingCount + rejectedCount;
  const filter = pendingCount > 0 ? "pending" : rejectedCount > 0 ? "rejected" : "all";
  const label = attentionCount > 0 ? "Review documents" : "View documents";
  return <Link href={`/documents?agency=${encodeURIComponent(user.id)}&docs=${filter}#partner-institutions`} aria-label={`${label} for ${user.companyName || fullName(user)}${attentionCount > 0 ? `; ${attentionCount} need attention` : ""}`} className="portal-secondary"><FileCheck2 aria-hidden="true" className="h-4 w-4" />{label}{attentionCount > 0 && <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] dark:bg-navy-900">{attentionCount}</span>}</Link>;
}

function UserAccountRows({ users, currentRole, allowedRoles, canOpenDetail }: { users: ListedUser[]; currentRole: Role; allowedRoles: Role[]; canOpenDetail: (role: Role) => boolean }) {
  return <ul className="divide-y divide-line">
    {users.map((account) => {
      const name = [account.userTitle, fullName(account)].filter(Boolean).join(" ");
      const editable = account.role !== "SUPER_ADMIN";
      const showRoleEditor = editable && currentRole === "SUPER_ADMIN" && allowedRoles.some((role) => role !== account.role);
      const canApprove = editable && account.status === "pending" && currentRole !== "COUNSELOR";
      return <li key={account.id} className="px-4 py-4 transition-colors hover:bg-canvas-subtle/60 sm:px-5">
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] lg:items-start">
          <div className="flex min-w-0 items-start gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-800 dark:bg-brand-900 dark:text-brand-200">
              {account.firstName.charAt(0)}{account.lastName.charAt(0)}
            </span>
            <div className="min-w-0">
              {canOpenDetail(account.role) ? <Link href={`/users/${account.id}`} className="inline-flex min-h-7 items-center gap-1 break-words font-semibold hover:text-brand-700 hover:underline dark:hover:text-brand-200">
                <span className="min-w-0">{name}</span><ArrowUpRight aria-hidden="true" className="size-3 shrink-0 text-ink-muted" />
              </Link> : <span className="block break-words font-semibold">{name}</span>}
              <p className="break-all text-sm text-ink-muted">{account.email}</p>
              {account.companyName && <p className="break-words text-xs text-ink-muted">{account.companyName}</p>}
            </div>
          </div>
          <div className="min-w-0 space-y-1 text-xs text-ink-muted">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={account.status === "active" ? "green" : account.status === "pending" ? "amber" : "slate"}>{account.status}</Badge>
              <Badge tone="slate">{roleOptionLabel(account.role)}</Badge>
            </div>
            <p>Joined <time dateTime={account.createdAt.toISOString()}>{formatDate(account.createdAt)}</time>{account.phone && <> · {account.phone}</>}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {hasPartnerDocuments(account) && <PartnerDocumentReviewButton user={account} />}
            {canApprove && <ApproveButton userId={account.id} email={account.email} disabled={isAgencyOwner(account.role) && !partnerDocumentsReady(account)} />}
            {editable && <details className="min-w-0">
              <summary className="portal-secondary cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span>Account actions<span className="sr-only"> for {name}</span></span><ChevronDown aria-hidden="true" className="size-4" />
              </summary>
              <div className="mt-2 grid max-w-full gap-2 rounded-lg border border-line bg-canvas p-2">
                <CopyRecordId id={account.id} />
                {showRoleEditor && <UserRoleEditor userId={account.id} role={account.role} allowedRoles={allowedRoles} />}
                <DeleteButton endpoint={`/api/users/${account.id}`} itemName={name} confirmText={`Delete ${account.email}?`} label="Delete" />
              </div>
            </details>}
            {!editable && <CopyRecordId id={account.id} />}
          </div>
        </div>
      </li>;
    })}
  </ul>;
}

function partnerDocumentsReady(user: { partnerDocuments: { type: string; status: string }[] }): boolean {
  return user.partnerDocuments.some((document) => document.type === "BUSINESS_REGISTRATION") &&
    user.partnerDocuments.every((document) => document.status === "VERIFIED");
}
