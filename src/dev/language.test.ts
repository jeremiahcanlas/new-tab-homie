import { describe, expect, it } from "vitest";
import { chosenLanguage, withLanguage } from "./language";

describe("dev language switch", () => {
  it("sets or clears ?lang, leaving the rest of the address alone", () => {
    expect(withLanguage("http://localhost:5173/?a=1", "ja")).toBe("http://localhost:5173/?a=1&lang=ja");
    expect(withLanguage("http://localhost:5173/?lang=ja", "browser")).toBe("http://localhost:5173/");
  });

  it("reads the choice back, including short forms typed by hand", () => {
    expect(chosenLanguage("")).toBe("browser");
    expect(chosenLanguage("?lang=pt")).toBe("pt-BR");
    expect(chosenLanguage("?lang=de")).toBe("de");
  });
});
