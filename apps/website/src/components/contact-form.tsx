"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, ChevronDown, LoaderCircle } from "lucide-react";
import { enquiryFieldErrors, enquirySchema, messageLimit, type ContactErrors, type ContactField } from "@/lib/contact";
import layout from "../app/discovery.module.css";
import styles from "../app/support.module.css";

export function ContactForm() {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ContactErrors>({});
  const [length, setLength] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const pending = useRef(false);
  const lastAttempt = useRef<{ serialized: string; id: string } | null>(null);
  const focusOnReset = useRef(false);
  const success = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);

  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (submitted) success.current?.focus();
    else if (focusOnReset.current) {
      focusOnReset.current = false;
      document.getElementById("contact-name")?.focus();
    }
  }, [submitted]);

  function focusIssue(errors: ContactErrors) {
    const first = Object.entries(errors).find(([, message]) => Boolean(message));
    window.requestAnimationFrame(() => {
      const field = first && document.getElementById(`contact-${first[0]}`);
      const details = field && field.closest("details");
      if (details) details.open = true;
      if (field) field.focus();
      else summary.current?.focus();
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    setError("");
    setFieldErrors({});
    const validation = enquirySchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!validation.success) {
      const errors = enquiryFieldErrors(validation.error);
      setFieldErrors(errors);
      setError("Check the highlighted fields and try again.");
      focusIssue(errors);
      return;
    }

    const serialized = JSON.stringify(validation.data);
    if (lastAttempt.current?.serialized !== serialized) lastAttempt.current = { serialized, id: crypto.randomUUID() };
    pending.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...validation.data, submissionId: lastAttempt.current.id }),
        signal: AbortSignal.timeout(15_000),
      });
      const result = await response.json().catch(() => null) as { success?: boolean; error?: string; fields?: ContactErrors } | null;
      if (!response.ok || result?.success !== true) {
        setError(result?.error || "We couldn’t confirm your enquiry was sent. Your details are still here if you’d like to try again.");
        const errors = result?.fields ?? {};
        setFieldErrors(errors);
        focusIssue(errors);
        return;
      }
      lastAttempt.current = null;
      setLength(0);
      setSubmitted(true);
    } catch {
      setError("We couldn’t confirm your enquiry was sent. Your details are still here if you’d like to try again.");
      focusIssue({});
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function fieldProps(name: ContactField, hint?: string) {
    const hasError = Boolean(fieldErrors[name]);
    return {
      id: `contact-${name}`, name,
      "aria-invalid": hasError || undefined,
      "aria-describedby": [hint, hasError && `contact-${name}-error`].filter(Boolean).join(" ") || undefined,
      onChange: () => {
        if (hasError) setFieldErrors((previous) => ({ ...previous, [name]: undefined }));
      },
    };
  }

  function fieldError(name: ContactField) {
    return fieldErrors[name] && <p className={styles.fieldError} id={`contact-${name}-error`}>{fieldErrors[name]}</p>;
  }

  if (submitted) return <div role="status" className={styles.success}>
    <span className={styles.iconTile}><CheckCircle2 aria-hidden="true" /></span>
    <h3 tabIndex={-1} ref={success}>Your enquiry is with our team.</h3>
    <p>An advisor will follow up using the contact details you provided.</p>
    <button type="button" className={layout.textLink} onClick={() => { focusOnReset.current = true; setSubmitted(false); }}>Send another enquiry</button>
  </div>;

  const required = <span aria-hidden="true" className={styles.required}> *</span>;
  return <form className={styles.contactForm} action="/api/contact" method="post" noValidate onSubmit={submit} aria-busy={busy} aria-labelledby="contact-form-heading">
    <div className={styles.honeypot} aria-hidden="true"><label htmlFor="contact-website">Leave this field empty</label><input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" maxLength={200} /></div>
    {error && <p role="alert" tabIndex={-1} ref={summary} className={styles.error}>{error}</p>}
    <div className={styles.fields}>
      <div className={styles.field}><label htmlFor="contact-name">Your name{required}</label><input {...fieldProps("name")} autoComplete="name" maxLength={120} required />{fieldError("name")}</div>
      <div className={styles.field}><label htmlFor="contact-email">Email address{required}</label><input {...fieldProps("email")} type="email" autoComplete="email" maxLength={254} required />{fieldError("email")}</div>
      <div className={`${styles.field} ${styles.fullField}`}><label htmlFor="contact-phone">Phone number{required}</label><input {...fieldProps("phone", "contact-phone-help")} type="tel" autoComplete="tel" maxLength={30} required /><p className={styles.fieldHelp} id="contact-phone-help">Include the country code so we can reach you.</p>{fieldError("phone")}</div>
      <div className={`${styles.field} ${styles.fullField}`}>
        <label htmlFor="contact-notes">How can we help?{required}</label>
        <textarea {...fieldProps("notes", "contact-message-help")} maxLength={messageLimit} required placeholder="Tell us about your plans or questions." onInput={(event) => setLength(event.currentTarget.value.length)} />
        <div className={`${styles.fieldHelp} ${styles.messageInfo}`}><p id="contact-message-help">Leave passport and identity numbers out of this message.</p><span className={styles.counter} aria-label={`${length} of ${messageLimit} characters`}>{length} / {messageLimit.toLocaleString("en")}</span></div>
        {fieldError("notes")}
      </div>
    </div>
    <details className={styles.optionalDetails}>
      <summary>Study preferences (optional) <ChevronDown aria-hidden="true" /></summary>
      <div className={styles.fields}>
        <div className={styles.field}><label htmlFor="contact-countryOfInterest">Where would you like to study?</label><input {...fieldProps("countryOfInterest")} maxLength={120} placeholder="Country or destination" />{fieldError("countryOfInterest")}</div>
        <div className={styles.field}><label htmlFor="contact-courseOfInterest">What would you like to study?</label><input {...fieldProps("courseOfInterest")} maxLength={120} placeholder="Subject, program, or study level" />{fieldError("courseOfInterest")}</div>
      </div>
    </details>
    <p className={styles.formNote}>We use your contact details to respond to this enquiry. Read our <Link href="/privacy">privacy notice</Link>.</p>
    <button className={`${layout.button} ${layout.primary} ${styles.formSubmit}`} type="submit" disabled={!ready || busy}>
      {busy ? <>Sending… <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" /></> : <>Send enquiry <ArrowRight aria-hidden="true" /></>}
    </button>
  </form>;
}
