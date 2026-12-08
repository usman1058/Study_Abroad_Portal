import { AdPlacementUnit } from "@/components/ad-placement-unit";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Compass } from "lucide-react";
import { DestinationCard } from "@/components/destination-card";
import { pageMetadata } from "@/lib/seo";
import { getDestinations, getPublicAdPlacements } from "@/lib/portal";
import { RevealMotion } from "@/components/reveal-motion";
import editorial from "../editorial.module.css";
import styles from "../discovery.module.css";

export const metadata = pageMetadata({ title: "Study abroad destinations", description: "Compare countries, universities and courses in the CheckMyUni study abroad catalog.", path: "/destinations" });

export default async function DestinationsPage() {
  const [catalog, ads] = await Promise.all([getDestinations(), getPublicAdPlacements()]);
  const destinations = catalog.destinations.filter(({ programCount }) => programCount > 0);
  return (
    <div className={`${styles.page} ${editorial.motion}`}>
      <RevealMotion type="editorial" />
      <section className={styles.hero}>
        <div className={`site-container ${styles.heroGrid} ${editorial.entrance}`}>
          <div>
            <p className={styles.kicker}>Study abroad destinations</p>
            <h1 className={styles.title}>Where will <em>you study?</em></h1>
            <p className={styles.lead}>Compare destinations by their universities and available programs, then explore the courses that fit your plans.</p>
            <div className={styles.actions}>
              {destinations.length > 0 && <a href="#destination-list" className={`${styles.button} ${styles.primary}`}>Explore destinations <ArrowDown aria-hidden="true" /></a>}
              <Link href="/applications" className={styles.textLink}>View all study programs <ArrowUpRight aria-hidden="true" /></Link>
            </div>
          </div>
          <div className={styles.directoryArt} aria-hidden="true"><Compass /></div>
        </div>
      </section>
      <section id="destination-list" className={styles.section} aria-labelledby="destination-listing">
        <div className="site-container">
          {destinations.length ? <>
            <div className={styles.sectionHead} data-editorial-reveal><div><h2 id="destination-listing" className={styles.heading}>Explore by country</h2><p>{destinations.length} {destinations.length === 1 ? "destination" : "destinations"} with available programs</p></div></div>
            <div className={styles.grid}>{destinations.map((destination) => <DestinationCard key={destination.slug} destination={destination} />)}</div>
            <AdPlacementUnit placement={ads.placements.find(({ key }) => key === "destination.list.inline")} />
          </> : <div className={`${styles.panel} ${styles.balanced}`} role="status" data-editorial-reveal>
            <h2 id="destination-listing">{catalog.available ? "No destinations have programs yet" : "Destinations are temporarily unavailable"}</h2>
            <p>Browse the program catalog or contact an advisor for help planning your next step.</p>
            <div className={`${styles.actions} justify-center`}><Link href="/applications" className={`${styles.button} ${styles.primary}`}>Browse study programs</Link><Link href="/contact" className={styles.button}>Talk to an advisor</Link></div>
          </div>}
        </div>
      </section>
    </div>
  );
}
