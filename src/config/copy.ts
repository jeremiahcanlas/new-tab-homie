import { de } from "./locales/de";
import { en } from "./locales/en";
import type { Messages } from "./locales/en";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { ja } from "./locales/ja";
import { ptBR } from "./locales/pt-BR";
import { zhCN } from "./locales/zh-CN";

export type { Messages };

export const TRANSLATIONS = { en, es, fr, de, "pt-BR": ptBR, ja, "zh-CN": zhCN } satisfies Record<string, Messages>;

export type Locale = keyof typeof TRANSLATIONS;

const LOCALE_BY_LANGUAGE: Partial<Record<string, Locale>> = {
  en: "en",
  es: "es",
  fr: "fr",
  de: "de",
  pt: "pt-BR",
  ja: "ja",
  zh: "zh-CN",
};

// Simplified Chinese is no help to someone who reads Traditional Chinese.
const TRADITIONAL_CHINESE = /^zh\b.*\b(hant|tw|hk|mo)\b/i;

/** The first of the browser's preferred languages that has a translation, else English. */
export function pickLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const locale = TRADITIONAL_CHINESE.test(tag) ? undefined : LOCALE_BY_LANGUAGE[tag.split("-")[0].toLowerCase()];
    if (locale) return locale;
  }
  return "en";
}

// In development, `?lang=de` (or the dev panel) previews a translation without changing the browser's language.
const requested = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("lang") : null;

export const LOCALE = pickLocale(requested ? [requested] : navigator.languages);

export const COPY: Messages = TRANSLATIONS[LOCALE];

export const CREDITS = {
  openMeteo: { name: "Open-Meteo", url: "https://open-meteo.com/" },
  geoNames: { name: "GeoNames", url: "https://www.geonames.org/" },
};
