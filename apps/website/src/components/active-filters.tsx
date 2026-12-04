import Link from "next/link";
import { X } from "lucide-react";

export function ActiveFilters({ path, values, labels = {} }: {
  path: string;
  values: Record<string, string | string[]>;
  labels?: Record<string, (value: string) => string>;
}) {
  const active = Object.entries(values).flatMap(([key, value]) => (
    (Array.isArray(value) ? value : [value]).filter(Boolean).map((entry) => ({ key, entry }))
  ));
  if (!active.length) return null;
  const params = new URLSearchParams(active.map(({ key, entry }) => [key, entry]));

  return <ul aria-label="Active filters" className="mt-4 flex flex-wrap gap-2">
    {active.map(({ key, entry }) => {
      const other = new URLSearchParams(params);
      other.delete(key, entry);
      const label = labels[key]?.(entry) ?? entry.replaceAll("_", " ");
      return <li key={`${key}:${entry}`} className="min-w-0">
        <Link href={other.size ? `${path}?${other}` : path} aria-label={`Remove filter ${label}`} className="flex min-h-11 items-center gap-2 rounded-lg bg-blue-soft px-3 text-sm font-semibold text-blue hover:underline">
          <span className="min-w-0 break-all">{label}</span><X aria-hidden className="h-4 w-4 shrink-0" />
        </Link>
      </li>;
    })}
    <li><Link href={path} className="site-nav-link underline">Clear all filters</Link></li>
  </ul>;
}
