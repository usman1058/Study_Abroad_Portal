import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, ArrowRight, CalendarDays, GraduationCap } from "lucide-react";
import { getBlogPost, portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import { MarkdownArticle } from "@/components/markdown-article";
import { AdSenseUnit } from "@/components/adsense-unit";

const label: Record<string, string> = { STUDY_GUIDE: "Study guide", SCHOLARSHIP: "Scholarship", PROGRAM: "Study program", SHORT_COURSE: "Short course", NEWS: "News" };
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const post = await getBlogPost(slug);
  if (!post) return pageMetadata({ title: "Article not found", description: "This CheckMyUni article could not be found.", path: `/blog/${encodeURIComponent(slug)}`, noIndex: true });
  return pageMetadata({ title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt, path: `/blog/${encodeURIComponent(post.slug)}`, keywords: post.tags });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const post = await getBlogPost(slug); if (!post) notFound();
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  const relatedHref = post.scholarship ? `/scholarships/${encodeURIComponent(post.scholarship.slug)}` : post.program?.slug ? `/applications/${encodeURIComponent(post.program.slug)}` : post.shortCourse ? portalUrl(`/short-courses/${encodeURIComponent(post.shortCourse.id)}`) : "";
  const relatedTitle = post.scholarship?.name ?? post.program?.name ?? post.shortCourse?.title;
  const paragraphs = post.contentMarkdown.trim().split(/\n\s*\n/).filter(Boolean).length;
  return <>
    <div className="border-b border-slate-200 bg-ivory"><div className="site-container py-4"><nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-500"><Link href="/" className="hover:text-blue">Home</Link><span aria-hidden="true">/</span><Link href="/blog" className="hover:text-blue">Blog</Link><span aria-hidden="true">/</span><span aria-current="page" className="max-w-[65vw] truncate font-semibold text-navy">{post.title}</span></nav></div></div>
    <article className="site-container max-w-5xl py-9 sm:py-14"><header className="mx-auto max-w-3xl"><Link href="/blog" className="inline-flex min-h-9 items-center gap-2 text-sm font-bold text-blue-dark hover:text-violet"><ArrowLeft className="h-4 w-4" />All articles</Link><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full bg-blue-soft px-3 py-1 text-xs font-bold text-blue-dark">{label[post.category] ?? "Study abroad"}</span>{post.tags.map((tag) => <span key={tag} className="rounded-full bg-violet-soft px-3 py-1 text-xs font-semibold text-violet">{tag}</span>)}</div><h1 className="mt-4 font-display text-4xl font-extrabold leading-tight text-navy sm:text-5xl">{post.title}</h1><p className="mt-5 text-lg leading-8 text-slate-600">{post.excerpt}</p><div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500"><span>By {post.author.firstName} {post.author.lastName}</span>{date && <time dateTime={date.toISOString()} className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />{date.toLocaleDateString(undefined, { dateStyle: "long" })}</time>}</div></header>
      {post.coverImageUrl && <div className="relative mt-8 aspect-[16/8] overflow-hidden rounded-3xl bg-gradient-to-br from-blue-soft to-violet-soft shadow-lg"><Image src={post.coverImageUrl} alt="" fill priority unoptimized sizes="(max-width: 1024px) 100vw, 960px" className="object-cover" /></div>}
      <AdSenseUnit label="Sponsored" />
      <div className="mx-auto mt-9 max-w-3xl"><MarkdownArticle markdown={post.contentMarkdown} adAfterParagraph={post.adBreakAfterParagraph} /></div>
      {relatedTitle && relatedHref && <aside className="mx-auto mt-10 max-w-3xl rounded-3xl border border-blue/15 bg-gradient-to-br from-blue-soft via-white to-violet-soft p-5 sm:p-7"><p className="eyebrow inline-flex items-center gap-2"><GraduationCap className="h-4 w-4" /> Explore the listing</p><h2 className="mt-2 font-display text-2xl font-bold text-navy">{relatedTitle}</h2><p className="mt-2 text-sm leading-6 text-slate-600">Review the official listing details and check current availability before you apply.</p><Link href={relatedHref} className="btn-primary mt-5">View related opportunity <ArrowRight className="h-4 w-4" /></Link></aside>}
      {paragraphs < 4 && <div className="mx-auto mt-8 max-w-3xl"><AdSenseUnit label="Sponsored" /></div>}
    </article>
  </>;
}
