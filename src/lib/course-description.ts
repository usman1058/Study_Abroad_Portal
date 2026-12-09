type CourseDescriptionBlock = { kind: "heading" | "paragraph"; text: string } | { kind: "list"; items: string[] };

export function parseCourseDescription(description: string): CourseDescriptionBlock[] {
  const blocks: CourseDescriptionBlock[] = [];
  const pendingParagraph: string[] = [];
  function finishParagraph() {
    if (pendingParagraph.length) blocks.push({ kind: "paragraph", text: pendingParagraph.splice(0).join(" ") });
  }

  for (const raw of description.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = /^#{1,4}\s+(.+)$/.exec(line);
    const bullet = /^(?:[-*•]|\d+[.)])\s+(.+)$/.exec(line);
    if (!line || heading || bullet || /^Week\s+\d+\s*[:\-—–]/i.test(line)) {
      finishParagraph();
      if (heading) blocks.push({ kind: "heading", text: heading[1] });
      if (line && !heading) {
        const last = blocks.at(-1);
        const item = bullet?.[1] ?? line;
        if (last?.kind === "list") last.items.push(item);
        else blocks.push({ kind: "list", items: [item] });
      }
    } else pendingParagraph.push(line);
  }

  finishParagraph();
  return blocks;
}
