import { useEffect } from "react";
import { skySchedule } from "../lib/entries";
import { writeEntry } from "../lib/storage";
import type { SunTimes } from "./daylight";
import { buildSkySchedule } from "./schedule";

/** Saves the coming day of skies, for the next tab to paint before the app loads. */
export function useRememberSky(sun: SunTimes | undefined, isGrey: boolean, isPreview: boolean): void {
  useEffect(() => {
    if (!isPreview) writeEntry(skySchedule, buildSkySchedule(Date.now(), sun, isGrey));
  }, [sun, isGrey, isPreview]);
}
