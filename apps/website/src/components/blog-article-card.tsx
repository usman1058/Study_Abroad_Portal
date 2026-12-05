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
  return <article className={`${styles.card} ${featured ? styles.featured : ""}`}>
    {post.coverImageUrl
      ? <div className={styles.coverPhoto}><Image src={post.coverImageUrl} alt="" fill unoptimized sizes={featured ? "(max-width: 600px) 100vw, 47vw" : "(max-width: 600px) 100vw, 33vw"} /></div>
      : <div className={styles.coverArt} aria-hidden="true"><BookOpen /></div>}
    <div className={styles.cardBody}>
      <Link href={listingHref("/blog", { category: post.category }, 1, "guide-results")} className={layout.chip}>{guideTopic(post.category)}</Link>
      <h3><Link href={href}>{post.title}</Link></h3>
      {post.excerpt && <p className={`${styles.excerpt} ${featured ? "" : "line-clamp-3"}`}>{post.excerpt}</p>}
      <div className={styles.cardTail}>
        <span>{date && <time dateTime={date.toISOString()} className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" />{formatEditorialDate(date)}</time>}</span>
        <Link href={href} aria-label={`Read guide: ${post.title}`} className={layout.textLink}>Read guide <ArrowUpRight aria-hidden="true" /></Link>
      </div>
    </div>
  </article>;
}
