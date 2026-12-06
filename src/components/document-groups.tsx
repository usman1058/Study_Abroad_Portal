"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search, UserRound } from "lucide-react";
import { VerifyDocument } from "@/components/verify-document";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, fullName, humanize } from "@/lib/utils";
import { DocumentThumbnail } from "@/components/document-thumbnail";

type DocumentRow = {
  id: string;
  type: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  rejectionReason: string | null;
  expiresAt: Date | null;
  uploadedAt: Date;
  verifiedBy: { firstName: string; lastName: string } | null;
  application: { program: { name: string } } | null;
};
type StudentRow = {
  id: string;
  firstName: string;
  lastName: string;
  documents: DocumentRow[];
};

export function DocumentGroups({ title, students, focusDocumentId = "" }: { title: string; students: StudentRow[]; focusDocumentId?: string }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return students.map((student) => {
      const matchesStudent = !search || `${fullName(student)} ${student.id}`.toLowerCase().includes(search);
      const documents = student.documents.filter((doc) =>
        (!focusDocumentId || doc.id === focusDocumentId) &&
        (matchesStudent || `${humanize(doc.type)} ${doc.application?.program.name ?? ""}`.toLowerCase().includes(search)),
      ).sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));
      return { ...student, documents };
    }).filter((student) => student.documents.length > 0)
      .sort((a, b) => Number(b.documents[0].status === "PENDING") - Number(a.documents[0].status === "PENDING"));
  }, [students, query, focusDocumentId]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);

  return <section className="space-y-3">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-lg font-semibold">{title}</h2><p role="status" className="text-sm text-ink-muted">{filtered.length} student group{filtered.length === 1 ? "" : "s"}</p></div>
      <div className="flex w-full gap-2 sm:max-w-md">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search students, programs, and document types</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-ink-muted" />
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search student, program, or file type" className="min-h-11 w-full rounded-lg border border-line-strong bg-white py-2 pl-9 pr-2 text-sm dark:bg-navy-900" />
        </label>
        {query && <button type="button" className="portal-secondary" onClick={() => { setQuery(""); setPage(1); }}>Clear</button>}
      </div>
    </div>
    {rows.length === 0
      ? <Card><CardContent className="py-8 text-center text-sm text-ink-muted">No student documents match your search and filters.</CardContent></Card>
      : <div className="space-y-2">
        {rows.map((student) => {
          const pending = student.documents.filter((doc) => doc.status === "PENDING").length;
          return <details key={student.id} open={Boolean(focusDocumentId) || rows.length === 1} className="group rounded-xl border border-line bg-white shadow-sm open:border-brand-300 dark:border-navy-700 dark:bg-navy-900">
            <summary className="flex min-h-16 cursor-pointer list-none flex-wrap items-center gap-3 rounded-xl bg-canvas-subtle px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-900 dark:text-brand-200"><UserRound aria-hidden="true" className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold">{fullName(student)}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{student.documents.length} document{student.documents.length === 1 ? "" : "s"}</span>
              </span>
              {pending > 0 && <Badge tone="amber">{pending} pending</Badge>}
              <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="divide-y divide-line border-t border-line px-3 sm:px-4">
              {student.documents.map((document) => {
                const href = "/api/documents/" + document.id;
                return <li key={document.id} id={`document-${document.id}`} className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] ${document.id === focusDocumentId ? "rounded-lg bg-amber-50 p-2 dark:bg-amber-900/20" : ""}`}>
                  <DocumentThumbnail href={href} label={humanize(document.type)} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{humanize(document.type)}</p>
                      <Badge tone={document.status === "VERIFIED" ? "green" : document.status === "REJECTED" ? "red" : "amber"}>{humanize(document.status)}</Badge>
                    </div>
                    <p className="mt-1 break-words text-xs text-ink-muted">{document.application?.program.name ?? "General document"} · {formatDate(document.uploadedAt)}{document.expiresAt ? ` · expires ${formatDate(document.expiresAt)}` : ""}</p>
                    {document.status === "VERIFIED" && document.verifiedBy && <p className="text-xs text-ink-muted">Approved by {fullName(document.verifiedBy)}</p>}
                    {document.rejectionReason && <p className="mt-1 break-words text-xs text-red-700 dark:text-red-300">Reason: {document.rejectionReason}</p>}
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-3 sm:justify-end">
                    <a href={href} target="_blank" rel="noreferrer" className="portal-secondary">Open file</a>
                    {document.status !== "VERIFIED" && <VerifyDocument documentId={document.id} />}
                  </div>
                </li>;
              })}
            </ul>
          </details>;
        })}
      </div>}
    {pages > 1 && <nav aria-label="Student document pages" className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm text-ink-muted">Showing {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, filtered.length)} of {filtered.length} students</span><div className="flex gap-2"><button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} className="min-h-9 rounded-lg border border-line-strong px-3 text-sm disabled:opacity-40">Previous</button><span className="self-center text-sm">Page {current} of {pages}</span><button type="button" disabled={current >= pages} onClick={() => setPage(current + 1)} className="min-h-9 rounded-lg border border-line-strong px-3 text-sm disabled:opacity-40">Next</button></div></nav>}
  </section>;
}
