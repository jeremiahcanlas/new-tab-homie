import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { skySchedule } from "../lib/entries";
import { writeEntry } from "../lib/storage";
import { buildSkySchedule } from "./schedule";

// The real script that index.html runs before the app.
const runBootScript = new Function(readFileSync("public/boot.js", "utf8"));

const at = (iso: string) => Date.parse(`${iso}-05:00`);
const days = ["2026-12-08", "2026-12-09", "2026-12-10"];
const sun = {
  sunrises: days.map((day) => at(`${day}T07:39`)),
  sunsets: days.map((day) => at(`${day}T16:40`)),
  isDay: true,
};

const paintedAt = (iso: string) => {
  vi.setSystemTime(at(iso));
  runBootScript();
  return document.documentElement.dataset.sky;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  delete document.documentElement.dataset.sky;
});

describe("sky painted before the app loads", () => {
  it("matches the time of opening, not the time of saving", () => {
    writeEntry(skySchedule, buildSkySchedule(at("2026-12-09T12:00"), sun, false));
    expect(paintedAt("2026-12-09T12:30")).toBe("day");
    expect(paintedAt("2026-12-09T16:50")).toBe("dusk");
    expect(paintedAt("2026-12-09T23:00")).toBe("night");
    expect(paintedAt("2026-12-10T07:30")).toBe("dawn");
  });

  it("still follows the time of day several days later", () => {
    writeEntry(skySchedule, buildSkySchedule(at("2026-12-09T12:00"), sun, false));
    expect(paintedAt("2026-12-14T23:00")).toBe("night");
    expect(paintedAt("2026-12-14T12:30")).toBe("day");
  });

  it("keeps a grey sky grey", () => {
    writeEntry(skySchedule, buildSkySchedule(at("2026-12-09T12:00"), sun, true));
    expect(paintedAt("2026-12-09T12:30")).toBe("grey-day");
    expect(paintedAt("2026-12-09T23:00")).toBe("grey-night");
  });

  it.each([
    ["nothing is saved", null],
    ["the saved value is unreadable", "{not json"],
    ["the saved value has no changes", '{"start":0,"changes":[]}'],
  ])("does nothing when %s", (_label, saved) => {
    if (saved !== null) localStorage.setItem("skySchedule", saved);
    expect(() => runBootScript()).not.toThrow();
    expect(document.documentElement.dataset.sky).toBeUndefined();
  });
});
