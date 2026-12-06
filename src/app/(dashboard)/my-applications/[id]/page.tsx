import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, CalendarDays, FileCheck2, GraduationCap } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DocumentThumbnail } from "@/components/document-thumbnail";
import { ReuploadDocument } from "@/components/reupload-document";
import { UploadDocument } from "@/components/upload-document";
import { WithdrawApplicationButton } from "@/components/withdraw-application-button";
import { formatDate, humanize } from "@/lib/utils";
import { FeeDisplay } from "@/components/currency";
import { ApplicationProgress } from "@/components/application-progress";
import { studentApplicationStageLabel } from "@/lib/application-stages";

export const metadata = { title: "Application details" };

type PageProps = { params: Promise<{ id: string }> };
const WITHDRAWABLE = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "OFFER", "DEPOSIT_PAID", "VISA"];

export default async function StudentApplicationDetailPage({ params }: PageProps) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "STUDENT") redirect("/home");
  const { id } = await params;
  const application = await prisma.application.findFirst({
    where: { id, studentId: user.id },
    include: { program: { include: { university: true } }, documents: { orderBy: { uploadedAt: "desc" } } },
  });
  if (!application) notFound();

  const applicationLabel = `${application.program.university.name} — ${application.program.name}`;
  const documentOptions = [{ id: application.id, label: applicationLabel }];
  const readyDocs = application.documents.filter((document) => document.status === "VERIFIED").length;

  return <div className="mx-auto max-w-6xl space-y-6 pb-10">
    <Link href="/my-applications" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-navy-800"><ArrowLeft aria-hidden="true" className="size-4" /> My applications</Link>
    <header className="overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-[#f5f6ea] via-white to-[#e8f0e5] shadow-sm dark:border-navy-700 dark:from-emerald-950/40 dark:via-navy-900 dark:to-navy-800">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-8">
        <div className="min-w-0"><p className="text-sm font-semibold text-brand-700 dark:text-brand-300">Application details</p><h1 className="mt-1 break-words text-2xl font-bold tracking-tight sm:text-3xl">{application.program.name}</h1><p className="mt-2 text-ink-muted">{application.program.university.name} · {[application.program.university.city, application.program.university.country].filter(Boolean).join(", ")}</p><p className="mt-2 break-all text-xs text-ink-muted">Application ID {application.id}</p></div>
        <Badge tone={application.stage === "WITHDRAWN" || application.stage === "REJECTED" ? "red" : ["OFFER", "DEPOSIT_PAID", "ENROLLED"].includes(application.stage) ? "green" : application.stage === "DRAFT" ? "slate" : "brand"}>{studentApplicationStageLabel(application.stage)}</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line/80 bg-white/55 px-5 py-4 dark:border-navy-700 dark:bg-navy-900/30 sm:px-8">
        {application.stage === "DRAFT" && <Link href={`/apply?draft=${encodeURIComponent(application.id)}`} className="portal-primary"><BookOpen aria-hidden="true" className="size-4" /> Continue this application</Link>}
        {WITHDRAWABLE.includes(application.stage) && <WithdrawApplicationButton applicationId={application.id} />}
        <a href="#application-progress" className="portal-secondary">View progress</a>
        <Link href={`/programs/${application.program.id}`} className="portal-secondary">View program <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
      </div>
    </header>

    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,.75fr)]">
      <div className="space-y-5">
        <Card className="border-line bg-white shadow-sm dark:border-navy-700 dark:bg-navy-900">
          <CardHeader><CardTitle className="flex items-center gap-2"><FileCheck2 aria-hidden="true" className="size-5 text-brand-700 dark:text-brand-300" /> Application documents <span className="ml-auto text-sm font-medium text-ink-muted">{readyDocs}/{application.documents.length} verified</span></CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-ink-muted">Upload missing files here and replace anything that needs attention. The admissions team will review new uploads.</p>
            <div className="rounded-2xl border border-dashed border-brand-300 bg-emerald-50/40 p-4 dark:border-brand-700 dark:bg-emerald-950/15"><UploadDocument applications={documentOptions} defaultApplicationId={application.id} /></div>
            {application.documents.length === 0 ? <div className="rounded-xl border border-dashed border-line p-7 text-center"><p className="font-semibold">No documents uploaded yet</p><p className="mt-1 text-sm text-ink-muted">Use the form above to add your passport, transcript, and other required files.</p></div> : <ul className="divide-y divide-line rounded-xl border border-line dark:divide-navy-700 dark:border-navy-700">
              {application.documents.map((document) => <li key={document.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                <DocumentThumbnail href={`/api/documents/${document.id}`} label={humanize(document.type)} />
                <div className="min-w-0 flex-1"><p className="font-semibold">{humanize(document.type)}</p><p className="text-xs text-ink-muted">Uploaded {formatDate(document.uploadedAt)}</p>{document.rejectionReason && <p className="mt-1 text-sm text-red-700 dark:text-red-300"><strong>Update requested:</strong> {document.rejectionReason}</p>}</div>
                <div className="flex flex-wrap items-center gap-2"><Badge tone={document.status === "VERIFIED" ? "green" : document.status === "REJECTED" ? "red" : "amber"}>{humanize(document.status)}</Badge>{document.status === "REJECTED" && <ReuploadDocument documentId={document.id} type={document.type} applicationId={application.id} applications={documentOptions} />}</div>
              </li>)}
            </ul>}
          </CardContent>
        </Card>
        <Card className="border-line bg-white shadow-sm dark:border-navy-700 dark:bg-navy-900"><CardHeader><CardTitle>Program information</CardTitle></CardHeader><CardContent><dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-xs font-medium text-ink-muted">University</dt><dd className="mt-1 font-semibold">{application.program.university.name}</dd></div><div><dt className="text-xs font-medium text-ink-muted">Program</dt><dd className="mt-1 font-semibold">{application.program.name}</dd></div><div><dt className="text-xs font-medium text-ink-muted">Field of study</dt><dd className="mt-1">{application.program.field || "Not listed"}</dd></div><div><dt className="text-xs font-medium text-ink-muted">Study level</dt><dd className="mt-1">{humanize(application.program.level)}</dd></div><div><dt className="text-xs font-medium text-ink-muted">Tuition fee</dt><dd className="mt-1"><FeeDisplay amount={Number(application.program.tuitionFee)} /></dd></div><div><dt className="text-xs font-medium text-ink-muted">Application fee</dt><dd className="mt-1">{application.program.applicationFee == null ? "Not listed" : <FeeDisplay amount={Number(application.program.applicationFee)} />}</dd></div></dl></CardContent></Card>
      </div>
      <aside className="space-y-5">
        <Card id="application-progress" className="scroll-mt-24"><CardHeader><CardTitle>Application progress</CardTitle></CardHeader><CardContent><ApplicationProgress stage={application.stage} visaStage={application.visaStage} /></CardContent></Card>
        <Card className="border-line bg-white shadow-sm dark:border-navy-700 dark:bg-navy-900"><CardHeader><CardTitle className="flex items-center gap-2"><CalendarDays aria-hidden="true" className="size-5 text-brand-700 dark:text-brand-300" /> Application timeline</CardTitle></CardHeader><CardContent><ol className="space-y-4 border-l-2 border-brand-100 pl-4 dark:border-brand-900/60">
          <li className="relative"><span className="absolute -left-[1.32rem] top-1 size-3 rounded-full bg-brand-600 ring-4 ring-white dark:ring-navy-900" /><p className="font-semibold">Application created</p><p className="text-sm text-ink-muted">{formatDate(application.createdAt)}</p></li>
          {application.submittedAt && <li className="relative"><span className="absolute -left-[1.32rem] top-1 size-3 rounded-full bg-brand-600 ring-4 ring-white dark:ring-navy-900" /><p className="font-semibold">Submitted for review</p><p className="text-sm text-ink-muted">{formatDate(application.submittedAt)}</p></li>}
          {application.decisionAt && <li className="relative"><span className="absolute -left-[1.32rem] top-1 size-3 rounded-full bg-brand-600 ring-4 ring-white dark:ring-navy-900" /><p className="font-semibold">{humanize(application.stage)}</p><p className="text-sm text-ink-muted">{formatDate(application.decisionAt)}</p></li>}
          <li className="relative"><span className="absolute -left-[1.32rem] top-1 size-3 rounded-full bg-brand-200 ring-4 ring-white dark:bg-brand-700 dark:ring-navy-900" /><p className="font-semibold">Last updated</p><p className="text-sm text-ink-muted">{formatDate(application.updatedAt)}</p></li>
        </ol></CardContent></Card>
        <Card className="border-line bg-[#f6f7ef] shadow-sm dark:border-navy-700 dark:bg-navy-800"><CardContent className="p-5"><div className="flex items-start gap-3"><GraduationCap aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-700 dark:text-brand-300" /><div><h2 className="font-semibold">Need help with your application?</h2><p className="mt-1 text-sm text-ink-muted">Your advisor can help with documents, program questions, and next steps.</p><Link href="/messages" className="mt-3 inline-flex min-h-10 items-center font-semibold text-brand-700 hover:underline dark:text-brand-300">Message your advisor <ArrowUpRight aria-hidden="true" className="ml-1 size-4" /></Link></div></div></CardContent></Card>
      </aside>
    </div>
  </div>;
}
