import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatCurrency, fullName } from "@/lib/utils";
import { roleOptionLabel } from "@/lib/constants";
import type { Role } from "@/generated/prisma/client";
import { canAccessStudent } from "@/lib/permissions";

export const metadata = { title: "Guest Access", robots: { index: false, follow: false } };

type PermissionSet = { sections: string[]; access: Record<string, "view" | "edit"> };

type PageProps = { params: Promise<{ token: string }> };

export default async function InvitePage({ params }: PageProps) {
  const { token } = await params;

  const link = await prisma.inviteLink.findUnique({
    where: { token },
    include: {
      student: true,
      createdBy: { select: { id: true, role: true, status: true, agencyOwnerId: true, firstName: true, lastName: true, email: true, phone: true } },
    },
  });

  if (!link || link.revoked || new Date(link.expiresAt) < new Date() || link.createdBy.status !== "active") {
    notFound();
  }

  const inviteData = link.permissionSet && typeof link.permissionSet === "object" ? link.permissionSet as { kind?: string; email?: string; role?: Role } : null;
  if (inviteData?.kind === "account_invitation" && inviteData.email && inviteData.role) {
    const loginPath = inviteData.role === "STUDENT" ? "/student/login" : "/partner/login";
    return (
      <main className="mx-auto flex min-h-svh max-w-2xl items-center justify-center p-5 sm:p-8">
        <section className="w-full rounded-3xl border border-line bg-white p-6 text-center shadow-xl shadow-navy-900/5 dark:border-navy-700 dark:bg-navy-900 sm:p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/checkmyuni-full-logo.png" alt="CheckMyUni" className="mx-auto mb-7 h-auto w-52 max-w-full object-contain" />
          <p className="text-sm font-semibold text-brand-600">CheckMyUni account invitation</p>
          <h1 className="mt-2 text-2xl font-bold">Your account is ready</h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">A team member created a {roleOptionLabel(inviteData.role).toLowerCase()} account for <strong className="break-all text-ink">{inviteData.email}</strong>. Your sign-in details were sent to this email address.</p>
          <aside aria-label="Required first steps" className="mt-5 rounded-2xl border border-brand-200 bg-gradient-to-r from-blue-50 to-violet-50 p-4 text-left dark:border-brand-700/60 dark:from-blue-950/40 dark:to-violet-950/40">
            <h2 className="text-sm font-semibold text-ink">Before you continue</h2>
            <ol className="mt-2 list-inside list-decimal space-y-1.5 text-sm leading-6 text-ink-muted">
              <li>Sign in with the temporary password from your email. The portal will require you to set a private password first.</li>
              <li>Complete your profile so your consultant can prepare your applications accurately.</li>
            </ol>
          </aside>
          <p className="mt-3 text-xs text-ink-muted">Invitation link expires {formatDate(link.expiresAt)}.</p>
          <Link href={loginPath} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-700 hover:bg-brand-800 px-6 text-sm font-semibold text-white shadow-md transition hover:brightness-110">Sign in to your account</Link>
          <p className="mt-5 text-xs text-ink-muted">CheckMyUni · Study abroad guidance and student support</p>
        </section>
      </main>
    );
  }

  const permissionSet = (link.permissionSet ?? { sections: [], access: {} }) as PermissionSet;
  const sections = permissionSet.sections ?? [];

  // Log the visit (audit trail)
  logAudit({
    actorId: link.createdById,
    actorType: "guest",
    action: "invite_used",
    entityType: "InviteLink",
    entityId: link.id,
    // The invite token is a bearer credential; never persist it in the audit log.
    after: { studentId: link.studentId, sections },
  });

  const student = link.student;
  if (!student || !(await canAccessStudent(link.createdBy, student))) notFound();

  const [applications, documents, shortlist, transactions] = await Promise.all([
    sections.includes("applications")
      ? prisma.application.findMany({
          where: { studentId: student.id },
          include: { program: { include: { university: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    sections.includes("documents") ? prisma.document.findMany({ where: { ownerId: student.id }, orderBy: { uploadedAt: "desc" } }) : Promise.resolve([]),
    sections.includes("shortlist")
      ? prisma.shortlist.findUnique({
          where: { studentId: student.id },
          include: { items: { include: { program: { include: { university: true } } }, orderBy: { position: "asc" } } },
        })
      : Promise.resolve(null),
    sections.includes("payments") ? prisma.transaction.findMany({ where: { relatedStudentId: student.id }, orderBy: { date: "desc" } }) : Promise.resolve([]),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="rounded-2xl border border-line bg-white p-6 dark:border-navy-700 dark:bg-navy-900">
        <p className="text-sm text-ink-muted">Guest access granted by your study-abroad agency</p>
        <h1 className="text-2xl font-bold">Shared student file</h1>
        <p className="mt-1 text-sm text-ink-muted">
          For {fullName(student)} · access expires {formatDate(link.expiresAt)}
        </p>
        <p className="mt-2 text-xs text-ink-muted">
          Private link: anyone who has it can view the sections below. Do not forward it.
        </p>
      </div>

      {sections.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-ink-muted">No sections shared via this link.</CardContent></Card>
      ) : (
        <>
          {sections.includes("applications") && (
            <Card>
              <CardHeader><CardTitle>Applications</CardTitle></CardHeader>
              <CardContent>
                {applications.length === 0 ? (
                  <p className="text-sm text-ink-muted">No applications.</p>
                ) : (
                  <ul className="divide-y divide-line dark:divide-navy-700">
                    {applications.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{a.program.name}</p>
                          <p className="truncate text-xs text-ink-muted">{a.program.university.name}</p>
                          <p className="text-xs text-ink-muted">
                            {a.submittedAt ? `Submitted ${formatDate(a.submittedAt)}` : "Draft"}
                          </p>
                        </div>
                        <Badge tone={a.stage === "REJECTED" ? "red" : "brand"}>{a.stage.replace(/_/g, " ")}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {sections.includes("documents") && (
            <Card>
              <CardHeader><CardTitle>Documents</CardTitle></CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <p className="text-sm text-ink-muted">No documents.</p>
                ) : (
                  <ul className="divide-y divide-line dark:divide-navy-700">
                    {documents.map((d) => (
                      <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="capitalize">{d.type.toLowerCase()}</p>
                          <p className="text-xs text-ink-muted">
                            Uploaded {formatDate(d.uploadedAt)}
                            {d.expiresAt ? ` · expires ${formatDate(d.expiresAt)}` : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <Badge tone={d.status === "VERIFIED" ? "green" : d.status === "REJECTED" ? "red" : "amber"}>{d.status}</Badge>
                          <a
                            href={`/api/invite/${token}/documents/${d.id}`}
                            className="text-xs font-medium text-brand-600 underline-offset-2 hover:underline"
                          >
                            Download
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {sections.includes("shortlist") && shortlist && (
            <Card>
              <CardHeader><CardTitle>Shortlist</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {shortlist.items.length === 0 ? (
                    <li className="text-ink-muted">Shortlist is empty.</li>
                  ) : (
                    shortlist.items.map((it, i) => (
                      <li key={it.id}>
                        {i + 1}. {it.program.university?.name} — {it.program.name}
                      </li>
                    ))
                  )}
                </ul>
              </CardContent>
            </Card>
          )}

          {sections.includes("payments") && (
            <Card>
              <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
              <CardContent>
                {transactions.length === 0 ? (
                  <p className="text-sm text-ink-muted">No payments.</p>
                ) : (
                  <ul className="divide-y divide-line dark:divide-navy-700">
                    {transactions.map((t) => (
                      <li key={t.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="capitalize">{t.type.replace(/_/g, " ").toLowerCase()}</p>
                          <p className="text-xs text-ink-muted">
                            {formatDate(t.date)}
                            {t.method ? ` · ${t.method.replace(/_/g, " ")}` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 font-medium">{formatCurrency(t.amount, t.currency)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Contact your agency</CardTitle></CardHeader>
            <CardContent>
              {link.createdBy ? (
                <div className="space-y-1 text-sm">
                  <p className="font-medium">{fullName(link.createdBy)}</p>
                  <p className="text-ink-muted">{link.createdBy.email}</p>
                  {link.createdBy.phone && <p className="text-ink-muted">{link.createdBy.phone}</p>}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">Your agency contact is no longer available.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
}
