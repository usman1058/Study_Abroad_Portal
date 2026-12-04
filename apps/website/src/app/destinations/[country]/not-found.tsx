import Link from "next/link";
import styles from "../../discovery.module.css";

export default function DestinationNotFound() {
  return <div className={styles.page}><section className={`site-container ${styles.section}`}><h1 className={styles.detailTitle}>We couldn’t find that destination</h1><p className={styles.lead}>Explore the countries currently listed in the CheckMyUni catalog.</p><div className={styles.actions}><Link href="/destinations" className={`${styles.button} ${styles.primary}`}>All destinations</Link><Link href="/applications" className={styles.button}>Browse programs</Link></div></section></div>;
}
