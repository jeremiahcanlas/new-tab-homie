import { describe, expect, it } from "vitest";
import { nextHighlight, NOTHING_HIGHLIGHTED } from "./highlight";

describe("nextHighlight", () => {
  it("starts at the first option going down and the last going up", () => {
    expect(nextHighlight(NOTHING_HIGHLIGHTED, 1, 4)).toBe(0);
    expect(nextHighlight(NOTHING_HIGHLIGHTED, -1, 4)).toBe(3);
  });

  it("moves one option at a time", () => {
    expect(nextHighlight(1, 1, 4)).toBe(2);
    expect(nextHighlight(2, -1, 4)).toBe(1);
  });

  it("wraps around at both ends", () => {
    expect(nextHighlight(3, 1, 4)).toBe(0);
    expect(nextHighlight(0, -1, 4)).toBe(3);
  });
});
