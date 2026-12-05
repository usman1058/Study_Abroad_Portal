import Link from "next/link";
import { ArrowUpRight, CalendarDays, GraduationCap } from "lucide-react";
import { categoryLabel, formatEditorialDate, listingHref, pastDeadline, validDate } from "@/lib/editorial";
import type { PublicScholarship } from "@/lib/portal";
import layout from "../app/discovery.module.css";
import styles from "../app/editorial.module.css";

export function scholarshipAward(s: Pick<PublicScholarship, "awardType" | "awardValue" | "awardCurrency">) {
  const amount = s.awardValue === null || s.awardValue === "" ? NaN : Number(s.awardValue);
  if (s.awardType === "FULL_TUITION") return "Full tuition award";
  if (Number.isFinite(amount) && amount > 0) {
    if (s.awardType === "PERCENTAGE") return `${amount}% tuition award`;
    if (s.awardType === "FIXED_AMOUNT" && /^[a-z]{3}$/i.test(s.awardCurrency)) return new Intl.NumberFormat("en", { style: "currency", currency: s.awardCurrency }).format(amount);
  }
  return "Confirm the award with the provider";
}

export function ScholarshipCard({ scholarship }: { scholarship: PublicScholarship }) {
  const deadline = validDate(scholarship.deadline);
  const closed = pastDeadline(deadline);
  const href = `/scholarships/${encodeURIComponent(scholarship.slug)}`;
  return <article className={`${styles.card} linked-card`}>
    <div className={styles.cardBody}>
      <span className={styles.cardLabel}><GraduationCap aria-hidden="true" />{scholarshipAward(scholarship)}</span>
      <h3><Link href={href} className="card-primary-link">{scholarship.name}</Link></h3>
      {scholarship.providerName && <p className="mt-1 text-sm font-semibold">{scholarship.providerName}</p>}
      {scholarship.description && <p className={`${styles.excerpt} line-clamp-3`}>{scholarship.description}</p>}
      <ul className={`${styles.tags} mb-3`} aria-label="Scholarship filters">
        <li><Link href={listingHref("/scholarships", { category: scholarship.category }, 1, "scholarship-results")} className={`${layout.chip} card-secondary-link`}>{categoryLabel(scholarship.category)}</Link></li>
        {scholarship.eligibleCountries.slice(0, 3).map((country) => <li key={country}><Link href={listingHref("/scholarships", { country }, 1, "scholarship-results")} className={`${layout.chip} card-secondary-link`}>{country}</Link></li>)}
        {scholarship.eligibleCountries.length > 3 && <li className="text-xs">+{scholarship.eligibleCountries.length - 3} more</li>}
      </ul>
      <div className={styles.cardTail}>
        {deadline ? <span className={`inline-flex items-center gap-1.5 ${closed ? `${styles.cardLabel} ${styles.closed}` : ""}`}><CalendarDays aria-hidden="true" />{closed ? "Deadline passed" : <time dateTime={deadline.toISOString()}>Due {formatEditorialDate(deadline)}</time>}</span> : <span>Deadline not listed</span>}
        <span className={layout.textLink} aria-hidden="true">Award details <ArrowUpRight aria-hidden="true" /></span>
      </div>
    </div>
  </article>;
}
