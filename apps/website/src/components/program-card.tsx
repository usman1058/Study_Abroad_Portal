import Link from "next/link";
import { ArrowUpRight, Clock3, GraduationCap, MapPin, Wallet } from "lucide-react";
import { PublicShortlistControl } from "@/components/public-shortlist-control";
import { catalogHref, formatDuration, formatMoney, programHref, programLevelLabel, type PublicProgram } from "@/lib/portal";
import styles from "./program-card.module.css";

export function ProgramCard({ program, countryFilter = "" }: { program: PublicProgram; countryFilter?: string }) {
  const { name: university, country, city } = program.university;
  const tags = [...new Set(program.tags?.filter((tag) => tag.trim()))].slice(0, 2);
  return (
    <article className={`${styles.card} linked-card`} data-editorial-reveal>
      <div className={styles.top}>
        <span className={styles.icon}><GraduationCap aria-hidden="true" /></span>
        {program.level && <Link href={catalogHref({ country: countryFilter, level: program.level })} className={`${styles.level} card-secondary-link`}>{programLevelLabel(program.level)}</Link>}
      </div>
      {program.field && <p className={styles.field}><Link href={catalogHref({ country: countryFilter, field: program.field })} className="card-secondary-link">{program.field}</Link></p>}
      <h3><Link href={programHref(program)} className="card-primary-link">{program.name}</Link></h3>
      <p className={styles.university}><Link href={catalogHref({ country, university })} className="card-secondary-link">{university}</Link></p>
      {country && <p className={styles.location}><MapPin aria-hidden="true" /><Link href={catalogHref({ country })} className="card-secondary-link">{[city, country].filter(Boolean).join(", ")}</Link></p>}
      {tags.length > 0 && <ul className={styles.tags} aria-label="Program tags">{tags.map((tag) => <li key={tag}><Link href={catalogHref({ country: countryFilter, tag })} className={`${styles.level} card-secondary-link`}>{tag}</Link></li>)}</ul>}
      <dl className={styles.facts}>
        <div><dt><Wallet aria-hidden="true" /> Listed tuition</dt><dd>{formatMoney(program.tuitionFee)}</dd></div>
        <div><dt><Clock3 aria-hidden="true" /> Typical length</dt><dd>{formatDuration(program.courseDurationMonths)}</dd></div>
      </dl>
      <div className={styles.actions}><span aria-hidden="true" className={styles.action}>View program <ArrowUpRight aria-hidden="true" /></span><PublicShortlistControl programId={program.id} programName={program.name} /></div>
    </article>
  );
}
