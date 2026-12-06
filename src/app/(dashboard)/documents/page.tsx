import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { directDocumentStudentScopeWhere, isAgencyOwner } from "@/lib/permissions";
import { ArrowRight, FileCheck2, FileUp, Files, ShieldCheck } from "lucide-react";
import { UploadDocument } from "@/components/upload-document";
import { ReuploadDocument } from "@/components/reupload-document";
import { VerifyPartnerDocument } from "@/components/verify-partner-document";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, fullName, humanize } from "@/lib/utils";
import { DocumentGroups } from "@/components/document-groups";
import { DocumentThumbnail } from "@/components/document-thumbnail";

export const metadata = { title: "Documents" };

const STATUS_HELP: Record<"PENDING" | "VERIFIED" | "REJECTED", string> = {
  VERIFIED: "Checked and accepted.",
  PENDING: "Waiting for review.",
  REJECTED: "Upload a replacement so the team can review it again.",
};

function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / 86_400_000);
}

const documentInclude = {
  documents: {
    select: {
      id: true,
      type: true,
      status: true,
      rejectionReason: true,
      expiresAt: true,
      uploadedAt: true,
      verifiedBy: { select: { firstName: true, lastName: true } },
      application: { select: { program: { select: { name: true } } } },
    },
    orderBy: { uploadedAt: "desc" as const },
  },
};

function partnerDocumentsHref(status: string, agencyId: string) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("docs", status);
  if (agencyId) params.set("agency", agencyId);
  return `/documents${params.size ? `?${params}` : ""}${agencyId ? "#partner-institutions" : ""}`;
}

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ docs?: string; document?: string; agency?: string }> }) {
  const { docs: rawDocsFilter = "all", document: focusDocumentId = "", agency: focusAgencyId = "" } = await searchParams;
  const docsFilter = ["pending", "verified", "rejected"].includes(rawDocsFilter) ? rawDocsFilter : "all";
  const user = await currentUser();
  if (!user) redirect("/");

  // Students get their own document workspace instead of the staff review view.
  if (user.role === "STUDENT") {
    const [documents, applications] = await Promise.all([
      prisma.document.findMany({
        where: { ownerId: user.id },
        orderBy: { uploadedAt: "desc" },
        select: {
          id: true,
          type: true,
          status: true,
          rejectionReason: true,
          expiresAt: true,
          uploadedAt: true,
          applicationId: true,
          application: { select: { program: { select: { name: true } } } },
        },
      }),
      prisma.application.findMany({
        where: { studentId: user.id },
        orderBy: { updatedAt: "desc" },
        select: { id: true, stage: true, program: { select: { name: true, university: { select: { name: true } } } } },
      }),
    ]);

    const pending = documents.filter((document) => document.status === "PENDING").length;
    const rejected = documents.filter((document) => document.status === "REJECTED").length;
    const filteredDocuments = documents.filter((document) => (docsFilter === "all" || document.status.toLowerCase() === docsFilter) && (!focusDocumentId || document.id === focusDocumentId));
    const applicationOptions = applications.map((application) => ({
      id: application.id,
      label: `${application.program.university.name} — ${application.program.name} (${application.stage.replace(/_/g, " ").toLowerCase()})`,
    }));

    return (
      <div className="space-y-6">
        <DocumentHeading title="My documents" description="Upload files, check their review status, and replace anything that needs attention.">
          <a href="#upload-document" className="admin-hero-action"><FileUp className="size-4" aria-hidden="true" /> Upload a document</a>
          <a href="#document-list" className="admin-hero-action">Review uploads <ArrowRight className="size-4" aria-hidden="true" /></a>
        </DocumentHeading>

        <DocumentStatusNav filter={docsFilter} counts={{ all: documents.length, pending, rejected, verified: documents.length - pending - rejected }} />
        {focusDocumentId && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3 text-sm">
          <p>Showing the document from your notification.</p><Link href="/documents#document-list" className="portal-secondary">Show all documents</Link>
        </div>}

        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(18rem,1fr)_minmax(0,1.5fr)]">
        <Card id="upload-document" className="scroll-mt-24" data-student-target>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-lg font-semibold"><FileUp aria-hidden="true" className="size-5 text-brand-700 dark:text-brand-200" /> Upload a document</h2>
            <p className="mt-1 text-sm text-ink-muted">Choose the document type and link it to an application if needed.</p>
          </CardHeader>
          <CardContent>
            <UploadDocument
              applications={applicationOptions}
            />
          </CardContent>
        </Card>

        <Card id="document-list" className="scroll-mt-24" data-student-target>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Files aria-hidden="true" className="size-5 text-brand-700 dark:text-brand-200" /> Your documents</h2>
          </CardHeader>
          <CardContent>
            {documents.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">No documents yet. Upload a file when you’re ready to get started.</p>
            ) : filteredDocuments.length === 0 ? (
              <div className="py-8 text-center text-sm text-ink-muted"><p>No documents match this filter.</p><Link className="portal-secondary mt-3" href="/documents#document-list">Show all documents</Link></div>
            ) : (
              <ul className="divide-y divide-line dark:divide-navy-700">
                {filteredDocuments.map((document) => {
                  const expiry = daysUntil(document.expiresAt);
                  return (
                  <li key={document.id} id={`document-${document.id}`} className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] ${document.id === focusDocumentId ? "rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20" : ""}`}>
                    <DocumentThumbnail href={`/api/documents/${document.id}`} label={humanize(document.type)} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{humanize(document.type)}</p>
                      <p className="break-words text-xs text-ink-muted">
                        {document.application ? "For " + document.application.program.name : "General"} · uploaded {formatDate(document.uploadedAt)}
                        {document.expiresAt && <span> · expires {formatDate(document.expiresAt)}</span>}
                      </p>
                      <p className="text-xs text-ink-muted">{STATUS_HELP[document.status]}</p>
                      {expiry !== null && expiry >= 0 && expiry <= 30 && (
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          Expires in {expiry} day{expiry === 1 ? "" : "s"} — replace it before it lapses.
                        </p>
                      )}
                      {expiry !== null && expiry < 0 && (
                        <p className="text-xs font-medium text-red-700 dark:text-red-300">Expired {formatDate(document.expiresAt!)} — upload a current copy.</p>
                      )}
                      {document.rejectionReason && (
                        <p className="text-xs text-red-600">Rejected: {document.rejectionReason}</p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-3">
                        <a href={"/api/documents/" + document.id} target="_blank" rel="noreferrer" className="portal-secondary">
                          Open file
                        </a>
                        {document.status === "REJECTED" && (
                          <ReuploadDocument
                            documentId={document.id}
                            type={document.type}
                            applicationId={document.applicationId}
                            applications={applicationOptions}
                          />
                        )}
                      </div>
                    </div>
                    <div className="col-start-2 sm:col-start-3"><Badge tone={document.status === "VERIFIED" ? "green" : document.status === "REJECTED" ? "red" : "amber"}>{humanize(document.status)}</Badge></div>
                  </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
        </div>
      </div>
    );
  }

  const studentScope = directDocumentStudentScopeWhere(user);
  const fileWhere = {
    ...(focusDocumentId ? { id: focusDocumentId } : {}),
    ...(docsFilter === "all" ? {} : { status: docsFilter.toUpperCase() as "PENDING" | "VERIFIED" | "REJECTED" }),
  };
  const [visibleDirect, studentCounts, partnerCounts] = await Promise.all([
    prisma.user.findMany({
      where: { ...studentScope, documents: { some: fileWhere } },
      select: { id: true, firstName: true, lastName: true, documents: { ...documentInclude.documents, where: fileWhere } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.document.groupBy({ by: ["status"], where: { owner: studentScope }, _count: { _all: true } }),
    user.role === "SUPER_ADMIN" ? prisma.partnerDocument.groupBy({
      by: ["status"], where: { agency: { role: "AGENCY" } }, _count: { _all: true },
    }) : [],
  ]);
  const count = (status: string) => [...studentCounts, ...partnerCounts].reduce((total, item) => total + (item.status === status ? item._count._all : 0), 0);
  const pending = count("PENDING");
  const verified = count("VERIFIED");
  const rejected = count("REJECTED");

  return (
    <div className="space-y-6">
      <DocumentHeading title="Documents" description={user.role === "SUPER_ADMIN" ? "Review student uploads and partner registration files." : isAgencyOwner(user.role) ? "Review uploads for students in your agency." : "Review uploads for the students assigned to you."}>
        <a href="#student-documents" className="admin-hero-action"><FileCheck2 className="size-4" aria-hidden="true" /> Student documents</a>
        {user.role === "SUPER_ADMIN" && <a href="#partner-institutions" className="admin-hero-action"><ShieldCheck className="size-4" aria-hidden="true" /> Partner documents</a>}
      </DocumentHeading>

      <DocumentStatusNav filter={docsFilter} agencyId={focusAgencyId} counts={{ all: pending + verified + rejected, pending, verified, rejected }} />
      {(focusDocumentId || focusAgencyId) && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3 text-sm">
        <p>{focusDocumentId ? "Showing a specific document." : "Showing a specific partner."}</p>
        <Link href={partnerDocumentsHref(docsFilter, "")} className="portal-secondary">Clear selection</Link>
      </div>}

      <div id="student-documents" className="scroll-mt-24">
        <DocumentGroups key={docsFilter + focusDocumentId} title="Student documents" students={visibleDirect} focusDocumentId={focusDocumentId} />
      </div>

      {user.role === "SUPER_ADMIN" && (
        <PartnerDocumentReview agencies={await prisma.user.findMany({
          // Retain verified/rejected files in this review history after portal approval.
          where: { role: "AGENCY", ...(focusAgencyId ? { id: focusAgencyId } : {}), partnerDocuments: { some: {} } },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            companyName: true,
            partnerDocuments: {
              orderBy: { uploadedAt: "asc" },
              select: { id: true, type: true, originalName: true, status: true, uploadedAt: true, verifiedBy: { select: { firstName: true, lastName: true } } },
            },
          },
        })} onlyStatus={docsFilter} focusAgencyId={focusAgencyId} />
      )}


    </div>
  );
}

function DocumentHeading({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <header className="admin-home-hero">
    <div>
      <h1>{title}</h1>
      <p className="admin-home-subtitle">{description}</p>
      <nav aria-label="Document shortcuts" className="flex flex-wrap gap-x-2">{children}</nav>
    </div>
  </header>;
}

function DocumentStatusNav({ filter, counts, agencyId = "" }: {
  filter: string;
  counts: Record<"all" | "pending" | "verified" | "rejected", number>;
  agencyId?: string;
}) {
  const filters = [
    { value: "all", label: "All documents" },
    { value: "pending", label: "Pending review" },
    { value: "verified", label: "Verified" },
    { value: "rejected", label: "Needs replacement" },
  ] as const;
  return <nav aria-label="Document status" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {filters.map(({ value, label }) => <Link key={value} href={partnerDocumentsHref(value, agencyId)}
      aria-current={filter === value ? "page" : undefined}
      className={`min-w-0 rounded-xl border p-3 text-sm font-semibold transition-colors hover:border-brand-500 ${filter === value ? "border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-900/60 dark:text-brand-100" : "border-line bg-white dark:bg-navy-900"}`}>
      <strong className="block text-xl tabular-nums">{counts[value]}</strong><span>{label}</span>
    </Link>)}
  </nav>;
}

function PartnerDocumentReview({
  agencies,
  onlyStatus,
  focusAgencyId,
}: {
  agencies: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    companyName: string | null;
    partnerDocuments: Array<{
      id: string;
      type: string;
      originalName: string;
      status: "PENDING" | "VERIFIED" | "REJECTED";
      uploadedAt: Date;
      verifiedBy: { firstName: string; lastName: string } | null;
    }>;
  }>;
  onlyStatus: string;
  focusAgencyId: string;
}) {
  const filtered = agencies
    .map((agency) => ({
      ...agency,
      partnerDocuments: agency.partnerDocuments.filter(
        (document) => onlyStatus === "all" || document.status.toLowerCase() === onlyStatus,
      ),
    }))
    .filter((agency) => agency.partnerDocuments.length > 0);

  return (
    <section id="partner-institutions" className="space-y-3 scroll-mt-24">
      <div>
        <h2 className="text-lg font-semibold">Partner institution documents</h2>
        <p className="text-sm text-ink-muted">Verify business registration and any supporting files before approving portal access.{focusAgencyId ? " Showing the selected partner institute." : ""}</p>
      </div>
      {filtered.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-sm text-ink-muted">No partner documents match this filter.</CardContent></Card>
      ) : filtered.map((agency) => (
        <details key={agency.id} open={agency.id === focusAgencyId} className="group rounded-xl border border-line bg-white shadow-sm dark:border-navy-700 dark:bg-navy-900">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500">
            <span className="min-w-0"><span className="block font-semibold">{agency.companyName || fullName(agency)}</span><span className="block truncate text-xs text-ink-muted">{agency.partnerDocuments.length} file{agency.partnerDocuments.length === 1 ? "" : "s"} · {agency.partnerDocuments.filter((document) => document.status === "PENDING").length} pending review</span></span>
            <span aria-hidden="true" className="shrink-0 text-ink-muted transition group-open:rotate-180">⌄</span>
          </summary>
          <Card className="border-0 shadow-none">
          <CardHeader>
            <CardTitle>{agency.companyName || fullName(agency)}<span className="ml-2 text-xs font-normal text-ink-muted">{agency.partnerDocuments.filter((document) => document.status === "VERIFIED").length}/{agency.partnerDocuments.length} approved</span></CardTitle>
            <p className="text-xs text-ink-muted">{fullName(agency)} · {agency.email} · ID {agency.id}</p>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line dark:divide-navy-700">
              {agency.partnerDocuments.map((document) => (
                <li key={document.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                  <DocumentThumbnail href={`/api/partner-documents/${document.id}`} label={document.originalName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="text-sm font-medium">{humanize(document.type)}</p><Badge tone={document.status === "VERIFIED" ? "green" : document.status === "REJECTED" ? "red" : "amber"}>{humanize(document.status)}</Badge></div>
                    <p className="break-all text-xs text-ink-muted">{document.originalName} · {formatDate(document.uploadedAt)}</p>
                    {document.status === "VERIFIED" && document.verifiedBy && <p className="text-xs text-emerald-700 dark:text-emerald-300">Approved by {fullName(document.verifiedBy)}</p>}
                  </div>
                  <div className="col-start-2 sm:col-start-3">
                    {document.status === "PENDING" && <VerifyPartnerDocument documentId={document.id} />}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
          </Card>
        </details>
      ))}
    </section>
  );
}
