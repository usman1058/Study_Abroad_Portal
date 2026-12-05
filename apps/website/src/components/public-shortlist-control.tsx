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
  const [accountState, setAccountState] = useState<"checking" | "student" | "guest" | "other">("guest");
  const [onShortlist, setOnShortlist] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const encodedId = encodeURIComponent(programId);
  const signupHref = portalUrl(`/student/signup?shortlist=${encodedId}`);
  const loginNext = encodeURIComponent(`/shortlist-add?programId=${encodedId}`);
  const loginHref = portalUrl(`/student/login?next=${loginNext}`);
  const shortlistHref = portalUrl(`/shortlist-add?programId=${encodedId}`);
  const myShortlistHref = portalUrl("/my-shortlist");

  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setAccountState("checking");
    setOnShortlist(false);
    void fetch(portalUrl(`/api/public/session-status?programId=${encodedId}`), { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{ state?: string; onShortlist?: boolean }> : Promise.reject())
      .then((result) => {
        if (cancelled) return;
        const state = result.state === "student" || result.state === "other" ? result.state : "guest";
        setAccountState(state);
        setOnShortlist(state === "student" && result.onShortlist === true);
      })
      .catch(() => { if (!cancelled) setAccountState("guest"); });
    return () => { cancelled = true; };
  }, [encodedId, open]);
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
          <h2 id="shortlist-prompt-title">{accountState === "checking" ? "Checking your account" : onShortlist ? "You’re shortlisted" : "Save this program"}</h2>
          <p className={styles.programName}>{programName}</p>
          <p id="shortlist-prompt-description" className={styles.description}>
            {accountState === "checking" ? "We’re checking whether you’re signed in so we can save this to the right account." : onShortlist ? "This program is already saved in your student shortlist." : accountState === "student" ? "You’re signed in. Add this program to your shortlist to compare it later." : accountState === "other" ? "Shortlists are available from a student account. Sign in as a student to save this program." : "Create a free student account or sign in to add this course to your shortlist and compare it later."}
          </p>
          {accountState === "checking" ? <span className={styles.loading} role="status"><span aria-hidden="true" /> Checking sign-in…</span> : onShortlist ? <Link className={styles.primary} href={myShortlistHref}>Continue to my shortlist <Check aria-hidden="true" /></Link> : accountState === "student" ? <Link className={styles.primary} href={shortlistHref}>Add to my shortlist <Check aria-hidden="true" /></Link> : <>
            {accountState === "guest" && <Link className={styles.primary} href={signupHref}>Create a free account <Check aria-hidden="true" /></Link>}
            <Link className={accountState === "other" ? styles.primary : styles.secondary} href={loginHref}>{accountState === "other" ? "Sign in as a student" : "Already have an account? Sign in"}</Link>
          </>}
          {accountState !== "checking" && <p className={styles.privacy}>{onShortlist ? "Your shortlist is ready whenever you are." : accountState === "student" ? "You’ll return to your shortlist after saving." : "Your selected program will be saved to your student account."}</p>}
        </div>
      </dialog>,
      document.body,
    )}
  </>;
}
