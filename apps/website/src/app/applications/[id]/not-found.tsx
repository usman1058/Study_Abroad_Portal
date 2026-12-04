import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "../../discovery.module.css";

export default function ProgramNotFound() {
  return <div className={styles.page}><section className={`site-container ${styles.section}`}><h1 className={styles.detailTitle}>We couldn’t find that program</h1><p className={styles.lead}>Browse the catalog for current listings or ask an advisor to help you find a program.</p><div className={styles.actions}><Link href="/applications" className={`${styles.button} ${styles.primary}`}><ArrowLeft aria-hidden="true" /> Browse programs</Link><Link href="/contact" className={styles.button}>Talk to an advisor</Link></div></section></div>;
}
