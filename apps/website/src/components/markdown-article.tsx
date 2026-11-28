import { AdSenseUnit } from "@/components/adsense-unit";
import Image from "next/image";

type Block = { type: "heading" | "paragraph" | "bullet" | "number" | "quote"; depth?: number; text: string } | { type: "image"; imageUrl: string; alt: string; caption: string };
const BLOCKS_PREFIX = "<!-- CHECKMYUNI_BLOG_BLOCKS_V1 -->\n";
function parseMarkdown(markdown: string): Block[] {
  if (markdown.startsWith(BLOCKS_PREFIX)) {
    try {
      const parsed: unknown = JSON.parse(markdown.slice(BLOCKS_PREFIX.length));
      if (Array.isArray(parsed)) return parsed.flatMap((value): Block[] => {
        if (!value || typeof value !== "object") return [];
        const item = value as Record<string, unknown>;
        if (["heading", "paragraph", "quote"].includes(String(item.type)) && typeof item.text === "string") return [{ type: item.type as "heading" | "paragraph" | "quote", depth: 1, text: item.text }];
        if (item.type === "list" && typeof item.text === "string") return [{ type: "bullet", text: item.text }];
        if (item.type === "image" && typeof item.imageUrl === "string" && /^https?:\/\//i.test(item.imageUrl)) return [{ type: "image", imageUrl: item.imageUrl, alt: typeof item.alt === "string" ? item.alt : "", caption: typeof item.caption === "string" ? item.caption : "" }];
        return [];
      });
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
    if (heading) { flushList(); blocks.push({ type: "heading", depth: heading[1].length, text: heading[2] }); continue; }
    if (/^[-*+]\s+/.test(trimmed)) { if (listType !== "bullet") flushList(); listType = "bullet"; listLines.push(trimmed.replace(/^[-*+]\s+/, "")); continue; }
    if (/^\d+[.)]\s+/.test(trimmed)) { if (listType !== "number") flushList(); listType = "number"; listLines.push(trimmed.replace(/^\d+[.)]\s+/, "")); continue; }
    if (/^>\s?/.test(trimmed)) { flushList(); blocks.push({ type: "quote", text: trimmed.replace(/^>\s?/, "") }); continue; }
    flushList(); blocks.push({ type: "paragraph", text: trimmed.replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1").replace(/`([^`]+)`/g, "$1") });
  }
  flushList();
  return blocks;
}

export function MarkdownArticle({ markdown, adAfterParagraph }: { markdown: string; adAfterParagraph: number }) {
  const blocks = parseMarkdown(markdown);
  let paragraphs = 0;
  let adsShown = 0;
  return <div className="space-y-5 text-[1.0625rem] leading-8 text-slate-700 sm:text-lg sm:leading-9">
    {blocks.map((block, index) => {
      if (block.type === "paragraph") paragraphs++;
      const content = block.type === "image"
        ? <figure key={index} className="my-7"><Image src={block.imageUrl} alt={block.alt} width={1200} height={675} unoptimized sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full rounded-2xl border border-slate-200 object-cover shadow-sm" />{block.caption && <figcaption className="mt-2 text-center text-sm leading-6 text-slate-500">{block.caption}</figcaption>}</figure>
        : block.type === "heading"
        ? block.depth === 1 ? <h2 key={index} className="pt-5 font-display text-2xl font-extrabold text-navy sm:text-3xl">{block.text}</h2> : block.depth === 2 ? <h3 key={index} className="pt-4 font-display text-xl font-bold text-navy sm:text-2xl">{block.text}</h3> : <h4 key={index} className="pt-3 font-display text-lg font-bold text-navy">{block.text}</h4>
        : block.type === "bullet" ? <ul key={index} className="list-disc space-y-2 pl-6 marker:text-violet">{block.text.split("\n").map((item) => <li key={item}>{item}</li>)}</ul>
        : block.type === "number" ? <ol key={index} className="list-decimal space-y-2 pl-6 marker:font-bold marker:text-blue">{block.text.split("\n").map((item) => <li key={item}>{item}</li>)}</ol>
        : block.type === "quote" ? <blockquote key={index} className="rounded-r-2xl border-l-4 border-violet bg-violet-soft/70 px-5 py-4 font-medium text-navy">{block.text}</blockquote>
        : <p key={index}>{block.text}</p>;
      const shouldAd = block.type === "paragraph" && paragraphs >= Math.max(2, adAfterParagraph) && adsShown === 0;
      if (shouldAd) adsShown++;
      return <div key={index}>{content}{shouldAd && <AdSenseUnit label="Advertisement" />}</div>;
    })}
  </div>;
}
