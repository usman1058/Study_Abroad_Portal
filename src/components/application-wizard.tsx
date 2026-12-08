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
import { ApplicationSubmittedDialog } from "@/components/application-submitted-dialog";
import { DocumentThumbnail } from "@/components/document-thumbnail";
import { citiesForCountry } from "@/lib/country-options";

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
const OPTIONAL = (label: string) => <>{label} <span className="font-normal text-ink-muted">(Optional)</span></>;
const uploadedDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export function ApplicationWizard({
  personal,
  education,
  documents,
  countryOptions,
  residenceCities = [],
  draftId,
  draftProgramId,
  initialProgramId,
  initialProgramLabel,
  editExisting = false,
}: {
  personal: WizardPersonal;
  education: WizardEducation[];
  documents: { id: string; type: string; status: string; uploadedAt?: string | Date; rejectionReason?: string | null; applicationId?: string | null }[];
  countryOptions: { code: string; name: string }[];
  residenceCities?: { country: string; city: string }[];
  draftId?: string;
  draftProgramId?: string;
  initialProgramId?: string;
  initialProgramLabel?: string;
  editExisting?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [customCity, setCustomCity] = useState(false);
  const [submittedApplicationId, setSubmittedApplicationId] = useState<string | null>(null);
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);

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

  const attachedDocuments = documents.filter((document) => draftId && document.applicationId === draftId);
  const availableDocuments = editExisting ? [] : documents.filter((document) => !document.applicationId);
  const verifiedDocs = attachedDocuments.filter((d) => d.status === "VERIFIED").length;
  const cityOptions = citiesForCountry(pForm.countryOfResidence ?? "", residenceCities);
  const cityChoice = customCity || (pForm.cityOfResidence && !cityOptions.includes(pForm.cityOfResidence)) ? "__other" : pForm.cityOfResidence ?? "";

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
        const incomplete = eduRows.some((row) => (row.level.trim() || row.institution.trim()) && (!row.level.trim() || !row.institution.trim()));
        if (incomplete) {
          setError("For each education entry, choose a study level and enter its institution, or remove the unfinished entry.");
          return;
        }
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
        res = await fetch(`/api/applications/${draftId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentIds: selectedDocuments }),
        });
      } else {
        res = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ programId, submit: true, documentIds: selectedDocuments }),
        });
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Submission failed.");
        return;
      }
      if (editExisting) {
        router.push("/my-applications?updated=1");
      } else {
        setTouched(false);
        setSubmittedApplicationId(json.data?.id ?? draftId ?? null);
      }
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
    <div className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6">
      <div className="mb-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-white to-lime-50 p-4 dark:from-emerald-950/30 dark:via-navy-900 dark:to-lime-950/20 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3"><p className="text-xs font-bold uppercase tracking-[.12em] text-brand-700 dark:text-brand-300">Step {step + 1} of {STEPS.length}</p><p className="text-xs text-ink-muted">Fields marked <strong>*</strong> are required</p></div>
      <ol className="flex flex-wrap gap-2">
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
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/80 dark:bg-navy-800"><div className="h-full rounded-full bg-brand-600 transition-[width] duration-300" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      </div>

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
          <Field label={OPTIONAL("Nationality")} hint="Choose the country that issued your nationality.">
            <Select value={pForm.nationality ?? ""} onChange={(e) => setP("nationality", e.target.value)}>
              <option value="">Choose a country</option>
              {countryOptions.map(({ code, name }) => <option key={code} value={name}>{name}</option>)}
              {pForm.nationality && !countryOptions.some(({ name }) => name === pForm.nationality) && <option value={pForm.nationality}>{pForm.nationality}</option>}
            </Select>
          </Field>
          <Field label={OPTIONAL("Country of residence")}>
            <Select value={pForm.countryOfResidence ?? ""} onChange={(e) => { setP("countryOfResidence", e.target.value); setP("cityOfResidence", ""); setCustomCity(false); }}>
              <option value="">Choose a country</option>
              {countryOptions.map(({ code, name }) => <option key={code} value={name}>{name}</option>)}
              {pForm.countryOfResidence && !countryOptions.some(({ name }) => name === pForm.countryOfResidence) && <option value={pForm.countryOfResidence}>{pForm.countryOfResidence}</option>}
            </Select>
          </Field>
          <Field label={OPTIONAL("City of residence")} hint="Choose a city for your selected country, or enter another city.">
            <Select value={cityChoice} disabled={!pForm.countryOfResidence} onChange={(e) => { const value = e.target.value; setCustomCity(value === "__other"); setP("cityOfResidence", value === "__other" ? "" : value); }}>
              <option value="">{pForm.countryOfResidence ? "Choose a city" : "Choose a country first"}</option>
              {cityOptions.map((city) => <option key={city} value={city}>{city}</option>)}
              <option value="__other">My city isn’t listed</option>
            </Select>
            {cityChoice === "__other" && <Input className="mt-2" maxLength={100} value={pForm.cityOfResidence ?? ""} onChange={(e) => setP("cityOfResidence", e.target.value)} placeholder="Enter your city" aria-label="Enter your city of residence" />}
          </Field>
          <Field label={OPTIONAL("Home address")} className="sm:col-span-2">
            <Textarea rows={2} maxLength={300} value={pForm.address ?? ""} onChange={(e) => setP("address", e.target.value)} />
          </Field>
          <Field label={OPTIONAL("Mother’s name")}>
            <Input maxLength={80} value={pForm.motherName ?? ""} onChange={(e) => setP("motherName", e.target.value)} />
          </Field>
          <Field label={OPTIONAL("Father’s name")}>
            <Input maxLength={80} value={pForm.fatherName ?? ""} onChange={(e) => setP("fatherName", e.target.value)} />
          </Field>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-gradient-to-r from-emerald-50 to-white p-4 dark:from-emerald-950/30 dark:to-navy-900"><p className="font-semibold">Your education journey</p><p className="mt-1 text-sm text-ink-muted">Education history is optional for now. Add your latest qualification to help the admissions team review your fit, or continue and provide it later.</p></div>
          {eduRows.map((row, i) => (
            <fieldset key={i} className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-3 dark:border-navy-700 dark:bg-navy-900/60">
              <legend className="px-2 text-sm font-semibold">Qualification {i + 1}</legend>
              <Field label={i === 0 ? "Study level *" : "Study level (required for this entry)"}>
                <Select value={row.level} onChange={(e) => setEdu(i, "level", e.target.value)}>
                  <option value="">Select…</option>
                  {["High School", "Diploma", "Foundation", "Bachelor", "Master", "Other"].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label={i === 0 ? "School or institution *" : "School or institution (required for this entry)"} className="sm:col-span-2">
                <Input maxLength={160} value={row.institution} onChange={(e) => setEdu(i, "institution", e.target.value)} placeholder="School / college / university" />
              </Field>
              <Field label={OPTIONAL("Field of study")}>
                <Input maxLength={160} value={row.fieldOfStudy ?? ""} onChange={(e) => setEdu(i, "fieldOfStudy", e.target.value)} placeholder="e.g. Computer Science" />
              </Field>
              <Field label={OPTIONAL("From year")}>
                <Input maxLength={9} value={row.startYear ?? ""} onChange={(e) => setEdu(i, "startYear", e.target.value)} placeholder="2019" />
              </Field>
              <Field label={OPTIONAL("To year")}>
                <Input maxLength={9} value={row.endYear ?? ""} onChange={(e) => setEdu(i, "endYear", e.target.value)} placeholder="2023" />
              </Field>
              <Field label={OPTIONAL("Grade / CGPA")}>
                <Input maxLength={60} value={row.grade ?? ""} onChange={(e) => setEdu(i, "grade", e.target.value)} placeholder="e.g. CGPA 3.4" />
              </Field>
              <div className="sm:col-span-3">
                <Button type="button" size="sm" variant="ghost" className="text-red-600" disabled={eduRows.length === 1} onClick={() => { setTouched(true); setEduRows((prev) => prev.filter((_, idx) => idx !== i)); }}>
                  Remove this entry
                </Button>
              </div>
            </fieldset>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => { setTouched(true); setEduRows((prev) => [...prev, { ...EMPTY_EDU }]); }}>
            + Add education entry
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-canvas-subtle p-4"><div><p className="font-semibold">Application documents</p><p className="mt-1 text-sm text-ink-muted">Upload new files or choose general documents to include. Files linked to other applications stay with those applications.</p></div>{attachedDocuments.length > 0 && <Badge tone={verifiedDocs === attachedDocuments.length ? "green" : "amber"}>{verifiedDocs}/{attachedDocuments.length} verified</Badge>}</div>
          <div className="rounded-2xl border border-dashed border-brand-300 bg-canvas-subtle/50 p-4 dark:border-brand-700 dark:bg-navy-800/30 sm:p-5">
          <p className="mb-4 text-sm text-ink-muted">
            You can submit without every file and add or replace documents later from your application details.
            {draftId
              ? " New uploads are attached to this application."
              : " New uploads are selected for this application when there is room. Additional uploads stay in Documents until you select them."}
          </p>
          <UploadDocument
            applications={[]}
            defaultApplicationId={draftId ?? ""}
            lockApplication
            onUploaded={draftId ? undefined : (id) => setSelectedDocuments((current) => current.length < 30 ? [...current, id] : current)}
          />
          </div>
          {availableDocuments.length > 0 && <fieldset className="rounded-xl border border-line p-4">
            <legend className="px-2 font-semibold">Include existing documents</legend>
            <p className="mb-2 text-sm text-ink-muted">Selected files will move to this application when you submit.</p>
            <p role="status" className="mb-2 text-sm font-medium text-ink-muted">{selectedDocuments.length} of 30 files selected</p>
            {availableDocuments.map((document) => (
              <label key={document.id} className="flex min-h-11 items-center gap-3 border-b border-line py-2 last:border-b-0">
                <input type="checkbox" checked={selectedDocuments.includes(document.id)}
                  disabled={selectedDocuments.length >= 30 && !selectedDocuments.includes(document.id)}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setTouched(true);
                    setSelectedDocuments((current) => checked ? [...current, document.id] : current.filter((id) => id !== document.id));
                  }} />
                <span className="text-sm">{document.type.replace(/_/g, " ").toLowerCase()} {document.uploadedAt && <span className="text-ink-muted"> · {uploadedDate.format(new Date(document.uploadedAt))}</span>}</span>
              </label>
            ))}
          </fieldset>}
          {attachedDocuments.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white dark:divide-navy-700 dark:border-navy-700 dark:bg-navy-900">
              {attachedDocuments.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                  <DocumentThumbnail href={`/api/documents/${d.id}`} label={d.type.replace(/_/g, " ").toLowerCase()} />
                  <div className="min-w-0 flex-1"><p className="font-semibold">{d.type.replace(/_/g, " ").toLowerCase()}</p>{d.uploadedAt && <p className="text-xs text-ink-muted">Added {uploadedDate.format(new Date(d.uploadedAt))}</p>}{d.rejectionReason && <p className="mt-1 text-sm text-red-700 dark:text-red-300">Update needed: {d.rejectionReason}</p>}</div>
                  <Badge tone={d.status === "VERIFIED" ? "green" : d.status === "REJECTED" ? "red" : "amber"}>
                    {DOCUMENT_STATUS_LABELS[d.status as keyof typeof DOCUMENT_STATUS_LABELS] ?? d.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-ink-muted">
            Files stay private to your account and application. You can review or replace them later from{" "}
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
           <div className="space-y-4">
               <div className="rounded-xl border border-line bg-gradient-to-r from-emerald-50 to-white p-4 dark:from-emerald-950/30 dark:to-navy-900"><p className="font-semibold">Choose where you want to study</p><p className="mt-1 text-sm text-ink-muted">Pick a course from your shortlist or search the full program catalog. You can only submit one application per program.</p></div>
               <div className="rounded-2xl border border-line p-4 dark:border-navy-700"><p className="mb-1.5 block text-sm font-semibold text-navy-900 dark:text-slate-300">Choose from your shortlist <span className="font-normal text-ink-muted">(Optional)</span></p>
               <ShortlistedProgramSelect own value={programId} onChange={(id, label) => { setTouched(true); setProgramId(id); setShortlistLabel(label); }} />
               </div>
               <div className="rounded-2xl border border-line p-4 dark:border-navy-700"><p className="mb-1.5 block text-sm font-semibold text-navy-900 dark:text-slate-300">Search all university programs *</p>
               <ProgramPicker value={programId} onChange={(id) => { setTouched(true); setProgramId(id); setShortlistLabel(undefined); }} emptyLabel="Search and select a program…" selectedLabel={shortlistLabel ?? (programId === initialProgramId ? initialProgramLabel : undefined)} />
               </div>
               {programId && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">Program selected. Review your details, then submit when you’re ready.</p>}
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
      <ApplicationSubmittedDialog applicationId={submittedApplicationId} onClose={() => router.replace("/my-applications")} />
    </div>
  );
}
