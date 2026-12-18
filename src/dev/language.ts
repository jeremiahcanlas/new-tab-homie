import { pickLocale, TRANSLATIONS } from "../config/copy";
import type { Locale } from "../config/copy";

const PARAM = "lang";

export type LanguageChoice = Locale | "browser";

const isLocale = (value: string): value is Locale => Object.hasOwn(TRANSLATIONS, value);

export const LANGUAGE_CHOICES: LanguageChoice[] = ["browser", ...Object.keys(TRANSLATIONS).filter(isLocale)];

// The panel stays in English whichever language the page is showing.
const englishNames = new Intl.DisplayNames("en", { type: "language" });

export const nameLanguage = (choice: LanguageChoice) =>
  choice === "browser" ? "Browser's language" : (englishNames.of(choice) ?? choice);

export function chosenLanguage(search: string): LanguageChoice {
  const requested = new URLSearchParams(search).get(PARAM);
  return requested ? pickLocale([requested]) : "browser";
}

export function withLanguage(href: string, choice: LanguageChoice): string {
  const url = new URL(href);
  if (choice === "browser") url.searchParams.delete(PARAM);
  else url.searchParams.set(PARAM, choice);
  return url.toString();
}

/** The app reads its language once when it loads, so switching reloads the page. */
export function switchLanguage(choice: LanguageChoice): void {
  window.location.assign(withLanguage(window.location.href, choice));
}
