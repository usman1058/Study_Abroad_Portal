"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Save, ShieldCheck, Sparkles, Waypoints } from "lucide-react";

export function BlogAiSettings() {
  const [configured, setConfigured] = useState(false);
  const [environmentKey, setEnvironmentKey] = useState(false);
  const [model, setModel] = useState("gpt-4.1-mini");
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
      setConfigured(Boolean(json.data.configured));
      setEnvironmentKey(Boolean(json.data.configuredByEnvironment));
      setModel(json.data.model ?? "gpt-4.1-mini");
    }).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load AI settings.")).finally(() => setLoading(false));
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage(""); setError(""); setTestResult(null);
    try {
      const response = await fetch("/api/blog/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}), model }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not save AI settings.");
      setConfigured(Boolean(json.data.configured)); setEnvironmentKey(false); setApiKey("");
      setMessage("AI settings saved. The key is encrypted on the server.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save AI settings."); }
    finally { setSaving(false); }
  }

  async function testConnection() {
    setTesting(true); setError(""); setTestResult(null);
    try {
      const response = await fetch("/api/blog/settings/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}), model }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "The connection test failed.");
      setTestResult({ ok: true, text: `Connection successful. ${json.data.model} generated a test response.` });
    } catch (cause) { setTestResult({ ok: false, text: cause instanceof Error ? cause.message : "The connection test failed." }); }
    finally { setTesting(false); }
  }

  return <form onSubmit={save} className="space-y-5">
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200">{message}</p>}
    {testResult && <p role={testResult.ok ? "status" : "alert"} className={`rounded-xl border p-3 text-sm ${testResult.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200" : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"}`}>{testResult.text}</p>}
    <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-violet-50 p-4 dark:border-blue-900/60 dark:from-blue-950/30 dark:to-violet-950/30"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-800 dark:text-blue-200" /><div><p className="font-semibold">Your key stays protected</p><p className="mt-1 text-sm leading-6 text-ink-muted">The key is encrypted with the portal AUTH_SECRET and never sent back to the browser. You can also configure OPENAI_API_KEY in the portal’s deployment environment.</p></div></div>
    {loading ? <p className="text-sm text-ink-muted">Loading AI configuration…</p> : <>
      <div><label htmlFor="openai-model" className="mb-1.5 block text-sm font-semibold">OpenAI model</label><input id="openai-model" required minLength={2} maxLength={100} value={model} onChange={(event) => { setModel(event.target.value); setTestResult(null); }} className="min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950" placeholder="gpt-4.1-mini" /><p className="mt-1.5 text-xs text-ink-muted">Choose a model available to the API key. Default: gpt-4.1-mini.</p></div>
      <div><label htmlFor="openai-key" className="mb-1.5 block text-sm font-semibold">OpenAI API key</label><input id="openai-key" type="password" autoComplete="new-password" value={apiKey} onChange={(event) => { setApiKey(event.target.value); setTestResult(null); }} className="min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950" placeholder={environmentKey ? "Configured in deployment environment" : configured ? "Key saved (leave blank to keep it)" : "sk-…"} />{configured && <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">AI drafting is configured{environmentKey ? " through the deployment environment" : ""}.</p>}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={testConnection} disabled={testing || saving} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-300 bg-white px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50 disabled:opacity-60 dark:border-navy-700 dark:bg-navy-950 dark:text-blue-200 dark:hover:bg-navy-800">{testing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Waypoints className="h-4 w-4" />}{testing ? "Testing connection…" : "Test connection"}</button>
        <button type="submit" disabled={saving || testing} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-60">{saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{saving ? "Saving…" : "Save AI configuration"}</button>
      </div>
    </>}
    <p className="flex items-start gap-2 border-t border-line pt-4 text-xs leading-5 text-ink-muted dark:border-navy-700"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />Connection test sends a short prompt to OpenAI and may incur a small API charge. AI drafts remain unpublished until an editor reviews them.</p>
  </form>;
}
