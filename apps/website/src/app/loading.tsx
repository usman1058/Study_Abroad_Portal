import Image from "next/image";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <div className={styles.loading} data-page-loading role="status" aria-live="polite">
      <div className={`site-container ${styles.inner}`}>
        <div className={styles.copy}>
          <Image src="/checkmyuni-logo-green.svg" width={476} height={354} alt="CheckMyUni" unoptimized className={styles.logo} />
          <p className={styles.title}>Getting your page ready.</p>
          <span className={styles.track} aria-hidden="true"><span /></span>
        </div>
        <div className={styles.preview} aria-hidden="true">
          <span className={styles.orbit} />
          <span className={styles.card}><span /><span /><span /></span>
          <span className={styles.card}><span /><span /><span /></span>
        </div>
      </div>
    </div>
  );
}
