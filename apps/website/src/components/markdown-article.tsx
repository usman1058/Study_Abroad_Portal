import { AdPlacementUnit } from "@/components/ad-placement-unit";
import type { PublicAdPlacement } from "@/lib/portal";
import Image from "next/image";

type HeadingBlock = { type: "heading"; depth: number; text: string; id: string };
type TextBlock = { type: "paragraph" | "bullet" | "number" | "quote"; text: string };
type ImageBlock = { type: "image"; imageUrl: string; alt: string; caption: string };
type Block = HeadingBlock | TextBlock | ImageBlock;
const BLOCKS_PREFIX = "<!-- CHECKMYUNI_BLOG_BLOCKS_V1 -->\n";

function headingId(text: string, index: number) {
  const slug = text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `section-${slug || "article"}-${index + 1}`;
}

function addHeadingIds(blocks: Block[]): Block[] {
  let headingCount = 0;
  return blocks.map((block) => block.type === "heading" ? { ...block, id: headingId(block.text, headingCount++) } : block);
}

function parseMarkdown(markdown: string): Block[] {
  if (markdown.startsWith(BLOCKS_PREFIX)) {
    try {
      const parsed: unknown = JSON.parse(markdown.slice(BLOCKS_PREFIX.length));
      if (Array.isArray(parsed)) {
        const blocks = parsed.flatMap((value): Block[] => {
          if (!value || typeof value !== "object") return [];
          const item = value as Record<string, unknown>;
          if (["heading", "paragraph", "quote"].includes(String(item.type)) && typeof item.text === "string") {
            return item.type === "heading" ? [{ type: "heading", depth: 2, text: item.text, id: "" }] : [{ type: item.type as "paragraph" | "quote", text: item.text }];
          }
          if (item.type === "list" && typeof item.text === "string") return [{ type: item.ordered === true ? "number" : "bullet", text: item.text }];
          if (item.type === "image" && typeof item.imageUrl === "string" && /^https?:\/\//i.test(item.imageUrl)) return [{ type: "image", imageUrl: item.imageUrl, alt: typeof item.alt === "string" ? item.alt : "", caption: typeof item.caption === "string" ? item.caption : "" }];
          return [];
        });
        return addHeadingIds(blocks);
      }
    } catch { /* Existing Markdown fallback keeps malformed or legacy posts readable. */ }
  }

  const lines = markdown.replace(/\r/g, "").split("\n");
  const blocks: Block[] = [];
  let listType: "bullet" | "number" | null = null;
  let listLines: string[] = [];
  const flushList = () => { if (listType && listLines.length) blocks.push({ type: listType, text: listLines.join("\n") }); listType = null; listLines = []; };
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { flushList(); continue; }
    const heading = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (heading) { flushList(); blocks.push({ type: "heading", depth: heading[1].length, text: heading[2], id: "" }); continue; }
    if (/^[-*+]\s+/.test(trimmed)) { if (listType !== "bullet") flushList(); listType = "bullet"; listLines.push(trimmed.replace(/^[-*+]\s+/, "")); continue; }
    if (/^\d+[.)]\s+/.test(trimmed)) { if (listType !== "number") flushList(); listType = "number"; listLines.push(trimmed.replace(/^\d+[.)]\s+/, "")); continue; }
    if (/^>\s?/.test(trimmed)) { flushList(); blocks.push({ type: "quote", text: trimmed.replace(/^>\s?/, "") }); continue; }
    flushList(); blocks.push({ type: "paragraph", text: trimmed.replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1").replace(/`([^`]+)`/g, "$1") });
  }
  flushList();
  return addHeadingIds(blocks);
}

export function getArticleHeadings(markdown: string) {
  return parseMarkdown(markdown).flatMap((block) => block.type === "heading" ? [{ id: block.id, title: block.text }] : []);
}

export function getArticleReadingTime(markdown: string) {
  const words = parseMarkdown(markdown).reduce((count, block) => count + ("text" in block ? block.text.trim().split(/\s+/).filter(Boolean).length : 0), 0);
  return Math.max(1, Math.ceil(words / 220));
}

export function MarkdownArticle({ markdown, adAfterParagraph, adPlacement, fallbackAdsenseSlot }: { markdown: string; adAfterParagraph: number; adPlacement?: PublicAdPlacement; fallbackAdsenseSlot?: string }) {
  const blocks = parseMarkdown(markdown);
  let paragraphs = 0;
  let adsShown = 0;
  return <div className="space-y-7 text-[1.0625rem] leading-8 text-slate-700 sm:text-lg sm:leading-9">
    {blocks.map((block, index) => {
      if (block.type === "paragraph") paragraphs++;
      const content = block.type === "image"
        ? <figure key={index} className="my-9 overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-[0_18px_48px_rgba(17,31,65,0.08)]"><Image src={block.imageUrl} alt={block.alt} width={1200} height={675} unoptimized sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full rounded-[1.25rem] object-cover" />{block.caption && <figcaption className="px-3 pb-2 pt-3 text-center text-sm leading-6 text-slate-500">{block.caption}</figcaption>}</figure>
        : block.type === "heading"
        ? block.depth <= 2 ? <h2 id={block.id} key={index} className="scroll-mt-28 border-t border-slate-100 pt-8 font-display text-2xl font-extrabold leading-tight text-navy sm:text-3xl">{block.text}</h2> : block.depth === 3 ? <h3 id={block.id} key={index} className="scroll-mt-28 pt-5 font-display text-xl font-bold leading-tight text-navy sm:text-2xl">{block.text}</h3> : <h4 id={block.id} key={index} className="scroll-mt-28 pt-3 font-display text-lg font-bold text-navy">{block.text}</h4>
        : block.type === "bullet" ? <ul key={index} className="space-y-3 pl-6 marker:text-violet">{block.text.split("\n").map((item, itemIndex) => <li key={`${itemIndex}-${item}`} className="pl-1 leading-8">{item}</li>)}</ul>
        : block.type === "number" ? <ol key={index} className="space-y-3 pl-6 marker:font-bold marker:text-blue">{block.text.split("\n").map((item, itemIndex) => <li key={`${itemIndex}-${item}`} className="pl-1 leading-8">{item}</li>)}</ol>
        : block.type === "quote" ? <blockquote key={index} className="rounded-r-2xl border-l-4 border-violet bg-gradient-to-r from-violet-soft/80 to-blue-soft/50 px-5 py-5 font-medium leading-8 text-navy sm:px-7">{block.text}</blockquote>
        : <p key={index} className="leading-8 text-slate-700 sm:leading-9">{block.text}</p>;
      const shouldAd = block.type === "paragraph" && paragraphs >= Math.max(2, adAfterParagraph) && adsShown === 0;
      if (shouldAd) adsShown++;
      return <div key={`article-block-${index}`}>{content}{shouldAd && <AdPlacementUnit placement={adPlacement} fallbackAdsenseSlot={fallbackAdsenseSlot} />}</div>;
    })}
  </div>;
}
