"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { LANGS, translate, dirForLang, type LangCode } from "@/lib/i18n";

type Theme = "light" | "dark";
type ThemePreference = Theme | "system";

const ThemeContext = createContext<{ theme: Theme; preference: ThemePreference; setPreference: (value: ThemePreference) => void; toggle: () => void }>({
  theme: "light",
  preference: "system",
  setPreference: () => {},
  toggle: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      let stored: string | null = null;
      try { stored = localStorage.getItem("theme"); } catch { /* Browser storage can be unavailable. */ }
      const selected = stored === "light" || stored === "dark" ? stored : "system";
      const resolved = selected === "system" ? (media.matches ? "dark" : "light") : selected;
      setPreferenceState(selected);
      setTheme(resolved);
      document.documentElement.classList.toggle("dark", resolved === "dark");
    };
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setPreference = (value: ThemePreference) => {
    const resolved = value === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : value;
    setTheme(resolved);
    setPreferenceState(value);
    document.documentElement.classList.toggle("dark", resolved === "dark");
    try { localStorage.setItem("theme", value); } catch { /* The selection still applies this session. */ }
  };

  return <ThemeContext.Provider value={{ theme, preference, setPreference, toggle: () => setPreference(theme === "dark" ? "light" : "dark") }}>{children}</ThemeContext.Provider>;
}

export function ThemePreferenceSelect() {
  const { preference, setPreference } = useTheme();
  return <div>
    <label className="block text-sm font-semibold" htmlFor="theme-preference">Appearance</label>
    <select id="theme-preference" value={preference} onChange={(event) => setPreference(event.currentTarget.value as ThemePreference)}
      className="mt-2 min-h-11 rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-900">
      <option value="system">Use device setting</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
    <p className="mt-2 text-sm text-ink-muted">Saved on this device.</p>
  </div>;
}

type LangContextValue = {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: (key: string) => string;
};

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  t: (key) => key,
});

export function useLang() {
  return useContext(LangContext);
}

function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("en");

  useEffect(() => {
    const stored = localStorage.getItem("lang") as LangCode | null;
    const initial = stored && LANGS.some((l) => l.code === stored) ? stored : "en";
    setLangState(initial);
    document.documentElement.lang = initial;
    document.documentElement.dir = dirForLang(initial);
  }, []);

  const setLang = (next: LangCode) => {
    setLangState(next);
    localStorage.setItem("lang", next);
    document.documentElement.lang = next;
    document.documentElement.dir = dirForLang(next);
  };

  const t = (key: string) => translate(lang, key);

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <LanguageProvider>{children}</LanguageProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
