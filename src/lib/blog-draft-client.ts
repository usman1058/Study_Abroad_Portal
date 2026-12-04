type DraftIdea = { title: string; brief: string; category: string; sourceType?: string; sourceId?: string };

export async function generateBlogDraft(idea: DraftIdea, scheduledAt: string) {
  const { brief, category, sourceType, sourceId } = idea;
  const generatedResponse = await fetch("/api/blog/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ brief, category, sourceType: sourceId ? sourceType : undefined, sourceId: sourceId || undefined }),
  });
  const generated = await generatedResponse.json();
  if (!generatedResponse.ok) throw new Error(generated.error ?? "Could not write " + idea.title + ".");
  const { title, slug, excerpt, contentMarkdown, tags, seoTitle, seoDescription, adBreakAfterParagraph } = generated.data;
  const createResponse = await fetch("/api/blog", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, slug, excerpt, contentMarkdown, tags, seoTitle, seoDescription, adBreakAfterParagraph, category, status: "DRAFT", scheduledAt }),
  });
  const created = await createResponse.json();
  if (!createResponse.ok) throw new Error(created.error ?? "Could not save " + idea.title + ".");
  return created.data as { id: string; title: string };
}
