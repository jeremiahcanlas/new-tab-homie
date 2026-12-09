import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const WCAG_AA_TEXT_RATIO = 4.5;

const relativeLuminance = (hex: string) => {
  const [red, green, blue] = [0, 2, 4].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const stops = [
  ...readFileSync("src/index.css", "utf8").matchAll(
    /--sky-(?:night|dawn|day|dusk|grey-day|grey-night)-[1-3]:\s*#([0-9a-f]{6})/g
  ),
].map((match) => match[1]);

describe("sky colours", () => {
  it("defines three stops for each of the six skies", () => {
    expect(stops).toHaveLength(18);
  });

  it("keeps white text readable on every stop", () => {
    const unreadable = stops.filter((hex) => 1.05 / (relativeLuminance(hex) + 0.05) < WCAG_AA_TEXT_RATIO);
    expect(unreadable).toEqual([]);
  });
});
