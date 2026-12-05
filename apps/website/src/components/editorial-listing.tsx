import Link from "next/link";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { listingHref } from "@/lib/editorial";
import layout from "../app/discovery.module.css";
import styles from "../app/editorial.module.css";

export function EditorialSearch({ id, label, value, placeholder }: { id: string; label: string; value: string; placeholder: string }) {
  return <div className={styles.searchRow}>
    <div className={styles.field}><label htmlFor={id}>{label}</label><div className={styles.localSearch}><Search aria-hidden="true" /><input id={id} type="search" name="q" defaultValue={value} maxLength={100} placeholder={placeholder} /></div></div>
    <button type="submit" className={`${layout.button} ${layout.primary}`}>Search <ArrowRight aria-hidden="true" /></button>
  </div>;
}

export function EditorialFilters({ path, anchor, filters, labels = {} }: { path: string; anchor: string; filters: Record<string, string>; labels?: Record<string, (value: string) => string> }) {
  const active = Object.entries(filters).filter(([, value]) => value);
  if (!active.length) return null;
  return <ul className={styles.applied} aria-label="Active filters">
    {active.map(([key, value]) => {
      const label = labels[key]?.(value) ?? value;
      return <li key={key}><Link href={listingHref(path, { ...filters, [key]: "" }, 1, anchor)} aria-label={`Remove filter ${label}`} className={layout.chip}><span>{label}</span><X aria-hidden="true" /></Link></li>;
    })}
    <li><Link href={listingHref(path, {}, 1, anchor)} className={layout.textLink}>Clear all</Link></li>
  </ul>;
}

export function EditorialPagination({ path, anchor, filters, page, pageCount, label }: { path: string; anchor: string; filters: Record<string, string>; page: number; pageCount: number; label: string }) {
  if (pageCount <= 1) return null;
  return <nav className={layout.pagination} aria-label={label}><p>Page {page} of {pageCount}</p><div>
    {page > 1 && <Link className={layout.button} href={listingHref(path, filters, page - 1, anchor)}><ArrowLeft aria-hidden="true" /> Previous</Link>}
    {page < pageCount && <Link className={layout.button} href={listingHref(path, filters, page + 1, anchor)}>Next <ArrowRight aria-hidden="true" /></Link>}
  </div></nav>;
}
