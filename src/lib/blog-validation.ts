import { z } from "zod";
import { BLOG_BLOCKS_PREFIX, blogBlocksText } from "@/lib/blog-blocks";

export const blogPostSchema = z.object({
  title: z.string().trim().min(8).max(180),
  slug: z.string().trim().min(3).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().trim().min(30).max(500),
  authorName: z.string().trim().max(120).optional().nullable(),
  contentMarkdown: z.string().trim().min(100).max(40000),
  coverImageUrl: z.string().trim().url().max(1000).optional().nullable().or(z.literal("")),
  category: z.enum(["STUDY_GUIDE", "SCHOLARSHIP", "PROGRAM", "SHORT_COURSE", "NEWS"]),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]),
  featured: z.boolean().default(false),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  seoTitle: z.string().trim().max(70).optional().nullable(),
  seoDescription: z.string().trim().max(180).optional().nullable(),
  scheduledAt: z.string().datetime().optional().nullable(),
  adBreakAfterParagraph: z.number().int().min(2).max(12).default(4),
  scholarshipId: z.string().max(64).optional().nullable(),
  programId: z.string().max(64).optional().nullable(),
  shortCourseId: z.string().max(64).optional().nullable(),
}).superRefine((post, context) => {
  if (post.contentMarkdown.startsWith(BLOG_BLOCKS_PREFIX)) {
    try {
      const blocks = JSON.parse(post.contentMarkdown.slice(BLOG_BLOCKS_PREFIX.length));
      if (!Array.isArray(blocks) || blogBlocksText(blocks).length < 100) {
        context.addIssue({ code: "custom", path: ["contentMarkdown"], message: "Add at least 100 characters of article text before saving." });
      }
      if (Array.isArray(blocks)) for (const [index, block] of blocks.entries()) {
        if (!block || typeof block !== "object" || block.type !== "image") continue;
        let validUrl = false;
        try { const url = new URL(block.imageUrl); validUrl = ["http:", "https:"].includes(url.protocol); } catch { /* Invalid image URL is reported below. */ }
        if (!validUrl) context.addIssue({ code: "custom", path: ["contentMarkdown", index, "imageUrl"], message: "Each image block needs a valid image URL." });
        if (typeof block.alt !== "string" || block.alt.trim().length < 3 || block.alt.length > 180) context.addIssue({ code: "custom", path: ["contentMarkdown", index, "alt"], message: "Add alternative text for each article image." });
      }
    } catch {
      context.addIssue({ code: "custom", path: ["contentMarkdown"], message: "The article blocks are invalid. Please review the article content." });
    }
  }
  if (post.status === "SCHEDULED" && (!post.scheduledAt || new Date(post.scheduledAt).getTime() <= Date.now())) {
    context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Choose a future date and time to schedule this post." });
  }
  if (post.status === "PUBLISHED" && post.scheduledAt) {
    context.addIssue({ code: "custom", path: ["scheduledAt"], message: "An already published article cannot have a proposed publish time." });
  }
});

export function blogPostData(input: z.infer<typeof blogPostSchema>, authorId?: string) {
  return {
    title: input.title,
    slug: input.slug,
    excerpt: input.excerpt,
    authorName: input.authorName?.trim() || null,
    contentMarkdown: input.contentMarkdown,
    coverImageUrl: input.coverImageUrl || null,
    category: input.category,
    status: input.status,
    featured: input.featured,
    tags: input.tags,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
    scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
    publishedAt: input.status === "PUBLISHED" ? new Date() : null,
    adBreakAfterParagraph: input.adBreakAfterParagraph,
    scholarshipId: input.scholarshipId || null,
    programId: input.programId || null,
    shortCourseId: input.shortCourseId || null,
    ...(authorId ? { authorId } : {}),
  };
}
