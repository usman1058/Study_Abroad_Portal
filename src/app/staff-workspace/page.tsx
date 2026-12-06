import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser, type SessionUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { platformStudentScope } from "@/lib/permissions";
import { STAFF_SECTIONS, staffCan } from "@/lib/staff-permissions";
import { hasVerifiedRequiredDocuments } from "@/lib/application-stages";
import { formatDate, fullName, humanize } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { UserForm } from "@/components/user-form";
import { ApplicationCreateForm } from "@/components/application-create-form";
import { ApplicationStageForm } from "@/components/application-stage-form";
import { VerifyDocument } from "@/components/verify-document";
import { DeleteButton } from "@/components/delete-button";
import { StaffSignOut, StaffStudentStatus } from "@/components/staff-session-actions";
import "@/components/student-workspace.css";

export const metadata = { title: "Platform staff workspace", robots: { index: false, follow: false } };
const PAGE_SIZE = 25;

export default async function PlatformStaffWorkspace({ searchParams }: { searchParams: Promise<{ section?: string; page?: string; id?: string; q?: string }> }) {
  const user = await currentUser({ allowPlatformStaff: true });
  if (!user) redirect("/partner/login");
  if (user.role !== "PLATFORM_STAFF") redirect("/home");
  const params = await searchParams;
  const sections = STAFF_SECTIONS.filter(({ key }) => staffCan(user.staffPermissions, `${key}:read`));
  const section = sections.find(({ key }) => key === params.section) ?? sections[0];
  const page = Math.max(1, Math.min(1_000, Number.parseInt(params.page ?? "", 10) || 1));
  const id = typeof params.id === "string" ? params.id.slice(0, 64) : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";

  return <main data-admin-workspace="shell" className="min-h-svh space-y-5 p-4 sm:p-8">
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-line bg-canvas p-5">
        <div><p className="text-sm font-semibold text-ink-muted">CheckMyUni · Platform staff</p><h1 className="mt-1 text-3xl font-bold">Staff workspace</h1><p className="mt-1 text-sm text-ink-muted">Signed in as {user.name}</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/support" className="portal-secondary">Support tickets</Link><StaffSignOut /></div>
      </header>
      {sections.length > 0 && <nav aria-label="Staff sections" className="flex flex-wrap gap-2">
        {sections.map(({ key, label }) => <Link key={key} href={`?section=${key}`} aria-current={key === section?.key ? "page" : undefined} className={key === section?.key ? "portal-primary" : "portal-secondary"}>{label}</Link>)}
      </nav>}
      {section ? <>
        <form method="get" role="search" aria-label={`Search ${section.label.toLowerCase()}`} className="flex flex-wrap gap-2">
          <input type="hidden" name="section" value={section.key} />
          <label htmlFor="platform-search" className="sr-only">Search by name or email</label>
          <input id="platform-search" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Search by name or email" className="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-sm" />
          <button className="portal-primary">Search</button>
        </form>
        {section.key === "students" ? <StudentRecords user={user} page={page} q={q} /> : section.key === "applications" ? <ApplicationRecords user={user} page={page} id={id} q={q} /> : <DocumentRecords user={user} page={page} q={q} />}
      </> : <Card><CardContent>No staff sections have been assigned. Ask the platform owner for access.</CardContent></Card>}
    </div>
  </main>;
}

function studentSearch(q: string) {
  if (!q) return platformStudentScope();
  return { AND: [platformStudentScope(), { OR: ["firstName", "lastName", "email"].map((key) => ({ [key]: { contains: q, mode: "insensitive" as const } })) }] };
}

function Pages({ page, section, next, q }: { page: number; section: string; next: boolean; q: string }) {
  const href = (number: number) => "?" + new URLSearchParams({ section, page: String(number), ...(q ? { q } : {}) });
  return (page > 1 || next) && <nav aria-label="Results pages" className="mt-4 flex flex-wrap items-center gap-2">
    {page > 1 && <Link className="portal-secondary" href={href(page - 1)}>Previous</Link>}
    <span className="text-sm text-ink-muted">Page {page}</span>
    {next && <Link className="portal-secondary" href={href(page + 1)}>Next</Link>}
  </nav>;
}

async function StudentRecords({ user, page, q }: { user: SessionUser; page: number; q: string }) {
  const students = await prisma.user.findMany({
    where: studentSearch(q), orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1,
    select: { id: true, firstName: true, lastName: true, email: true, status: true },
  });
  return <Card><CardHeader><h2 className="text-xl font-semibold">Platform students</h2></CardHeader><CardContent className="space-y-4">
    {staffCan(user.staffPermissions, "students:create") && <UserForm allowedRoles={["STUDENT"]} counselors={[]} />}
    {students.length ? <ul className="divide-y divide-line">{students.slice(0, PAGE_SIZE).map((student) => <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0"><p className="font-semibold">{fullName(student)}</p><p className="break-all text-sm text-ink-muted">{student.email} · {humanize(student.status)}</p></div>
      <div className="flex flex-wrap gap-2">
        {staffCan(user.staffPermissions, "students:update") && <StaffStudentStatus id={student.id} active={student.status === "active"} />}
        {staffCan(user.staffPermissions, "students:delete") && <DeleteButton endpoint={`/api/users/${student.id}`} itemName={fullName(student)} />}
      </div>
    </li>)}</ul> : <p className="text-sm text-ink-muted">No matching students.</p>}
    <Pages page={page} next={students.length > PAGE_SIZE} section="students" q={q} />
  </CardContent></Card>;
}

async function ApplicationRecords({ user, page, id, q }: { user: SessionUser; page: number; id: string; q: string }) {
  const canCreate = staffCan(user.staffPermissions, "applications:create");
  const [records, selected, students] = await Promise.all([
    prisma.application.findMany({ where: { student: studentSearch(q) }, take: PAGE_SIZE + 1, skip: (page - 1) * PAGE_SIZE,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: { id: true, stage: true, student: { select: { firstName: true, lastName: true } }, program: { select: { name: true } } } }),
    id ? prisma.application.findFirst({ where: { id, student: platformStudentScope() }, include: {
      student: { select: { firstName: true, lastName: true } },
      program: { select: { name: true, requiredDocuments: true, visaRequired: true } },
      documents: { select: { type: true, status: true } },
    } }) : null,
    canCreate ? prisma.user.findMany({ where: studentSearch(q), take: 250, orderBy: [{ firstName: "asc" }, { id: "asc" }], select: { id: true, firstName: true, lastName: true, email: true } }) : [],
  ]);
  const base = new URLSearchParams({ section: "applications", page: String(page), ...(q ? { q } : {}) });
  return <Card><CardHeader><h2 className="text-xl font-semibold">Platform applications</h2></CardHeader><CardContent className="space-y-4">
    {canCreate && <ApplicationCreateForm showShortlist={false} students={students.map(({ id, email, firstName, lastName }) => ({ id, label: `${firstName} ${lastName} · ${email}` }))} />}
    {selected && <section aria-labelledby="staff-case" className="space-y-3 rounded-xl border border-line bg-canvas-subtle p-4">
      <h3 id="staff-case" className="font-semibold">{fullName(selected.student)} · {selected.program.name}</h3>
      <p className="text-sm text-ink-muted">{humanize(selected.stage)} · Updated {formatDate(selected.updatedAt)}</p>
      {staffCan(user.staffPermissions, "documents:read") && <p className="text-sm text-ink-muted">{selected.documents.filter(({ status }) => status === "VERIFIED").length} verified documents</p>}
      {staffCan(user.staffPermissions, "applications:update") && <ApplicationStageForm key={selected.id + selected.stage} applicationId={selected.id} stage={selected.stage} visaStage={selected.visaStage} visaRequired={selected.program.visaRequired} documentsReady={hasVerifiedRequiredDocuments(selected.documents, selected.program.requiredDocuments)} />}
      {staffCan(user.staffPermissions, "applications:delete") && <DeleteButton endpoint={`/api/applications/${selected.id}`} itemName={selected.program.name} />}
    </section>}
    {id && !selected && <p role="status" className="text-sm text-ink-muted">Application not found in this workspace.</p>}
    {records.length ? <ul className="divide-y divide-line">{records.slice(0, PAGE_SIZE).map((record) => <li key={record.id}>
      <Link className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg p-2 hover:bg-canvas-subtle" href={`?${base}&id=${encodeURIComponent(record.id)}#staff-case`}>
        <span><strong>{fullName(record.student)}</strong> · {record.program.name}</span><span className="text-sm text-ink-muted">{humanize(record.stage)}</span>
      </Link>
    </li>)}</ul> : <p className="text-sm text-ink-muted">No matching applications.</p>}
    <Pages page={page} next={records.length > PAGE_SIZE} section="applications" q={q} />
  </CardContent></Card>;
}

async function DocumentRecords({ user, page, q }: { user: SessionUser; page: number; q: string }) {
  const documents = await prisma.document.findMany({
    where: { owner: studentSearch(q) }, orderBy: [{ uploadedAt: "desc" }, { id: "asc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1,
    select: { id: true, type: true, status: true, owner: { select: { firstName: true, lastName: true } } },
  });
  return <Card><CardHeader><h2 className="text-xl font-semibold">Platform documents</h2></CardHeader><CardContent>
    {documents.length ? <ul className="divide-y divide-line">{documents.slice(0, PAGE_SIZE).map((document) => <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0"><p className="font-semibold">{fullName(document.owner)} · {humanize(document.type)}</p><p className="text-sm text-ink-muted">{humanize(document.status)}</p></div>
      <div className="flex flex-wrap gap-2">
        <a className="portal-secondary" href={`/api/documents/${document.id}`} target="_blank" rel="noreferrer">Open document <span className="sr-only">(new tab)</span></a>
        {staffCan(user.staffPermissions, "documents:update") && document.status !== "VERIFIED" && <VerifyDocument documentId={document.id} />}
        {staffCan(user.staffPermissions, "documents:delete") && <DeleteButton endpoint={`/api/documents/${document.id}`} itemName={humanize(document.type)} />}
      </div>
    </li>)}</ul> : <p className="text-sm text-ink-muted">No matching documents.</p>}
    <Pages page={page} next={documents.length > PAGE_SIZE} section="documents" q={q} />
  </CardContent></Card>;
}
