import Link from "next/link";
import styles from "../../discovery.module.css";

export default function ScholarshipNotFound() {
  return <div className={styles.page}><section className={`site-container ${styles.section}`}><h1 className={styles.detailTitle}>We couldn’t find that scholarship</h1><p className={styles.lead}>Browse the catalog for current awards or ask an advisor about funding.</p><div className={styles.actions}><Link href="/scholarships" className={`${styles.button} ${styles.primary}`}>Browse scholarships</Link><Link href="/contact" className={styles.button}>Ask an advisor</Link></div></section></div>;
}
