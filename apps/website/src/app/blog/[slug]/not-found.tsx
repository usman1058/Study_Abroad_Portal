import Link from "next/link";
import styles from "../../discovery.module.css";

export default function GuideNotFound() {
  return <div className={styles.page}><section className={`site-container ${styles.section}`}><h1 className={styles.detailTitle}>We couldn’t find that guide</h1><p className={styles.lead}>Browse the journal for current study abroad guides.</p><Link href="/blog" className={`${styles.button} ${styles.primary} mt-5`}>Browse guides</Link></section></div>;
}
