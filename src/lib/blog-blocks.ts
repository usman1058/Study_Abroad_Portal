export const BLOG_BLOCKS_PREFIX = "<!-- CHECKMYUNI_BLOG_BLOCKS_V1 -->\n";

export type BlogBlock =
  | { id: string; type: "heading" | "paragraph" | "quote"; text: string }
  | { id: string; type: "list"; text: string; ordered?: boolean }
  | { id: string; type: "image"; imageUrl: string; alt: string; caption: string };

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export function parseBlogBlocks(value: string): BlogBlock[] {
  if (value.startsWith(BLOG_BLOCKS_PREFIX)) {
    try {
      const parsed: unknown = JSON.parse(value.slice(BLOG_BLOCKS_PREFIX.length));
      if (Array.isArray(parsed)) {
        return parsed.flatMap((block): BlogBlock[] => {
          if (!block || typeof block !== "object") return [];
          const item = block as Record<string, unknown>;
          const id = typeof item.id === "string" ? item.id : makeId();
          if (["heading", "paragraph", "quote", "list"].includes(String(item.type))) {
            if (item.type === "list") return [{ id, type: "list", text: typeof item.text === "string" ? item.text : "", ordered: item.ordered === true }];
            return [{ id, type: item.type as "heading" | "paragraph" | "quote", text: typeof item.text === "string" ? item.text : "" }];
          }
          if (item.type === "image") return [{ id, type: "image", imageUrl: typeof item.imageUrl === "string" ? item.imageUrl : "", alt: typeof item.alt === "string" ? item.alt : "", caption: typeof item.caption === "string" ? item.caption : "" }];
          return [];
        });
      }
    } catch { /* Treat malformed block data as legacy Markdown below. */ }
  }

  const blocks: BlogBlock[] = [];
  const nextId = () => `legacy-block-${blocks.length + 1}`;
  const lines = value.replace(/\r/g, "").split("\n");
  let text: string[] = [];
  let list: string[] = [];
  let listOrdered = false;
  const flushText = () => { if (text.length) blocks.push({ id: nextId(), type: "paragraph", text: text.join("\n\n").trim() }); text = []; };
  const flushList = () => { if (list.length) blocks.push({ id: nextId(), type: "list", text: list.join("\n"), ordered: listOrdered }); list = []; listOrdered = false; };
  for (const line of lines) {
    const value = line.trim();
    const heading = /^(#{1,4})\s+(.+)$/.exec(value);
    if (heading) { flushText(); flushList(); blocks.push({ id: nextId(), type: "heading", text: heading[2] }); continue; }
    if (/^[-*+]\s+/.test(value) || /^\d+[.)]\s+/.test(value)) { flushText(); const ordered = /^\d+[.)]\s+/.test(value); if (list.length && ordered !== listOrdered) flushList(); listOrdered = ordered; list.push(value.replace(/^(?:[-*+]\s+|\d+[.)]\s+)/, "")); continue; }
    if (/^>\s?/.test(value)) { flushText(); flushList(); blocks.push({ id: nextId(), type: "quote", text: value.replace(/^>\s?/, "") }); continue; }
    if (!value) { flushText(); flushList(); continue; }
    flushList(); text.push(value);
  }
  flushText(); flushList();
  return blocks.length ? blocks : [{ id: "initial-paragraph", type: "paragraph", text: "" }];
}

export function serializeBlogBlocks(blocks: BlogBlock[]) {
  return `${BLOG_BLOCKS_PREFIX}${JSON.stringify(blocks)}`;
}

export function blogBlocksText(blocks: BlogBlock[]) {
  return blocks.map((block) => block.type === "image" ? block.caption : block.text).join(" ").trim();
}
