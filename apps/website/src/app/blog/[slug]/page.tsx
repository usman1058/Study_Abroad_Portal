import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, CalendarDays, ChevronDown, Clock3 } from "lucide-react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { ArticleProgress } from "@/components/article-progress";
import { BlogArticleCard } from "@/components/blog-article-card";
import { RevealMotion } from "@/components/reveal-motion";
import { getArticleIndex, MarkdownArticle } from "@/components/markdown-article";
import { formatEditorialDate, guideTopic, listingHref, validDate } from "@/lib/editorial";
import { catalogHref, getBlogPost, getPublicAdPlacements, portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import layout from "../../discovery.module.css";
import styles from "../../editorial.module.css";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getBlogPost(slug);
  if (result.status !== "found") return pageMetadata({ title: result.status === "unavailable" ? "Guide temporarily unavailable" : "Guide not found", description: "Explore study abroad guides from CheckMyUni.", path: `/blog/${encodeURIComponent(slug)}`, noIndex: true });
  const post = result.value;
  return pageMetadata({ title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt, path: `/blog/${encodeURIComponent(post.slug)}`, keywords: post.tags });
}

function Contents({ headings }: { headings: ReturnType<typeof getArticleIndex>["headings"] }) {
  return <nav aria-label="Guide sections"><ol className={styles.contentsList}>
    {headings.map(({ id, title, depth }) => <li key={id} data-depth={depth}><a href={`#${id}`}>{title}</a></li>)}
  </ol></nav>;
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [result, ads] = await Promise.all([getBlogPost(slug), getPublicAdPlacements()]);
  if (result.status === "unavailable") return <div className={layout.page}><section className={`site-container ${layout.section}`}><h1 className={layout.detailTitle}>Guide temporarily unavailable</h1><p className={layout.lead}>Try again shortly or browse the other study abroad guides.</p><Link href="/blog" className={`${layout.button} ${layout.primary} mt-5`}>Browse guides</Link></section></div>;
  if (result.status !== "found") notFound();

  const post = result.value;
  const ad = (slot: string) => ads.placements.find(({ key }) => key === `blog.detail.${slot}`);
  const sidebarAd = ad("sidebar");
  const legacyBlogSlot = ads.configuredKeys.includes("blog.detail.inline") ? undefined : process.env.NEXT_PUBLIC_ADSENSE_BLOG_SLOT;
  const date = validDate(post.publishedAt);
  const { headings, readingTime } = getArticleIndex(post.contentMarkdown);
  const programKey = post.program?.slug || post.program?.id;
  const related = post.scholarship ? { title: post.scholarship.name, href: `/scholarships/${encodeURIComponent(post.scholarship.slug)}`, action: "View scholarship and how to apply" }
    : post.program ? { title: post.program.name, href: programKey ? `/applications/${encodeURIComponent(programKey)}` : catalogHref({ q: post.program.name }), action: "View study program" }
    : post.shortCourse ? { title: post.shortCourse.title, href: portalUrl(`/short-courses/${encodeURIComponent(post.shortCourse.id)}`), action: "View short course in the portal" }
    : post.category === "SCHOLARSHIP" ? { title: "Explore study abroad funding", href: "/scholarships", action: "Browse scholarships" }
    : post.category === "PROGRAM" ? { title: "Find a program that fits your plans", href: "/applications", action: "Browse study programs" }
    : { title: "Prepare for your application", href: "/how-it-works", action: "See how applications work" };
  const hasContents = headings.length > 0 || Boolean(sidebarAd?.enabled);

  return <article className={`${layout.page} ${styles.motion}`} aria-labelledby="guide-title">
    <RevealMotion key={`motion:${post.slug}`} type="editorial" />
    <ArticleProgress key={`progress:${post.slug}`} />
    <header className={layout.hero}>
      <div className={`site-container ${styles.entrance}`}>
        <Link href="/blog" className={layout.back}><ArrowLeft aria-hidden="true" /> All guides</Link>
        <div className={styles.detailHero}>
          <Link href={listingHref("/blog", { category: post.category }, 1, "guide-results")} className={layout.chip}>{guideTopic(post.category)}</Link>
          <h1 className={layout.detailTitle} id="guide-title">{post.title}</h1>
          {post.excerpt && <p className={layout.lead}>{post.excerpt}</p>}
          <div className={styles.metadata}>
            <span><strong>{post.authorName?.trim() || "CheckMyUni Editorial Team"}</strong></span>
            {date && <span><CalendarDays aria-hidden="true" /><time dateTime={date.toISOString()}>{formatEditorialDate(date, "long")}</time></span>}
            <span><Clock3 aria-hidden="true" />{readingTime} min read</span>
          </div>
        </div>
      </div>
    </header>
    {post.coverImageUrl && <div className="site-container"><figure className={styles.articleCover}><Image src={post.coverImageUrl} alt="" fill unoptimized fetchPriority="high" sizes="(max-width: 750px) 100vw, 1200px" /></figure></div>}
    <div className={`site-container ${layout.section}`}>
      <div className={styles.readingLayout} data-contents={hasContents} data-sidebar-ad={Boolean(sidebarAd?.enabled)}>
        {hasContents && <aside className={styles.contentsRail} aria-label={headings.length > 0 ? "Guide navigation" : "Guide sidebar"} data-toc={headings.length > 0}>
          {headings.length > 0 && <>
            <details className={`${layout.panel} ${styles.mobileContents}`}><summary><BookOpen aria-hidden="true" /> In this guide <ChevronDown aria-hidden="true" /></summary><Contents headings={headings} /></details>
            <div className={`${layout.panel} ${styles.desktopContents}`}><p className={layout.kicker}>In this guide</p><Contents headings={headings} /></div>
          </>}
          <AdPlacementUnit placement={sidebarAd} desktopOnly className={styles.guideSidebarAd} />
        </aside>}
        <div className={styles.readingBody}>
          <MarkdownArticle markdown={post.contentMarkdown} adAfterParagraph={post.adBreakAfterParagraph} adPlacements={[ad("inline"), ad("inline.2"), ad("inline.3")]} fallbackAdsenseSlot={legacyBlogSlot} />
          {post.tags.length > 0 && <nav className={`${styles.tags} mt-6`} aria-label="Guide tags">
            {post.tags.map((tag) => <Link key={tag} href={listingHref("/blog", { tag }, 1, "guide-results")} className={layout.chip}>{tag}</Link>)}
          </nav>}
          <aside className={`${layout.panel} ${layout.tinted} linked-card`} aria-labelledby="linked-guide-opportunity" data-editorial-reveal>
            <p className={layout.kicker}>From this guide</p><h2 id="linked-guide-opportunity" className="mt-2">{related.title}</h2><div className={layout.actions}><Link href={related.href} className={`${layout.button} ${layout.primary} card-primary-link`}>{related.action} <ArrowUpRight aria-hidden="true" /></Link></div>
          </aside>
        </div>
      </div>
      {post.relatedPosts?.length ? <section aria-labelledby="related-guide-heading" className="mt-10 border-t border-[var(--public-line)] pt-8">
        <div className={layout.sectionHead} data-editorial-reveal><h2 className={layout.heading} id="related-guide-heading">Related guides</h2><Link href="/blog" className={layout.textLink}>View all guides <ArrowUpRight aria-hidden="true" /></Link></div>
        <div className={styles.cards}>{post.relatedPosts.map((guide) => <div key={guide.slug} data-editorial-reveal><BlogArticleCard post={guide} /></div>)}</div>
      </section> : null}
    </div>
  </article>;
}
