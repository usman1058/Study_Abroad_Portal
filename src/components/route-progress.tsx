"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";

function actionMessage(input: RequestInfo | URL, method: string) {
  const rawUrl = input instanceof Request ? input.url : input instanceof URL ? input.toString() : input;
  let path = "";
  try { path = new URL(rawUrl, window.location.href).pathname.replace(/\/+$/, "") || "/"; } catch { /* use a safe generic label */ }
  const isPost = method === "POST";

  if (path === "/api/auth/callback/credentials" || path === "/api/auth/signin/credentials") return "Signing in";
  if (path.endsWith("/api/auth/two-factor/setup")) return "Preparing authenticator setup";
  if (path.endsWith("/api/auth/two-factor/confirm")) return "Verifying your authentication code";
  if (path.endsWith("/api/auth/forgot-password")) return "Sending password reset instructions";
  if (path.endsWith("/api/auth/reset-password")) return "Updating your password";
  if (path.endsWith("/api/auth/signup")) return "Creating your account";
  if (path.endsWith("/api/auth/partner-signup")) return "Submitting your partner application";

  if (path.endsWith("/api/blog/generate")) return "Generating your article draft";
  if (path.endsWith("/api/blog/generate-image")) return "Creating your article image";
  if (path.endsWith("/api/blog/settings/test")) return "Testing the AI connection";
  if (path.endsWith("/api/blog/settings")) return "Saving AI settings";
  if (path.endsWith("/api/blog/suggestions")) return "Preparing article suggestions";
  if (path.includes("/api/blog/schedule/")) return "Scheduling blog articles";
  if (path.endsWith("/api/blog/images")) return "Uploading blog image";
  if (/\/api\/blog\/[^/]+$/.test(path) || path === "/api/blog") return isPost ? "Creating blog article" : "Saving blog article";

  if (path.includes("/api/applications/") && path.endsWith("/submit")) return "Submitting your application";
  if (path.startsWith("/api/applications")) return isPost ? "Submitting application details" : "Updating application details";
  if (path.includes("/api/short-courses/") && path.endsWith("/receipt")) return "Uploading payment receipt";
  if (path.includes("/api/short-courses/") && path.includes("/enroll")) return "Submitting course enrollment";
  if (path.startsWith("/api/short-courses")) return isPost ? "Creating short course" : "Updating short course";
  if (path.startsWith("/api/scholarships")) return isPost ? "Creating scholarship" : "Updating scholarship";
  if (path.startsWith("/api/programs")) return isPost ? "Creating program" : "Updating program";
  if (path.startsWith("/api/universities")) return isPost ? "Creating university" : "Updating university";
  if (path.startsWith("/api/transactions")) return isPost ? "Recording transaction" : "Updating transaction";
  if (path.startsWith("/api/users")) return isPost ? "Creating user account" : "Updating user account";
  if (path.startsWith("/api/invites")) return isPost ? "Creating invitation" : "Updating invitation";
  if (path.startsWith("/api/documents") || path.includes("/documents/")) return isPost ? "Uploading document" : "Updating document";
  if (path.startsWith("/api/messages")) return "Sending message";
  if (path.endsWith("/api/profile/password")) return "Changing your password";
  if (path.startsWith("/api/profile")) return "Saving your profile";
  if (path.endsWith("/api/portal-settings")) return "Saving portal settings";
  if (path.endsWith("/api/working-countries")) return "Saving working destinations";
  if (path.startsWith("/api/visitor-form")) return isPost ? "Saving visitor inquiry" : "Updating visitor inquiry";
  if (path.startsWith("/api/country-requests")) return "Updating destination request";
  return method === "DELETE" ? "Removing this item" : method === "POST" ? "Processing your request" : "Updating your information";
}

function formActionMessage(form: HTMLFormElement, event: Event) {
  const submitter = (event as SubmitEvent).submitter as HTMLElement | null;
  const explicit = submitter?.dataset.loadingLabel ?? form.dataset.loadingLabel;
  if (explicit) return explicit;
  const text = submitter?.textContent?.toLowerCase().replace(/…|\.\.\./g, "").trim() ?? "";
  if (/sign in|log in/.test(text)) return "Signing in";
  if (/verify/.test(text)) return "Verifying your information";
  if (/publish/.test(text)) return "Publishing your content";
  if (/schedule/.test(text)) return "Scheduling your content";
  if (/upload/.test(text)) return "Uploading your file";
  if (/submit/.test(text)) return "Submitting your information";
  if (/delete|remove/.test(text)) return "Removing this item";
  if (/create|add/.test(text)) return "Creating this item";
  if (/save|update|change/.test(text)) return "Saving your changes";
  return "Processing your request";
}

export function RouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [visible, setVisible] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [message, setMessage] = useState("Loading page");
  const [width, setWidth] = useState(12);
  const lastRoute = useRef(routeKey);
  const actionCount = useRef(0);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (showTimer.current) clearTimeout(showTimer.current);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (safetyTimer.current) clearTimeout(safetyTimer.current);
    setVisible(false);
    setOverlay(false);
    setWidth(12);
  }, []);

  const begin = useCallback((label: string) => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setMessage(label);
    setVisible(true);
    setWidth(38);
    if (showTimer.current) clearTimeout(showTimer.current);
    showTimer.current = setTimeout(() => setOverlay(true), 220);
    if (safetyTimer.current) clearTimeout(safetyTimer.current);
    safetyTimer.current = setTimeout(clear, 20000);
  }, [clear]);

  const finishSoon = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(clear, 450);
  }, [clear]);

  useEffect(() => {
    if (lastRoute.current !== routeKey) {
      lastRoute.current = routeKey;
      clear();
    }
  }, [routeKey, clear]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;
      let destination: URL;
      try { destination = new URL(rawHref, window.location.href); } catch { return; }
      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      begin("Loading page");
    };
    const onSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement | null;
      if (!form || form.method.toLowerCase() === "dialog") return;
      begin(formActionMessage(form, event));
    };

    // Cover client actions (uploads, saves, approvals, sends) without requiring
    // each individual button to implement its own screen-level wait state.
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      const isAction = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
      const headers = input instanceof Request ? new Headers(input.headers) : new Headers();
      if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
      const isRouteRequest = method === "GET" && headers.get("rsc") === "1" && !headers.has("next-router-prefetch");
      if (isAction || isRouteRequest) {
        actionCount.current += 1;
        begin(isAction ? actionMessage(input, method) : "Loading page");
      }
      return originalFetch(input, init).finally(() => {
        if (!isAction && !isRouteRequest) return;
        actionCount.current = Math.max(0, actionCount.current - 1);
        if (actionCount.current === 0) finishSoon();
      });
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit, true);
      window.fetch = originalFetch;
    };
  }, [begin, finishSoon]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setWidth(82), 180);
    return () => clearTimeout(timer);
  }, [visible, message]);

  if (!visible && !overlay) return null;
  return <>
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-1" aria-hidden="true">
      <div className="h-full bg-gradient-to-r from-brand-500 via-violet-400 to-indigo-500 shadow-[0_0_12px_rgba(112,76,200,.55)] transition-[width] duration-300 ease-out" style={{ width: visible ? `${width}%` : "0%" }} />
    </div>
    {overlay && <div role="status" aria-live="polite" aria-label={message} className="pointer-events-none fixed inset-0 z-[110] flex items-center justify-center bg-navy-950/20 p-4 backdrop-blur-[2px]">
      <div className="flex min-w-64 items-center gap-4 rounded-2xl border border-white/70 bg-white/95 px-5 py-4 shadow-2xl shadow-navy-950/15 dark:border-navy-700 dark:bg-navy-900/95">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200"><LoaderCircle className="h-6 w-6 animate-spin" /></span>
        <span><span className="block text-sm font-semibold text-navy-900 dark:text-white">{message}…</span><span className="mt-0.5 block text-xs text-ink-muted">This should only take a moment.</span></span>
      </div>
    </div>}
  </>;
}
