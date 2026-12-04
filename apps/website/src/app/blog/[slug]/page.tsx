import type { Metadata } from "next";
import Link from "next/link";
import { DetailUnavailable } from "@/components/detail-unavailable";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Clock3, GraduationCap } from "lucide-react";
import { getBlogPost, getPublicAdPlacements, portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import { getArticleHeadings, getArticleReadingTime, MarkdownArticle } from "@/components/markdown-article";
import { BlogArticleCard } from "@/components/blog-article-card";
import { AdPlacementUnit } from "@/components/ad-placement-unit";

const label: Record<string, string> = { STUDY_GUIDE: "Study guide", SCHOLARSHIP: "Scholarship", PROGRAM: "Study program", SHORT_COURSE: "Short course", NEWS: "News" };
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const result = await getBlogPost(slug);
  if (result.status !== "found") return pageMetadata({ title: result.status === "unavailable" ? "Article temporarily unavailable" : "Article not found", description: "This CheckMyUni article could not be found.", path: `/blog/${encodeURIComponent(slug)}`, noIndex: true });
  const post = result.value;
  return pageMetadata({ title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt, path: `/blog/${encodeURIComponent(post.slug)}`, keywords: post.tags });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const [result, adConfig] = await Promise.all([getBlogPost(slug), getPublicAdPlacements()]); if (result.status === "unavailable") return <DetailUnavailable subject="article" backHref="/blog" backLabel="Browse guides" />;
  if (result.status !== "found") notFound();
  const post = result.value;
  const inlineAd = adConfig.placements.find((item) => item.key === "blog.detail.inline");
  const sidebarAd = adConfig.placements.find((item) => item.key === "blog.detail.sidebar");
  const legacyBlogSlot = adConfig.configuredKeys.includes("blog.detail.inline") ? undefined : process.env.NEXT_PUBLIC_ADSENSE_BLOG_SLOT;
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  const relatedHref = post.scholarship ? `/scholarships/${encodeURIComponent(post.scholarship.slug)}` : post.program?.slug ? `/applications/${encodeURIComponent(post.program.slug)}` : post.shortCourse ? portalUrl(`/short-courses/${encodeURIComponent(post.shortCourse.id)}`) : "";
  const relatedTitle = post.scholarship?.name ?? post.program?.name ?? post.shortCourse?.title;
  const headings = getArticleHeadings(post.contentMarkdown);
  const readingTime = getArticleReadingTime(post.contentMarkdown);
  return <>
    <div className="border-b border-slate-200 bg-ivory"><div className="site-container py-4"><nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-500"><Link href="/" className="hover:text-blue">Home</Link><span aria-hidden="true">/</span><Link href="/blog" className="hover:text-blue">Blog</Link><span aria-hidden="true">/</span><span aria-current="page" className="max-w-[65vw] truncate font-semibold text-navy">{post.title}</span></nav></div></div>
    <article className="site-container max-w-7xl py-8 sm:py-10">{inlineAd?.format === "POPUNDER" && <AdPlacementUnit placement={inlineAd} />}
      <header className="relative overflow-hidden rounded-[2rem] border border-blue/10 bg-gradient-to-br from-ivory via-white to-violet-soft/70 px-5 py-7 shadow-[0_24px_70px_rgba(17,31,65,0.08)] sm:px-10 sm:py-11">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[24px] border-white/60" />
        <div className="relative"><Link href="/blog" className="inline-flex min-h-9 items-center gap-2 text-sm font-bold text-blue-dark hover:text-violet"><ArrowLeft className="h-4 w-4" />All articles</Link>
          <div className="mt-6 flex flex-wrap items-center gap-2"><Link href={`/blog?category=${encodeURIComponent(post.category)}`} className="rounded-full bg-blue-soft px-3 py-1.5 text-xs font-bold text-blue-dark transition hover:bg-blue hover:text-white">{label[post.category] ?? "Study abroad"}</Link>{post.tags.slice(0, 2).map((tag) => <Link key={tag} href={`/blog?tag=${encodeURIComponent(tag)}`} className="rounded-full border border-violet/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-violet transition hover:bg-violet hover:text-white">{tag}</Link>)}</div>
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-navy sm:text-5xl lg:text-6xl">{post.title}</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600 sm:text-xl sm:leading-9">{post.excerpt}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200/80 pt-5 text-sm text-slate-600"><span className="inline-flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-soft to-violet-soft font-bold text-blue-dark">{(post.authorName?.trim() || "CheckMyUni Editorial Team").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Written by</span><span className="font-bold text-navy">{post.authorName?.trim() || "CheckMyUni Editorial Team"}</span></span></span>{date && <time dateTime={date.toISOString()} className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-blue" />{date.toLocaleDateString(undefined, { dateStyle: "long" })}</time>}<span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4 text-violet" />{readingTime} min read</span></div>
        </div>
      </header>
      {post.coverImageUrl && <figure className="relative mt-7 aspect-[16/8] overflow-hidden rounded-[1.75rem] border border-slate-200 bg-gradient-to-br from-blue-soft to-violet-soft shadow-[0_24px_64px_rgba(17,31,65,0.12)] sm:aspect-[16/7]"><Image src={post.coverImageUrl} alt="" fill priority unoptimized sizes="(max-width: 1024px) 100vw, 1216px" className="object-cover" /></figure>}
      <div className="mt-10 grid gap-7 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-8">
        {(headings.length > 0 || sidebarAd) && <aside className="h-fit space-y-5 lg:sticky lg:top-28">{headings.length > 0 && <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-blue-soft/50 p-5 shadow-sm"><p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-blue-dark"><BookOpen className="h-4 w-4" /> In this guide</p><nav aria-label="Article sections" className="mt-4"><ol className="space-y-1 border-l border-blue/15 pl-3">{headings.map((heading) => <li key={heading.id}><a href={`#${heading.id}`} className="block rounded-r-lg px-2 py-2 text-sm leading-5 text-slate-600 transition hover:bg-white hover:text-blue-dark">{heading.title}</a></li>)}</ol></nav><p className="mt-5 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-500">Always confirm current application rules with the relevant institution or official authority.</p></div>}<AdPlacementUnit placement={sidebarAd} /></aside>}
        <div className="w-full max-w-4xl"><MarkdownArticle markdown={post.contentMarkdown} adAfterParagraph={post.adBreakAfterParagraph} adPlacement={inlineAd} fallbackAdsenseSlot={legacyBlogSlot} />
          {relatedTitle && relatedHref && <aside className="mt-12 overflow-hidden rounded-3xl border border-blue/15 bg-gradient-to-br from-blue-soft via-white to-violet-soft p-6 shadow-sm sm:p-8"><p className="eyebrow inline-flex items-center gap-2"><GraduationCap className="h-4 w-4" /> Explore the listing</p><h2 className="mt-2 font-display text-2xl font-bold text-navy">{relatedTitle}</h2><p className="mt-2 text-sm leading-6 text-slate-600">Review the official listing details and check current availability before you apply.</p><Link href={relatedHref} className="btn-primary mt-5">View related opportunity <ArrowRight className="h-4 w-4" /></Link></aside>}
        </div>
      </div>
      {post.relatedPosts?.length ? <section aria-labelledby="related-blog-heading" className="mt-16 border-t border-slate-200 pt-10"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Keep exploring</p><h2 id="related-blog-heading" className="mt-2 font-display text-2xl font-bold text-navy sm:text-3xl">Related articles</h2></div><Link href="/blog" className="text-sm font-bold text-blue-dark hover:underline">View all articles <ArrowRight className="inline h-4 w-4" /></Link></div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{post.relatedPosts.map((related) => <BlogArticleCard key={related.slug} post={related} />)}</div></section> : null}
    </article>
  </>;
}
