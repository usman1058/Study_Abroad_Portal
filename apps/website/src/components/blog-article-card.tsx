import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, CalendarDays } from "lucide-react";
import { formatEditorialDate, guideTopic, listingHref, validDate } from "@/lib/editorial";
import type { PublicBlogCard } from "@/lib/portal";
import layout from "../app/discovery.module.css";
import styles from "../app/editorial.module.css";

export function BlogArticleCard({ post, featured = false }: { post: PublicBlogCard; featured?: boolean }) {
  const date = validDate(post.publishedAt);
  const href = `/blog/${encodeURIComponent(post.slug)}`;
  return <article className={`${styles.card} ${featured ? styles.featured : ""} linked-card`}>
    {post.coverImageUrl
      ? <div className={styles.coverPhoto}><Image src={post.coverImageUrl} alt="" fill unoptimized sizes={featured ? "(max-width: 600px) 100vw, 47vw" : "(max-width: 600px) 100vw, 33vw"} /></div>
      : <div className={styles.coverArt} aria-hidden="true"><BookOpen /></div>}
    <div className={styles.cardBody}>
      <Link href={listingHref("/blog", { category: post.category }, 1, "guide-results")} className={`${layout.chip} card-secondary-link`}>{guideTopic(post.category)}</Link>
      <h3><Link href={href} className="card-primary-link">{post.title}</Link></h3>
      {post.excerpt && <p className={`${styles.excerpt} ${featured ? "" : "line-clamp-3"}`}>{post.excerpt}</p>}
      {post.tags.length > 0 && <ul className={`${styles.tags} mb-3`} aria-label="Guide tags">{post.tags.slice(0, 2).map((tag) => <li key={tag}><Link href={listingHref("/blog", { tag }, 1, "guide-results")} className={`${layout.chip} card-secondary-link`}>{tag}</Link></li>)}</ul>}
      <div className={styles.cardTail}>
        <span>{date && <time dateTime={date.toISOString()} className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" />{formatEditorialDate(date)}</time>}</span>
        <span className={layout.textLink} aria-hidden="true">Read guide <ArrowUpRight aria-hidden="true" /></span>
      </div>
    </div>
  </article>;
}
