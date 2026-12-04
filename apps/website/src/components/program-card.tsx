import Link from "next/link";
import { ArrowUpRight, Clock3, GraduationCap, MapPin, Wallet } from "lucide-react";
import { formatDuration, formatMoney, programHref, programLevelLabel, type PublicProgram } from "@/lib/portal";
import styles from "./program-card.module.css";

export function ProgramCard({ program }: { program: PublicProgram }) {
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <span className={styles.icon}><GraduationCap aria-hidden="true" /></span>
        <span className={styles.level}>{programLevelLabel(program.level)}</span>
      </div>
      {program.field && <p className={styles.field}>{program.field}</p>}
      <h3>{program.name}</h3>
      <p className={styles.university}>{program.university.name}</p>
      <p className={styles.location}><MapPin aria-hidden="true" /> {[program.university.city, program.university.country].filter(Boolean).join(", ")}</p>
      <dl className={styles.facts}>
        <div><dt><Wallet aria-hidden="true" /> Listed tuition</dt><dd>{formatMoney(program.tuitionFee)}</dd></div>
        <div><dt><Clock3 aria-hidden="true" /> Typical length</dt><dd>{formatDuration(program.courseDurationMonths)}</dd></div>
      </dl>
      <Link href={programHref(program)} aria-label={`View program: ${program.name}`} className={styles.action}>View program <ArrowUpRight aria-hidden="true" /></Link>
    </article>
  );
}
