"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { programLevelLabel } from "@/lib/constants";
import { ResponsiveFilterPanel } from "@/components/responsive-filter-panel";

export function ProgramsFilter({
  countries,
  cities,
  universities,
  levels,
}: {
  countries: { value: string; label: string }[];
  cities: { value: string; label: string }[];
  levels: string[];
  universities: { value: string; label: string }[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  // "Clear filters", the back button and shared links all change the query
  // without remounting this form, so the input must follow the URL.
  const urlQuery = params.get("q") ?? "";
  useEffect(() => setQ(urlQuery), [urlQuery]);

  function apply(next: URLSearchParams) {
    router.push(`/programs?${next.toString()}`);

  }

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    // Any filter change returns to the first page.
    next.delete("page");
    apply(next);
  }

  const hasFilters = Boolean(params.get("q") || params.get("country") || params.get("city") || params.get("universityId") || params.get("level") || params.get("sort"));

  return (
    <ResponsiveFilterPanel title="Program filters" activeCount={[params.get("q"), params.get("country"), params.get("city"), params.get("universityId"), params.get("level"), params.get("sort")].filter(Boolean).length}>
    <div className="space-y-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setParam("q", q.trim());
        }}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        role="search"
        aria-label="Filter programs"
      >
        <div className="relative sm:col-span-2">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            name="q"
            type="search"
            className="pl-9"
            maxLength={200}
            placeholder="Search program name, field…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search programs"
          />
        </div>
        <Select value={params.get("country") ?? ""} onChange={(e) => setParam("country", e.target.value)} className="sm:col-span-1" aria-label="Filter by country">
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </Select>
        <Select value={params.get("city") ?? ""} onChange={(e) => setParam("city", e.target.value)} className="sm:col-span-1" aria-label="Filter by city">
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </Select>
        <Select value={params.get("universityId") ?? ""} onChange={(e) => setParam("universityId", e.target.value)} className="sm:col-span-2" aria-label="Choose a university">
          <option value="">All universities</option>
          {universities.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
        </Select>
        <Select value={params.get("perPage") ?? "12"} onChange={(e) => setParam("perPage", e.target.value)} className="sm:col-span-1" aria-label="Programs per page">
          {[6, 12, 24, 48].map((size) => <option key={size} value={size}>{size} per page</option>)}
        </Select>
        <Select value={params.get("level") ?? ""} onChange={(e) => setParam("level", e.target.value)} aria-label="Study level"><option value="">All study levels</option>{levels.map((level) => <option key={level} value={level}>{programLevelLabel(level)}</option>)}</Select>
        <Select value={params.get("sort") ?? ""} onChange={(e) => setParam("sort", e.target.value)} aria-label="Sort programs"><option value="">Program name</option><option value="tuition">Lowest tuition</option><option value="newest">Recently added</option></Select>
        <Button type="submit" className="h-10 sm:col-span-1">
          Search
        </Button>
      </form>
      {hasFilters && (
        <button
          type="button"
          onClick={() => apply(new URLSearchParams())}
          className="inline-flex min-h-9 items-center text-sm font-medium text-brand-600 hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
    </ResponsiveFilterPanel>
  );
}
