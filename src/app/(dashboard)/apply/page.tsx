import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { ApplicationWizard, type WizardEducation, type WizardPersonal } from "@/components/application-wizard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { programSelection } from "@/lib/student-entry";
import { PASSPORT_EXPIRY_MESSAGE } from "@/lib/passport-expiry";

export const metadata = { title: "Start an application" };

type SearchParams = Promise<{ draft?: string | string[]; edit?: string | string[]; programId?: string | string[] }>;

export default async function ApplyPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "STUDENT") redirect("/home");

  const raw = await searchParams;
  const draftParam = programSelection(raw.draft);
  const editParam = programSelection(raw.edit);
  const programParam = programSelection(raw.programId);
  const applicationParam = editParam || draftParam;

  const [me, documents, drafts, selectedProgram, residenceCities] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        firstName: true, lastName: true, userTitle: true, gender: true, birthday: true,
        passportNumber: true, passportExpiry: true, nationality: true, countryOfResidence: true, cityOfResidence: true,
        address: true, motherName: true, fatherName: true, educationHistory: true,
      },
    }),
    prisma.document.findMany({
      where: { ownerId: user.id },
      orderBy: { uploadedAt: "desc" },
      select: { id: true, type: true, status: true, uploadedAt: true, rejectionReason: true, applicationId: true },
    }),
    prisma.application.findMany({
      where: { studentId: user.id, stage: "DRAFT" },
      orderBy: { updatedAt: "desc" },
      select: { id: true, program: { select: { name: true, university: { select: { name: true } } } } },
    }),
    programParam ? prisma.program.findFirst({ where: { id: programParam, university: { isActive: true } }, select: { id: true, name: true, university: { select: { name: true } } } }) : Promise.resolve(null),
    prisma.university.findMany({ where: { city: { not: null } }, select: { country: true, city: true }, distinct: ["country", "city"] }),
  ]);

  // Draft editing: only the owner's own DRAFT applications can be completed here.
  let draftId: string | undefined;
  let draftProgramId: string | undefined;
  let editExisting = false;
  if (applicationParam) {
    const draft = await prisma.application.findUnique({
      where: { id: applicationParam },
      select: { id: true, studentId: true, stage: true, programId: true },
    });
    if (draft && draft.studentId === user.id && (draft.stage === "DRAFT" || (editParam && ["SUBMITTED", "UNDER_REVIEW"].includes(draft.stage)))) {
      draftId = draft.id;
      draftProgramId = draft.programId;
      editExisting = Boolean(editParam && draft.stage !== "DRAFT");
    }
  }

  const personal: WizardPersonal = { ...me, passportExpiry: me?.passportExpiry?.toISOString().slice(0, 10) };
  const education = Array.isArray(me?.educationHistory) ? (me!.educationHistory as unknown as WizardEducation[]) : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div data-student-page-heading>
        <Link href="/my-applications" className="inline-flex min-h-6 items-center text-sm text-brand-600 hover:underline">← My applications</Link>
        <h1 className="mt-1 text-2xl font-bold">Start an application</h1>
        <p className="text-sm text-ink-muted">
          {editExisting
            ? "Change the program on this application. Saving sends it back for review."
            : draftId
            ? "Editing your saved draft — update any section, then submit it for review. Each step is saved when you continue."
            : "Four steps: your details, academics, documents, then choose a university. Each step is saved when you continue."}
        </p>
      </div>

      {raw.programId && !selectedProgram && !draftProgramId && (
        <p role="status" className="rounded-lg border border-line bg-white p-3 text-sm text-ink-muted dark:border-navy-700 dark:bg-navy-900">
          That program is unavailable. Choose another program below to continue.
        </p>
      )}
      {draftId && !draftProgramId && (
        <Card>
          <CardContent className="py-6 text-center text-sm text-ink-muted">
            This draft is missing its program link. Submit a new application below instead.
          </CardContent>
        </Card>
      )}

      <div className="student-workflow-grid">
      <Card id="application-form" data-student-target>
        <CardHeader>
          <CardTitle>{editExisting ? "Edit application" : draftId ? "Complete draft application" : "New application"}</CardTitle>
        </CardHeader>
        <CardContent>
          <ApplicationWizard
            personal={personal}
            education={education}
            documents={documents.map((d) => ({ id: d.id, type: d.type, status: d.status, uploadedAt: d.uploadedAt, rejectionReason: d.rejectionReason, applicationId: d.applicationId }))}
            residenceCities={residenceCities.flatMap((item) => item.city ? [{ country: item.country, city: item.city }] : [])}
            draftId={draftId}
            draftProgramId={draftProgramId}
            initialProgramId={selectedProgram?.id}
            initialProgramLabel={selectedProgram ? `${selectedProgram.university.name} — ${selectedProgram.name}` : undefined}
            editExisting={editExisting}
            applications={drafts.map((draft) => ({
              id: draft.id,
              label: `${draft.program.university.name} — ${draft.program.name}`,
            }))}
          />
        </CardContent>
      </Card>
      <aside aria-labelledby="application-guide-title" className="student-workflow-aside">
        <h2 id="application-guide-title" className="text-lg font-semibold">Application checklist</h2>
        <ol className="student-application-checklist">
          <li><strong>Personal details</strong><span>{PASSPORT_EXPIRY_MESSAGE}</span></li>
          <li><strong>Academic history</strong><span>Have your qualifications and institution names ready.</span></li>
          <li><strong>Documents</strong><span>Check your passport, transcripts, and any required test results.</span></li>
          <li><strong>Program and submission</strong><span>Confirm your program and review your application before submitting.</span></li>
        </ol>
        <div className="student-context-links">
          <Link href="/documents">My documents</Link><Link href="/my-shortlist">My shortlist</Link><Link href="/messages">Get help</Link>
        </div>
      </aside>
      </div>
    </div>
  );
}
