"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Save, ShieldCheck, Sparkles, Waypoints } from "lucide-react";

type Provider = "openai" | "gemini" | "anthropic" | "openai-compatible";
const defaults: Record<Provider, string> = { openai: "gpt-4.1-mini", gemini: "gemini-3.5-flash-lite", anthropic: "claude-sonnet-4-6", "openai-compatible": "" };
const labels: Record<Provider, string> = { openai: "OpenAI", gemini: "Google Gemini", anthropic: "Anthropic Claude", "openai-compatible": "Other OpenAI-compatible API" };
const fieldClass = "min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950";

export function BlogAiSettings() {
  const [provider, setProvider] = useState<Provider>("openai");
  const [savedProvider, setSavedProvider] = useState<Provider>("openai");
  const [configured, setConfigured] = useState(false);
  const [environmentKey, setEnvironmentKey] = useState(false);
  const [model, setModel] = useState(defaults.openai);
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/blog/settings", { cache: "no-store" }).then(async (response) => {
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not load AI settings.");
      const saved = (json.data.provider ?? "openai") as Provider;
      setProvider(saved); setSavedProvider(saved); setConfigured(Boolean(json.data.configured));
      setEnvironmentKey(Boolean(json.data.configuredByEnvironment)); setModel(json.data.model ?? defaults[saved]); setBaseUrl(json.data.baseUrl ?? "");
    }).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load AI settings.")).finally(() => setLoading(false));
  }, []);

  function changeProvider(next: Provider) {
    setProvider(next); setModel(defaults[next]); setApiKey(""); setTestResult(null); setError(""); setMessage("");
    if (next !== "openai-compatible") setBaseUrl("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage(""); setError(""); setTestResult(null);
    try {
      const response = await fetch("/api/blog/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}), model, baseUrl }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not save AI settings.");
      setConfigured(Boolean(json.data.configured)); setEnvironmentKey(Boolean(json.data.configuredByEnvironment)); setSavedProvider(provider); setApiKey("");
      setMessage("AI settings saved. Any entered key is encrypted on the server.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save AI settings."); }
    finally { setSaving(false); }
  }

  async function testConnection() {
    setTesting(true); setError(""); setTestResult(null);
    try {
      const response = await fetch("/api/blog/settings/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}), model, baseUrl }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "The connection test failed.");
      setTestResult({ ok: true, text: `Connection successful. ${labels[provider]} model ${json.data.model} responded.` });
    } catch (cause) { setTestResult({ ok: false, text: cause instanceof Error ? cause.message : "The connection test failed." }); }
    finally { setTesting(false); }
  }

  return <form onSubmit={save} className="space-y-5">
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200">{message}</p>}
    {testResult && <p role={testResult.ok ? "status" : "alert"} className={`rounded-xl border p-3 text-sm ${testResult.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200" : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"}`}>{testResult.text}</p>}
    <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-violet-50 p-4 dark:border-blue-900/60 dark:from-blue-950/30 dark:to-violet-950/30"><ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-blue-800 dark:text-blue-200" /><div><p className="font-semibold">Your provider key stays protected</p><p className="mt-1 text-sm leading-6 text-ink-muted">Keys are encrypted with the portal AUTH_SECRET and never sent back to the browser. Requests are made from the server. Environment keys are also supported through OPENAI_API_KEY, GEMINI_API_KEY, GOOGLE_API_KEY, or ANTHROPIC_API_KEY.</p></div></div>
    {loading ? <p className="text-sm text-ink-muted">Loading AI configuration…</p> : <>
      <div><label htmlFor="blog-ai-provider" className="mb-1.5 block text-sm font-semibold">AI provider</label><select id="blog-ai-provider" value={provider} onChange={(event) => changeProvider(event.target.value as Provider)} className={fieldClass}><option value="openai">OpenAI</option><option value="gemini">Google Gemini</option><option value="anthropic">Anthropic Claude</option><option value="openai-compatible">Other OpenAI-compatible API</option></select><p className="mt-1.5 text-xs text-ink-muted">Gemini and Claude use their native APIs. Connect providers such as OpenRouter, Groq, or Together through an OpenAI-compatible chat API.</p></div>
      {provider === "openai-compatible" && <div><label htmlFor="blog-ai-base-url" className="mb-1.5 block text-sm font-semibold">API base URL</label><input id="blog-ai-base-url" type="url" required value={baseUrl} onChange={(event) => { setBaseUrl(event.target.value); setTestResult(null); }} className={fieldClass} placeholder="https://openrouter.ai/api/v1" /><p className="mt-1.5 text-xs text-ink-muted">Enter the provider’s HTTPS API base URL. The portal appends /chat/completions.</p></div>}
      <div><label htmlFor="blog-ai-model" className="mb-1.5 block text-sm font-semibold">Model name</label><input id="blog-ai-model" required minLength={2} maxLength={100} value={model} onChange={(event) => { setModel(event.target.value); setTestResult(null); }} className={fieldClass} placeholder={defaults[provider] || "provider/model-name"} /><p className="mt-1.5 text-xs text-ink-muted">Enter a model ID supported by your provider and API key.</p></div>
      <div><label htmlFor="blog-ai-key" className="mb-1.5 block text-sm font-semibold">{labels[provider]} API key</label><input id="blog-ai-key" type="password" autoComplete="new-password" value={apiKey} onChange={(event) => { setApiKey(event.target.value); setTestResult(null); }} className={fieldClass} placeholder={provider !== savedProvider ? "Enter a key for the selected provider" : environmentKey ? "Configured in deployment environment" : configured ? "Key saved (leave blank to keep it)" : "Paste your provider API key"} />{configured && provider === savedProvider && <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">AI drafting is configured{environmentKey ? " through the deployment environment" : ""}.</p>}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={testConnection} disabled={testing || saving} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-300 bg-white px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50 disabled:opacity-60 dark:border-navy-700 dark:bg-navy-950 dark:text-blue-200 dark:hover:bg-navy-800">{testing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Waypoints className="h-4 w-4" />}{testing ? "Testing connection…" : "Test connection"}</button>
        <button type="submit" disabled={saving || testing} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-60">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{saving ? "Saving…" : "Save AI configuration"}</button>
      </div>
    </>}
    <section aria-labelledby="social-publishing-guide" className="rounded-2xl border border-line bg-gradient-to-br from-white to-indigo-50/70 p-5 dark:border-navy-700 dark:from-navy-900 dark:to-indigo-950/30 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">Channel setup guide</p>
      <h2 id="social-publishing-guide" className="mt-1 text-xl font-bold">Instagram, Facebook & TikTok</h2>
      <p className="mt-2 text-sm leading-6 text-ink-muted">Social publishing is not connected to this portal yet. These platforms require an approved developer application, OAuth consent, and encrypted account tokens; an API key alone cannot publish safely. Do not paste social passwords or tokens here.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <article className="rounded-xl border border-line bg-white/80 p-4 dark:border-navy-700 dark:bg-navy-900/80"><h3 className="font-bold">Facebook Pages</h3><p className="mt-2 text-xs leading-5 text-ink-muted">Requires a Meta developer app, Page access granted by a Page admin, and publishing permissions such as pages_manage_posts. App review/advanced access may be required for production use.</p><a className="mt-3 inline-block text-xs font-semibold text-brand-700 underline dark:text-brand-300" href="https://developers.facebook.com/docs/graph-api/reference/page/feed/" target="_blank" rel="noreferrer">Meta Page publishing docs</a></article>
        <article className="rounded-xl border border-line bg-white/80 p-4 dark:border-navy-700 dark:bg-navy-900/80"><h3 className="font-bold">Instagram</h3><p className="mt-2 text-xs leading-5 text-ink-muted">Requires an eligible professional account, an Instagram publishing product and granted content-publishing permission. The media must be publicly reachable by Meta.</p><a className="mt-3 inline-block text-xs font-semibold text-brand-700 underline dark:text-brand-300" href="https://developers.facebook.com/docs/instagram-platform/" target="_blank" rel="noreferrer">Instagram Platform docs</a></article>
        <article className="rounded-xl border border-line bg-white/80 p-4 dark:border-navy-700 dark:bg-navy-900/80"><h3 className="font-bold">TikTok</h3><p className="mt-2 text-xs leading-5 text-ink-muted">Requires a registered app, Content Posting API, approved video.publish scope, user consent and a verified media domain. TikTok restricts unaudited clients to private posts and excludes apps built only for internal team publishing.</p><a className="mt-3 inline-block text-xs font-semibold text-brand-700 underline dark:text-brand-300" href="https://developers.tiktok.com/docs/en/content-posting-api-get-started" target="_blank" rel="noreferrer">TikTok Content Posting setup</a></article>
      </div>
    </section>
    <p className="flex items-start gap-2 border-t border-line pt-4 text-xs leading-5 text-ink-muted dark:border-navy-700"><Sparkles aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />Connection tests and article generation send prompts to your selected provider and may incur usage charges. Generated images require OpenAI or Gemini with image generation enabled. Drafts remain unpublished until an editor reviews them.</p>
  </form>;
}
