import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("fonts inside the extension", () => {
  // Chrome gives extension pages its own body font and a 75% size; web pages never get it,
  // so nothing else here or on the dev server would notice if this rule went missing.
  it("overrides Chrome's body font from outside the cascade layers", () => {
    const css = readFileSync("src/index.css", "utf8");
    const outsideLayers = css.replace(/^@(layer|theme|media|keyframes)[^{]*\{[\s\S]*?^\}$/gm, "");
    expect(outsideLayers).toMatch(/html body \{\s*font-family: var\(--font-sans\);\s*font-size: 100%;\s*\}/);
  });
});
