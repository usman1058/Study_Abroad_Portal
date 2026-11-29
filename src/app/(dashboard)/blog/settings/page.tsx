import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Bot } from "lucide-react";
import { currentUser } from "@/lib/session";
import { BlogAiSettings } from "@/components/blog-ai-settings";

export const metadata = { title: "Blog AI settings" };
export default async function BlogSettingsPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  return <div className="mx-auto max-w-3xl space-y-5 pb-8"><Link href="/blog" className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"><ArrowLeft className="h-4 w-4" /> Back to blog studio</Link><header className="rounded-2xl border border-violet-200/70 bg-gradient-to-r from-white via-blue-50/70 to-violet-100/70 p-5 dark:border-violet-900/50 dark:from-navy-900 dark:via-blue-950/30 dark:to-violet-950/30"><p className="flex items-center gap-2 text-sm font-semibold text-violet-800 dark:text-violet-200"><Bot className="h-4 w-4" /> Writing assistant</p><h1 className="mt-2 text-3xl font-bold">AI configuration</h1><p className="mt-2 text-sm leading-6 text-ink-muted">Connect OpenAI, Google Gemini, Anthropic Claude, or an OpenAI-compatible API so the editor can draft articles using scholarship, program, or short-course details from your catalog.</p></header><section className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-7"><BlogAiSettings /></section></div>;
}
