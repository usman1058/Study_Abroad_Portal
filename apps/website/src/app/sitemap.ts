import type { MetadataRoute } from "next";
import { getPrograms, programHref, getBlogListing, getScholarshipListing, getDestinations } from "@/lib/portal";

const BASE_URL = "https://checkmyuni.com";
const STATIC_PATHS = ["", "/applications", "/short-courses", "/destinations", "/scholarships", "/blog", "/about", "/how-it-works", "/partners", "/contact", "/faq", "/terms", "/privacy", "/cookies"];
const MAX_URLS = 50_000;
const PAGE_BATCH_SIZE = 10;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({ url: new URL(path, BASE_URL).toString() }));
  const [firstPage, firstBlogPage, firstScholarshipPage, destinationCatalog] = await Promise.all([getPrograms({ page: 1 }), getBlogListing({ page: 1 }), getScholarshipListing({ page: 1 }), getDestinations()]);
  for (const destination of destinationCatalog.destinations) urls.push({ url: new URL(`/destinations/${encodeURIComponent(destination.slug)}`, BASE_URL).toString() });
  const blogs = [...firstBlogPage.posts];
  const scholarships = [...firstScholarshipPage.scholarships];
  if (firstBlogPage.available) {
    for (let start = 2; start <= firstBlogPage.pagination.pageCount; start += PAGE_BATCH_SIZE) {
      const end = Math.min(start + PAGE_BATCH_SIZE - 1, firstBlogPage.pagination.pageCount);
      const pages = await Promise.all(Array.from({ length: end - start + 1 }, (_, index) => getBlogListing({ page: start + index })));
      for (const page of pages) if (page.available) blogs.push(...page.posts);
    }
  }
  if (firstScholarshipPage.available) {
    for (let start = 2; start <= firstScholarshipPage.pagination.pageCount; start += PAGE_BATCH_SIZE) {
      const end = Math.min(start + PAGE_BATCH_SIZE - 1, firstScholarshipPage.pagination.pageCount);
      const pages = await Promise.all(Array.from({ length: end - start + 1 }, (_, index) => getScholarshipListing({ page: start + index })));
      for (const page of pages) if (page.available) scholarships.push(...page.scholarships);
    }
  }
  for (const post of blogs) urls.push({ url: new URL(`/blog/${encodeURIComponent(post.slug)}`, BASE_URL).toString(), lastModified: post.publishedAt ? new Date(post.publishedAt) : undefined });
  for (const scholarship of scholarships) urls.push({ url: new URL(`/scholarships/${encodeURIComponent(scholarship.slug)}`, BASE_URL).toString() });
  if (!firstPage.available) return urls;

  const pageSize = Math.max(firstPage.pagination.pageSize, 1);
  const maxProgramPages = Math.floor((MAX_URLS - urls.length) / pageSize);
  const pageCount = Math.min(firstPage.pagination.pageCount, maxProgramPages);
  const programs = [...firstPage.programs];

  for (let start = 2; start <= pageCount; start += PAGE_BATCH_SIZE) {
    const end = Math.min(start + PAGE_BATCH_SIZE - 1, pageCount);
    const pages = await Promise.all(
      Array.from({ length: end - start + 1 }, (_, index) => getPrograms({ page: start + index }))
    );
    for (const page of pages) {
      if (page.available) programs.push(...page.programs);
    }
  }

  const detailUrls = new Set(programs.map((program) => new URL(programHref(program), BASE_URL).toString()));
  return [...urls, ...Array.from(detailUrls, (url) => ({ url }))].slice(0, MAX_URLS);
}
