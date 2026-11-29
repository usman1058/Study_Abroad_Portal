import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { PublicBlogCard } from "@/lib/portal";

const categoryLabels: Record<string, string> = { STUDY_GUIDE: "Study guide", SCHOLARSHIP: "Scholarship", PROGRAM: "Program", SHORT_COURSE: "Short course", NEWS: "News" };
export function BlogArticleCard({ post, featured = false }: { post: PublicBlogCard; featured?: boolean }) {
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  return <article className={`group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_18px_44px_rgba(17,31,65,0.06)] transition duration-300 hover:-translate-y-1 hover:border-blue/30 hover:shadow-[0_24px_56px_rgba(37,66,145,0.12)] ${featured ? "grid lg:grid-cols-[1.1fr_0.9fr]" : "flex h-full flex-col"}`}>
    <Link href={`/blog/${encodeURIComponent(post.slug)}`} aria-label={`Read ${post.title}`} className={`relative block overflow-hidden bg-gradient-to-br from-blue-soft via-violet-soft to-ivory ${featured ? "min-h-64 lg:min-h-[26rem]" : "aspect-[16/10]"}`}>
      {post.coverImageUrl ? <Image src={post.coverImageUrl} alt="" fill unoptimized sizes={featured ? "(max-width: 1024px) 100vw, 55vw" : "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"} className="object-cover transition duration-500 group-hover:scale-[1.035]" /> : <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-7xl font-black text-blue/20">CMU</span>}
    </Link>
    <div className={`${featured ? "flex flex-col justify-center p-6 sm:p-9 lg:p-10" : "flex flex-1 flex-col p-5 sm:p-6"}`}>
      <div className="flex flex-wrap items-center gap-2"><Link href={`/blog?category=${encodeURIComponent(post.category)}`} className="rounded-full bg-blue-soft px-3 py-1 text-xs font-bold text-blue-dark transition hover:bg-blue hover:text-white">{categoryLabels[post.category] ?? "Study abroad"}</Link>{post.tags.slice(0, 2).map((tag) => <Link key={tag} href={`/blog?tag=${encodeURIComponent(tag)}`} className="rounded-full bg-violet-soft px-3 py-1 text-xs font-semibold text-violet transition hover:bg-violet hover:text-white">{tag}</Link>)}</div>
      <h2 className={`${featured ? "mt-4 text-3xl sm:text-4xl" : "mt-4 text-xl sm:text-2xl"} font-display font-extrabold leading-tight text-navy`}><Link href={`/blog/${encodeURIComponent(post.slug)}`} className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue">{post.title}</Link></h2>
      <p className={`mt-3 text-slate-600 ${featured ? "text-base leading-7 sm:text-lg" : "text-sm leading-6"}`}>{post.excerpt}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6 text-xs font-medium text-slate-500"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span>By {post.authorName?.trim() || "CheckMyUni Editorial Team"}</span>{date && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /><time dateTime={date.toISOString()}>{date.toLocaleDateString(undefined, { dateStyle: "medium" })}</time></span>}</div><span className="inline-flex items-center gap-1.5 font-bold text-blue-dark transition group-hover:text-violet">Read article <ArrowUpRight className="h-4 w-4" /></span></div>
    </div>
  </article>;
}
