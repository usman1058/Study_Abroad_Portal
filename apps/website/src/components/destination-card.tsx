import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { catalogHref, destinationHref, type PublicDestination } from "@/lib/portal";
import styles from "../app/discovery.module.css";

export function DestinationCard({ destination }: { destination: PublicDestination }) {
  const { slug, country, image, programCount, universityCount, topFields } = destination;
  return (
    <article className={styles.destinationCard}>
      <Link href={destinationHref(slug)} className={styles.destinationImage} aria-label={`Explore ${country}`}>
        {/* Country photography is managed in the portal and may use external hosts. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image.imageUrl && <img src={image.imageUrl} alt="" loading="lazy" decoding="async" />}
        <h3>{country}</h3>
      </Link>
      <div className={styles.destinationCopy}>
        <p><strong>{programCount.toLocaleString("en")} {programCount === 1 ? "program" : "programs"}</strong> · {universityCount.toLocaleString("en")} {universityCount === 1 ? "university" : "universities"}</p>
        {topFields.length > 0 && <p className="text-sm">{topFields.slice(0, 2).map(({ field }) => field).join(" · ")}</p>}
        <div className={styles.destinationLinks}>
          <Link href={destinationHref(slug)} className={styles.textLink} aria-label={`Study guide for ${country}`}>Country guide <ArrowUpRight aria-hidden="true" /></Link>
          <Link href={catalogHref({ country })} className={`${styles.button} ${styles.primary}`} aria-label={`Browse programs in ${country}`}>Browse programs <ArrowUpRight aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  );
}
