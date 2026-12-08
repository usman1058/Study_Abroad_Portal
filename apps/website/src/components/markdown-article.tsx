import { AdPlacementUnit } from "@/components/ad-placement-unit";
import type { PublicAdPlacement } from "@/lib/portal";
import Image from "next/image";
import { Fragment } from "react";
import { publicWebUrl } from "@/lib/editorial";
import styles from "../app/editorial.module.css";

type HeadingBlock = { type: "heading"; depth: number; text: string; id: string };
type TextBlock = { type: "paragraph" | "bullet" | "number" | "quote"; text: string };
type ImageBlock = { type: "image"; imageUrl: string; alt: string; caption: string };
type Block = HeadingBlock | TextBlock | ImageBlock;
const BLOCKS_PREFIX = "<!-- CHECKMYUNI_BLOG_BLOCKS_V1 -->\n";

function inlineHref(value: string) {
  const href = value.replace(/^<|>$/g, "");
  return /^(?:\/(?![/\\])|#)/.test(href) && !/[\s\\]/.test(href) ? href : publicWebUrl(href);
}

function renderInline(text: string) {
  const parts = [];
  let cursor = 0;
  const syntax = /\[([^\]\n]+)\]\((<[^>\n]+>|[^\s()]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`/g;
  for (const match of text.matchAll(syntax)) {
    const [raw, label, url, strong, emphasis, code] = match;
    const index = match.index;
    parts.push(text.slice(cursor, index));
    if (label && url) {
      const href = inlineHref(url);
      parts.push(href ? <a key={index} href={href}>{label}</a> : label);
    } else if (strong) parts.push(<strong key={index}>{strong}</strong>);
    else if (emphasis) parts.push(<em key={index}>{emphasis}</em>);
    else if (code) parts.push(<code key={index}>{code}</code>);
    cursor = index + raw.length;
  }
  parts.push(text.slice(cursor));
  return parts;
}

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
          if (item.type === "image" && typeof item.imageUrl === "string" && publicWebUrl(item.imageUrl)) return [{ type: "image", imageUrl: item.imageUrl, alt: typeof item.alt === "string" ? item.alt : "", caption: typeof item.caption === "string" ? item.caption : "" }];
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
    const image = /^!\[([^\]]*)\]\((<[^>]+>|[^\s()]+)\)$/.exec(trimmed);
    if (image) {
      const imageUrl = inlineHref(image[2]);
      if (imageUrl && !imageUrl.startsWith("#")) { flushList(); blocks.push({ type: "image", imageUrl, alt: image[1], caption: "" }); continue; }
    }
    if (/^[-*+]\s+/.test(trimmed)) { if (listType !== "bullet") flushList(); listType = "bullet"; listLines.push(trimmed.replace(/^[-*+]\s+/, "")); continue; }
    if (/^\d+[.)]\s+/.test(trimmed)) { if (listType !== "number") flushList(); listType = "number"; listLines.push(trimmed.replace(/^\d+[.)]\s+/, "")); continue; }
    if (/^>\s?/.test(trimmed)) { flushList(); blocks.push({ type: "quote", text: trimmed.replace(/^>\s?/, "") }); continue; }
    flushList(); blocks.push({ type: "paragraph", text: trimmed });
  }
  flushList();
  return addHeadingIds(blocks);
}

export function getArticleIndex(markdown: string) {
  const blocks = parseMarkdown(markdown);
  const headings = blocks.flatMap((block) => block.type === "heading" ? [{ id: block.id, depth: block.depth, title: block.text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`]/g, "") }] : []);
  const words = blocks.reduce((count, block) => count + ("text" in block ? block.text.trim().split(/\s+/).filter(Boolean).length : 0), 0);
  return { headings, readingTime: Math.max(1, Math.ceil(words / 220)) };
}

export function MarkdownArticle({ markdown, adAfterParagraph, adPlacements, fallbackAdsenseSlot }: { markdown: string; adAfterParagraph: number; adPlacements: (PublicAdPlacement | undefined)[]; fallbackAdsenseSlot?: string }) {
  const blocks = parseMarkdown(markdown);
  const paragraphs = blocks.flatMap((block, index) => block.type === "paragraph" ? [index] : []);
  const firstBreak = Math.min(Math.max(2, adAfterParagraph), Math.max(2, paragraphs.length - 2));
  const secondBreak = Math.max(firstBreak + 3, Math.floor(paragraphs.length * .55));
  const thirdBreak = Math.max(secondBreak + 3, Math.floor(paragraphs.length * .78));
  const adBreaks = new Map([firstBreak, secondBreak, thirdBreak].flatMap((position, slot) =>
    position <= paragraphs.length - (slot === 0 ? 1 : 2) ? [[paragraphs[position - 1], slot] as const] : [],
  ));
  return <div className={styles.bodyText} id="guide-article-body">
    {blocks.map((block, index) => {
      const content = block.type === "image"
        ? <figure><Image src={block.imageUrl} alt={block.alt} width={1200} height={675} unoptimized sizes="(max-width: 768px) 100vw, 768px" />{block.caption && <figcaption>{block.caption}</figcaption>}</figure>
        : block.type === "heading"
        ? block.depth <= 2 ? <h2 id={block.id} tabIndex={-1} data-editorial-reveal>{renderInline(block.text)}</h2> : block.depth === 3 ? <h3 id={block.id} tabIndex={-1} data-editorial-reveal>{renderInline(block.text)}</h3> : <h4 id={block.id} tabIndex={-1} data-editorial-reveal>{renderInline(block.text)}</h4>
        : block.type === "bullet" || block.type === "number" ? (() => {
          const List = block.type === "number" ? "ol" : "ul";
          return <List>{block.text.split("\n").filter((item) => item.trim()).map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}</List>;
        })()
        : block.type === "quote" ? <blockquote className={styles.paragraph}>{renderInline(block.text)}</blockquote>
        : <p className={styles.paragraph}>{renderInline(block.text)}</p>;
      const slot = adBreaks.get(index);
      return <Fragment key={index}>{content}{slot !== undefined && <AdPlacementUnit
        placement={adPlacements[slot]} fallbackAdsenseSlot={slot === 0 ? fallbackAdsenseSlot : undefined}
      />}</Fragment>;
    })}
  </div>;
}
