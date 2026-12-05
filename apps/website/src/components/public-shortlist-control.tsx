"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Bookmark, Check, X } from "lucide-react";
import { portalUrl } from "@/lib/portal";
import styles from "./public-shortlist-control.module.css";

export function PublicShortlistControl({ programId, programName, className }: { programId: string; programName: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const encodedId = encodeURIComponent(programId);
  const signupHref = portalUrl(`/student/signup?shortlist=${encodedId}`);
  const loginNext = encodeURIComponent(`/shortlist-add?programId=${encodedId}`);
  const loginHref = portalUrl(`/student/login?next=${loginNext}`);

  useEffect(() => setReady(true), []);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open, ready]);

  return <>
    <button
      type="button"
      className={`${styles.trigger} ${className ?? ""}`}
      aria-haspopup="dialog"
      aria-label={`Add ${programName} to your shortlist`}
      onClick={() => setOpen(true)}
    >
      <Bookmark aria-hidden="true" />
      <span>Shortlist</span>
    </button>
    {ready && open && createPortal(
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="shortlist-prompt-title"
        aria-describedby="shortlist-prompt-description"
        onClose={() => setOpen(false)}
        onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}
      >
        <div className={styles.content}>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close shortlist prompt"><X aria-hidden="true" /></button>
          <span className={styles.icon}><Bookmark aria-hidden="true" /></span>
          <p className={styles.eyebrow}>Keep your options together</p>
          <h2 id="shortlist-prompt-title">Save this program</h2>
          <p className={styles.programName}>{programName}</p>
          <p id="shortlist-prompt-description" className={styles.description}>Create a free student account or sign in to add this course to your shortlist and compare it later.</p>
          <Link className={styles.primary} href={signupHref}>Create a free account <Check aria-hidden="true" /></Link>
          <Link className={styles.secondary} href={loginHref}>Already have an account? Sign in</Link>
          <p className={styles.privacy}>Your selected program will be saved to your account.</p>
        </div>
      </dialog>,
      document.body,
    )}
  </>;
}
