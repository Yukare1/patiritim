import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { t as coreTranslate, type Locale, type TranslationKey } from '@pawpulse/core';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  brandName: string;
  /** Translate using @pawpulse/core bilingual dictionary */
  tc: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  /** Pick localized string directly for long-form editorial copy */
  pick: <T>(enValue: T, trValue: T) => T;
}

const STORAGE_KEY = 'pawpulse_web_locale';

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'tr') return saved;
    const navLang = window.navigator.language.toLowerCase();
    if (navLang.startsWith('tr')) return 'tr';
  } catch {
    // Ignore storage access errors in private browsing
  }
  return 'en';
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'tr' : 'en';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title =
      locale === 'tr'
        ? 'PatiRitim — Köpek ve Kediler İçin Hepsi Bir Arada Bakım & İstatistik'
        : 'PawPulse — All-in-One Dog & Cat Companion App';
  }, [locale]);

  const tc = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      coreTranslate(locale, key, vars),
    [locale],
  );

  const pick = useCallback(
    <T,>(enValue: T, trValue: T): T => (locale === 'tr' ? trValue : enValue),
    [locale],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      brandName: coreTranslate(locale, 'brand.name'),
      tc,
      pick,
    }),
    [locale, setLocale, toggleLocale, tc, pick],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return ctx;
}
