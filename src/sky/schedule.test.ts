import { describe, expect, it } from "vitest";
import { getDaylight, getSkyName } from "./daylight";
import { buildSkySchedule } from "./schedule";

const at = (hour: number, minute = 0) => new Date(2026, 11, 9, hour, minute).getTime();
const sun = { sunrises: [at(7, 40)], sunsets: [at(16, 40)], isDay: true };

describe("buildSkySchedule", () => {
  // The app's clock ticks in minutes, so every minute must match or a new tab changes colour as it loads.
  it("agrees with the app at every minute of the day", () => {
    const { start, changes } = buildSkySchedule(at(12), sun, false);
    const minutes = Array.from({ length: 24 * 60 }, (_, index) => index * 60_000);
    const different = minutes.filter((from) => {
      const scheduled = changes.filter(([since]) => since <= from).pop()?.[1];
      return scheduled !== getSkyName(getDaylight(start + from, sun), false);
    });
    expect(different).toEqual([]);
  });
});
