import { DAY_MS, MINUTE_MS } from "../lib/time";
import { getDaylight, getSkyName } from "./daylight";
import type { SkyName, SunTimes } from "./daylight";

/** A day of sky changes: each is [milliseconds after `start`, sky]. Read by public/boot.js. */
export type SkySchedule = { start: number; changes: Array<[from: number, sky: SkyName]> };

export function buildSkySchedule(now: number, sun: SunTimes | undefined, isGrey: boolean): SkySchedule {
  const start = Math.floor(now / MINUTE_MS) * MINUTE_MS;
  const changes: SkySchedule["changes"] = [];

  // Every minute, like the app's clock, so the two never disagree about the sky.
  for (let from = 0; from < DAY_MS; from += MINUTE_MS) {
    const sky = getSkyName(getDaylight(start + from, sun), isGrey);
    if (changes[changes.length - 1]?.[1] !== sky) changes.push([from, sky]);
  }

  return { start, changes };
}
