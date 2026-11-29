"use client";

import { useEffect, useState } from "react";
import { Building2, Search, ShieldCheck, UserCog } from "lucide-react";
import type { Role } from "@/generated/prisma/client";
import { roleOptionLabel } from "@/lib/constants";
import { UserForm } from "@/components/user-form";
import { UserRoleEditor } from "@/components/user-role-editor";

type Candidate = { id: string; role: Role; firstName: string; lastName: string; email: string; companyName: string | null };
const roles: Role[] = ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"];
const inputClass = "min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950";

export function AdminCreator({ allowedRoles }: { allowedRoles: Role[] }) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const selected = candidates.find((candidate) => candidate.id === selectedId);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2 && !role) {
      setCandidates([]); setSelectedId(""); setError(""); setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true); setError(""); setSelectedId("");
      try {
        const params = new URLSearchParams();
        if (normalizedQuery) params.set("q", normalizedQuery);
        if (role) params.set("role", role);
        const response = await fetch(`/api/users/admin-candidates?${params}`, { cache: "no-store", signal: controller.signal });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error ?? "Could not find accounts.");
        setCandidates(json.data.users as Candidate[]);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not find accounts.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, role]);

  return <section aria-labelledby="admin-creator-title" className="overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-blue-50 shadow-sm dark:border-violet-900/60 dark:from-violet-950/30 dark:via-navy-900 dark:to-blue-950/30">
    <header className="flex items-start gap-3 border-b border-violet-100 p-4 dark:border-navy-700 sm:p-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-700 text-white"><ShieldCheck aria-hidden="true" className="h-5 w-5" /></span><div><h2 id="admin-creator-title" className="text-lg font-bold">Create or manage admins</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">Create a new Manager or Super Admin, or find an existing account by role, name, email, or agency and change its role. Admin access uses the Manager role; Super Admin has full control.</p></div></header>
    <div className="grid gap-4 p-4 lg:grid-cols-2 sm:p-5">
      <section className="rounded-xl border border-line bg-white p-4 dark:border-navy-700 dark:bg-navy-900"><div className="mb-3 flex items-center gap-2"><UserCog aria-hidden="true" className="h-5 w-5 text-violet-700 dark:text-violet-300" /><h3 className="font-semibold">Create a new admin</h3></div><UserForm allowedRoles={["MANAGER", "SUPER_ADMIN"]} counselors={[]} triggerLabel="Create admin account" formTitle="New admin details" /></section>
      <section className="space-y-4 rounded-xl border border-line bg-white p-4 dark:border-navy-700 dark:bg-navy-900" aria-labelledby="manage-admin-title"><div><div className="flex items-center gap-2"><Building2 aria-hidden="true" className="h-5 w-5 text-blue-700 dark:text-blue-300" /><h3 id="manage-admin-title" className="font-semibold">Manage an existing account</h3></div><p className="mt-1 text-sm text-ink-muted">Choose a role or search a person or agency. Results include existing accounts across the directory.</p></div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]"><div><label htmlFor="admin-account-search" className="mb-1.5 block text-sm font-semibold">Search account</label><div className="relative"><Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" /><input id="admin-account-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email, or agency" className={`${inputClass} pl-9`} /></div></div><div><label htmlFor="admin-account-role-filter" className="mb-1.5 block text-sm font-semibold">Filter by role</label><select id="admin-account-role-filter" value={role} onChange={(event) => setRole(event.target.value)} className={inputClass}><option value="">All roles</option>{roles.map((item) => <option key={item} value={item}>{roleOptionLabel(item)}</option>)}</select></div></div>
        {loading && <p role="status" className="text-sm text-ink-muted">Searching accounts…</p>}
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
        {!loading && !error && (query.trim().length >= 2 || role) && <div><label htmlFor="admin-account-result" className="mb-1.5 block text-sm font-semibold">Existing accounts</label><select id="admin-account-result" value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className={inputClass}><option value="">Select an account…</option>{candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.firstName} {candidate.lastName} · {roleOptionLabel(candidate.role)} · {candidate.email}{candidate.companyName ? ` · ${candidate.companyName}` : ""}</option>)}</select><p className="mt-1.5 text-xs text-ink-muted">Showing up to 50 matches. Narrow the search to find a specific account.</p></div>}
        {selected && <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/20"><div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="font-semibold">{selected.firstName} {selected.lastName}</p><p className="break-all text-sm text-ink-muted">{selected.email}</p>{selected.companyName && <p className="mt-1 text-xs text-ink-muted">{selected.companyName}</p>}</div><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold dark:bg-navy-900">{roleOptionLabel(selected.role)}</span></div>{selected.role === "SUPER_ADMIN" ? <p className="text-sm text-ink-muted">Super Admin accounts are protected from role changes.</p> : <UserRoleEditor key={selected.id} userId={selected.id} role={selected.role} allowedRoles={allowedRoles} onSaved={(nextRole) => setCandidates((current) => current.map((candidate) => candidate.id === selected.id ? { ...candidate, role: nextRole } : candidate))} />}</div>}
      </section>
    </div>
  </section>;
}
