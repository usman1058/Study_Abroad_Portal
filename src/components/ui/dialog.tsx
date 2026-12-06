"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";

export function Dialog({ open, onClose, title, children, wide = false, dismissible = true, focusCancel = false, celebration = false }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  dismissible?: boolean;
  focusCancel?: boolean;
  celebration?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(nextOpen) => { if (!nextOpen && dismissible) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="portal-scrim fixed inset-0 z-[80] bg-navy-950/55" />
        <DialogPrimitive.Content
          ref={content}
          aria-describedby={undefined}
          className={`portal-dialog fixed inset-x-4 top-1/2 z-[81] mx-auto max-h-[90dvh] w-auto -translate-y-1/2 overflow-y-auto border border-line shadow-xl outline-none dark:border-navy-700 dark:bg-navy-900 ${celebration ? "max-w-md rounded-3xl bg-[#f8f6ee]" : `rounded-xl bg-white ${wide ? "max-w-4xl" : "max-w-2xl"}`}`}
          onOpenAutoFocus={(event) => {
            previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            const cancel = focusCancel ? content.current?.querySelector<HTMLElement>("[data-dialog-cancel]") : null;
            if (cancel) { event.preventDefault(); cancel.focus(); }
          }}
          onCloseAutoFocus={(event) => {
            if (previousFocus.current?.isConnected) { event.preventDefault(); previousFocus.current.focus(); }
          }}
        >
          <div className={celebration ? "absolute top-3 right-3 z-10" : "sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-4 dark:border-navy-700 dark:bg-navy-900"}>
            <DialogPrimitive.Title className={celebration ? "sr-only" : "font-display text-lg font-semibold text-navy-900 dark:text-white"}>{title}</DialogPrimitive.Title>
            {dismissible && <DialogPrimitive.Close className={celebration ? "grid size-11 place-items-center rounded-full border border-line bg-white text-ink-muted hover:bg-brand-50 dark:bg-navy-800" : "min-h-11 rounded-lg p-2 text-ink-muted hover:bg-canvas-subtle dark:hover:bg-navy-800"} aria-label="Close"><X className="h-5 w-5" /></DialogPrimitive.Close>}
          </div>
          <div className="p-6">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
