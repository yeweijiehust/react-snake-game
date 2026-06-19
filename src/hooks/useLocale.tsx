import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Locale, TranslationKeys } from '../locales/types';
import { en } from '../locales/en';
import { zh } from '../locales/zh';

const STORAGE_KEY = 'snake-game-locale';

const translations: Record<Locale, TranslationKeys> = { en, zh };

interface LocaleContextValue {
  locale: Locale;
  t: (key: keyof TranslationKeys) => string;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'zh') return stored;
  } catch {}
  return navigator.language.startsWith('zh') ? 'zh' : 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(detectLocale);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, locale); } catch {}
  }, [locale]);

  const toggleLocale = () => setLocale((prev) => (prev === 'en' ? 'zh' : 'en'));

  const t = (key: keyof TranslationKeys): string => translations[locale][key];

  return (
    <LocaleContext.Provider value={{ locale, t, toggleLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
