import { describe, expect, it } from "vitest";
import { pickLocale, TRANSLATIONS } from "./copy";

describe("pickLocale", () => {
  it.each([
    [["en-US"], "en"],
    [["es-419"], "es"],
    [["fr-CA", "en"], "fr"],
    [["pt-PT"], "pt-BR"],
    [["zh-Hans-SG"], "zh-CN"],
    [["ja"], "ja"],
    [["sv-SE", "de-AT"], "de"],
    [["sv-SE"], "en"],
    [[], "en"],
  ])("reads %j as %s", (preferred, locale) => {
    expect(pickLocale(preferred)).toBe(locale);
  });

  it("does not give Traditional Chinese readers Simplified Chinese", () => {
    expect(pickLocale(["zh-TW", "en"])).toBe("en");
    expect(pickLocale(["zh-Hant-HK", "ja"])).toBe("ja");
  });
});

describe.each(Object.entries(TRANSLATIONS))("%s translation", (_locale, messages) => {
  it("marks the name in every greeting as optional", () => {
    Object.values(messages.greetings)
      .flat()
      .forEach((greeting) => expect(greeting).toMatch(/^[^[\]{}]*\[[^[\]{}]*\{\{name\}\}[^[\]{}]*\][^[\]{}]*$/));
  });
});
