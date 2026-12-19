import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickLocale, TRANSLATIONS } from "./copy";

const MAX_STORE_DESCRIPTION = 132;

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
    [["constructor"], "en"],
    [["__proto__"], "en"],
    [[], "en"],
  ])("reads %j as %s", (preferred, locale) => {
    expect(pickLocale(preferred)).toBe(locale);
  });

  it.each(["zh-Hans-HK", "zh-Hans-TW"])("goes by the script, not the region, for %s", (tag) => {
    expect(pickLocale([tag])).toBe("zh-CN");
  });

  it("does not read a bare zh after a Traditional tag as asking for Simplified", () => {
    expect(pickLocale(["zh-TW", "zh", "en-US", "en"])).toBe("en");
    expect(pickLocale(["zh-TW", "zh-CN"])).toBe("zh-CN");
  });

  it("does not give Traditional Chinese readers Simplified Chinese", () => {
    expect(pickLocale(["zh-TW", "en"])).toBe("en");
    expect(pickLocale(["zh-Hant-HK", "ja"])).toBe("ja");
  });
});

it("does not wish Japanese readers good afternoon in the morning", () => {
  const { earlyMorning, morning } = TRANSLATIONS.ja.greetings;
  expect([...earlyMorning, ...morning].filter((greeting) => greeting.startsWith("こんにちは"))).toEqual([]);
});

// Chrome does not fall back from one Portuguese to the other, so both need their own file.
it("describes the extension in European Portuguese too", () => {
  const { extDescription } = JSON.parse(readFileSync("public/_locales/pt_PT/messages.json", "utf8"));
  expect(extDescription.message.length).toBeLessThanOrEqual(MAX_STORE_DESCRIPTION);
});

describe.each(Object.entries(TRANSLATIONS))("%s translation", (locale, messages) => {
  it("marks the name in every greeting as optional", () => {
    Object.values(messages.greetings)
      .flat()
      .forEach((greeting) => expect(greeting).toMatch(/^[^[\]{}]*\[[^[\]{}]*\{\{name\}\}[^[\]{}]*\][^[\]{}]*$/));
  });

  it("offers at least six different greetings for each time of day", () => {
    Object.values(messages.greetings).forEach((greetings) => {
      expect(new Set(greetings).size).toBe(greetings.length);
      expect(greetings.length).toBeGreaterThanOrEqual(6);
    });
  });

  it("has a store description Chrome will accept", () => {
    const folder = locale.replace("-", "_");
    const { extDescription } = JSON.parse(readFileSync(`public/_locales/${folder}/messages.json`, "utf8"));
    expect(extDescription.message.length).toBeGreaterThan(0);
    expect(extDescription.message.length).toBeLessThanOrEqual(MAX_STORE_DESCRIPTION);
  });
});
