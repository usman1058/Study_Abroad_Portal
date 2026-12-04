"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ShortlistedProgramSelect } from "@/components/shortlisted-program-select";
import { ProgramPicker } from "@/components/program-picker";
import { hasValidPassportExpiry, PASSPORT_EXPIRY_MESSAGE } from "@/lib/passport-expiry";
import { DOCUMENT_STATUS_LABELS } from "@/lib/constants";
import { UploadDocument } from "@/components/upload-document";

export type WizardPersonal = {
  userTitle?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  gender?: string | null;
  birthday?: string | Date | null;
  passportNumber?: string | null;
  passportExpiry?: string | null;
  nationality?: string | null;
  countryOfResidence?: string | null;
  cityOfResidence?: string | null;
  address?: string | null;
  motherName?: string | null;
  fatherName?: string | null;
};

export type WizardEducation = {
  level: string;
  institution: string;
  fieldOfStudy?: string;
  startYear?: string;
  endYear?: string;
  grade?: string;
};

const STEPS = ["Personal details", "Academic history", "Documents", "University & submit"] as const;

const EMPTY_EDU: WizardEducation = { level: "", institution: "", fieldOfStudy: "", startYear: "", endYear: "", grade: "" };

export function ApplicationWizard({
  personal,
  education,
  documents,
  draftId,
  draftProgramId,
  initialProgramId,
  initialProgramLabel,
  editExisting = false,
  applications = [],
}: {
  personal: WizardPersonal;
  education: WizardEducation[];
  documents: { type: string; status: string }[];
  draftId?: string;
  draftProgramId?: string;
  initialProgramId?: string;
  initialProgramLabel?: string;
  editExisting?: boolean;
  applications?: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // The wizard cannot autosave whole steps, so warn before a reload or tab close
  // once the student has typed something.
  useEffect(() => {
    if (!touched) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [touched]);

  const [pForm, setPForm] = useState<WizardPersonal>({
    ...personal,
    gender: personal.gender ?? "",
    birthday: personal.birthday ? new Date(personal.birthday).toISOString().slice(0, 10) : "",
    passportNumber: personal.passportNumber ?? "",
    passportExpiry: personal.passportExpiry ?? "",
    nationality: personal.nationality ?? "",
    countryOfResidence: personal.countryOfResidence ?? "",
    cityOfResidence: personal.cityOfResidence ?? "",
    address: personal.address ?? "",
    motherName: personal.motherName ?? "",
    fatherName: personal.fatherName ?? "",
  });

  const [eduRows, setEduRows] = useState<WizardEducation[]>(
    education.length > 0 ? education : [{ ...EMPTY_EDU }]
  );

  const [shortlistLabel, setShortlistLabel] = useState<string>();
  const [programId, setProgramId] = useState(draftProgramId ?? initialProgramId ?? "");

  const verifiedDocs = documents.filter((d) => d.status === "VERIFIED").length;

  const canNext = useMemo(() => {
    if (step === 0) {
      return Boolean(pForm.firstName && pForm.lastName && pForm.gender && pForm.birthday && pForm.passportNumber && hasValidPassportExpiry(pForm.passportExpiry));
    }
    return true;
  }, [step, pForm]);

  async function saveProfile(payload: Record<string, unknown>): Promise<boolean> {
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Could not save your details.");
      return false;
    }
    return true;
  }

  async function next() {
    setError(null);
    setBusy(true);
    try {
      if (step === 0) {
        const okSaved = await saveProfile(pForm);
        if (!okSaved) return;
      }
      if (step === 1) {
        const rows = eduRows.filter((r) => r.level.trim() && r.institution.trim());
        const okSaved = await saveProfile({ educationHistory: rows });
        if (!okSaved) return;
      }
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setError(null);
    if (!draftId && !programId) {
      setError("Select a university program first.");
      return;
    }
    setBusy(true);
    try {
      let res: Response;
      if (editExisting && draftId) {
        res = await fetch(`/api/applications/${draftId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ programId }),
        });
      } else if (draftId) {
        res = await fetch(`/api/applications/${draftId}/submit`, { method: "POST" });
      } else {
        res = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ programId, submit: true }),
        });
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Submission failed.");
        return;
      }
      router.push(editExisting ? "/my-applications?updated=1" : "/my-applications?submitted=1");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function setP<K extends keyof WizardPersonal>(k: K, v: string) {
    setTouched(true);
    setPForm((prev) => ({ ...prev, [k]: v }) as WizardPersonal);
  }
  function setEdu(i: number, k: keyof WizardEducation, v: string) {
    setTouched(true);
    setEduRows((prev) => prev.map((row, idx) => (idx === i ? { ...row, [k]: v } : row)));
  }

  return (
    <div className="rounded-xl border border-line bg-white p-5 dark:border-navy-700 dark:bg-navy-900">
      <ol className="mb-5 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined} className="flex items-center gap-1.5">
            <span
              className={
                "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold " +
                (i === step
                  ? "bg-brand-600 text-white"
                  : i < step
                    ? "bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200"
                    : "bg-canvas-subtle text-ink-muted dark:bg-navy-800 dark:text-slate-400")
              }
            >
              {i < step ? "✓" : i + 1}
            </span>
            <span className={"text-xs " + (i === step ? "font-semibold" : "text-ink-muted")}>{label}</span>
            {i < STEPS.length - 1 && <span aria-hidden="true" className="mx-1 text-slate-300">→</span>}
          </li>
        ))}
      </ol>

      <p className="mb-4 rounded-lg bg-canvas-subtle px-3 py-2 text-xs text-ink-muted dark:bg-navy-800 dark:text-slate-300">
        Each step is saved when you press <strong>Save &amp; continue</strong>. Anything typed but not saved is lost if you leave this page.
      </p>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">{error}</div>}

      {step === 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name *">
            <Input maxLength={80} value={pForm.firstName ?? ""} onChange={(e) => setP("firstName", e.target.value)} />
          </Field>
          <Field label="Last name *">
            <Input maxLength={80} value={pForm.lastName ?? ""} onChange={(e) => setP("lastName", e.target.value)} />
          </Field>
          <Field label="Gender *">
            <Select value={pForm.gender ?? ""} onChange={(e) => setP("gender", e.target.value)}>
              <option value="">Select…</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Date of birth *">
            <Input type="date" value={pForm.birthday ? new Date(pForm.birthday).toISOString().slice(0, 10) : ""} onChange={(e) => setP("birthday", e.target.value)} />
          </Field>
          <Field label="Passport number *">
            <Input maxLength={20} value={pForm.passportNumber ?? ""} onChange={(e) => setP("passportNumber", e.target.value)} placeholder="A12345678" />
          </Field>
          <Field label="Passport expiry date *" hint={PASSPORT_EXPIRY_MESSAGE}>
            <Input type="date" required value={pForm.passportExpiry ?? ""} onChange={(e) => setP("passportExpiry", e.target.value)} aria-invalid={Boolean(pForm.passportExpiry) && !hasValidPassportExpiry(pForm.passportExpiry)} />
          </Field>
          <Field label="Nationality">
            <Input maxLength={80} value={pForm.nationality ?? ""} onChange={(e) => setP("nationality", e.target.value)} />
          </Field>
          <Field label="Country of residence">
            <Input maxLength={80} value={pForm.countryOfResidence ?? ""} onChange={(e) => setP("countryOfResidence", e.target.value)} />
          </Field>
          <Field label="City of residence">
            <Input maxLength={100} value={pForm.cityOfResidence ?? ""} onChange={(e) => setP("cityOfResidence", e.target.value)} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Textarea rows={2} maxLength={300} value={pForm.address ?? ""} onChange={(e) => setP("address", e.target.value)} />
          </Field>
          <Field label="Mother&apos;s name">
            <Input maxLength={80} value={pForm.motherName ?? ""} onChange={(e) => setP("motherName", e.target.value)} />
          </Field>
          <Field label="Father&apos;s name">
            <Input maxLength={80} value={pForm.fatherName ?? ""} onChange={(e) => setP("fatherName", e.target.value)} />
          </Field>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          {eduRows.map((row, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-3 dark:border-navy-700">
              <Field label="Level">
                <Select value={row.level} onChange={(e) => setEdu(i, "level", e.target.value)}>
                  <option value="">Select…</option>
                  {["High School", "Diploma", "Foundation", "Bachelor", "Master", "Other"].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Institution *" className="sm:col-span-2">
                <Input maxLength={160} value={row.institution} onChange={(e) => setEdu(i, "institution", e.target.value)} placeholder="School / college / university" />
              </Field>
              <Field label="Field of study">
                <Input maxLength={160} value={row.fieldOfStudy ?? ""} onChange={(e) => setEdu(i, "fieldOfStudy", e.target.value)} placeholder="e.g. Computer Science" />
              </Field>
              <Field label="From year">
                <Input maxLength={9} value={row.startYear ?? ""} onChange={(e) => setEdu(i, "startYear", e.target.value)} placeholder="2019" />
              </Field>
              <Field label="To year">
                <Input maxLength={9} value={row.endYear ?? ""} onChange={(e) => setEdu(i, "endYear", e.target.value)} placeholder="2023" />
              </Field>
              <Field label="Grade / CGPA">
                <Input maxLength={60} value={row.grade ?? ""} onChange={(e) => setEdu(i, "grade", e.target.value)} placeholder="e.g. CGPA 3.4" />
              </Field>
              <div className="sm:col-span-3">
                <Button type="button" size="sm" variant="ghost" className="text-red-600" disabled={eduRows.length === 1} onClick={() => setEduRows((prev) => prev.filter((_, idx) => idx !== i))}>
                  Remove this entry
                </Button>
              </div>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setEduRows((prev) => [...prev, { ...EMPTY_EDU }])}>
            + Add education entry
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            Upload your academic documents now — passport, transcripts and English test results speed up the review. Staff will verify them after you submit.
            {draftId
              ? " Uploads here are attached to the draft you are completing."
              : " They are attached to this application as soon as you submit it."}
          </p>
          <UploadDocument
            applications={applications}
            defaultApplicationId={draftId ?? ""}
          />
          {documents.length > 0 && (
            <ul className="divide-y divide-line rounded-lg border border-line dark:divide-navy-700 dark:border-navy-700">
              {documents.map((d, i) => (
                <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span>{d.type.replace(/_/g, " ").toLowerCase()}</span>
                  <Badge tone={d.status === "VERIFIED" ? "green" : d.status === "REJECTED" ? "red" : "amber"}>
                    {DOCUMENT_STATUS_LABELS[d.status as keyof typeof DOCUMENT_STATUS_LABELS] ?? d.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-ink-muted">
            {verifiedDocs}/{documents.length} verified so far — you can continue without verification and upload more later from{" "}
            <Link href="/documents" className="font-medium text-brand-600 hover:underline">Documents</Link>.
          </p>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          {draftId && !editExisting ? (
            <div className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800 dark:bg-brand-900/30 dark:text-brand-100">
              This submission completes your saved draft application.
            </div>
          ) : (
           <div>
               <p className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-300">Choose university &amp; program *</p>
               <ShortlistedProgramSelect own value={programId} onChange={(id, label) => { setTouched(true); setProgramId(id); setShortlistLabel(label); }} />
               <ProgramPicker value={programId} onChange={(id) => { setTouched(true); setProgramId(id); setShortlistLabel(undefined); }} emptyLabel="Search and select a program…" selectedLabel={shortlistLabel ?? (programId === initialProgramId ? initialProgramLabel : undefined)} />
               <p className="mt-1 text-xs text-ink-muted">Browse the full catalogs under Programs or Scholarships before deciding.</p>
             </div>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" disabled={step === 0 || busy} onClick={() => setStep((s) => s - 1)}>
          ← Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
           <Link href="/my-applications" className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold text-ink-muted transition hover:bg-canvas-subtle hover:text-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white">
             My applications
           </Link>
           {step < STEPS.length - 1 ? (
             <Button onClick={next} disabled={!canNext || busy}>
               {busy && <Spinner size={14} className="mr-1" />} {busy ? "Saving…" : step === 0 || step === 1 ? "Save & continue" : "Continue"}
             </Button>
           ) : (
             <Button onClick={submit} disabled={busy}>
               {busy && <Spinner size={14} className="mr-1" />} {busy ? (editExisting ? "Saving…" : "Submitting…") : editExisting ? "Save changes" : draftId ? "Complete & submit draft" : "Submit application"}
             </Button>
           )}
        </div>
      </div>
    </div>
  );
}
