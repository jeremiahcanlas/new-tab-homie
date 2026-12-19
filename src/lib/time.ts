import { useSyncExternalStore } from "react";
import { COPY, LOCALE } from "../config/copy";

export const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;
const TICK_MS = 1_000;

const subscribeToTicks = (onTick: () => void) => {
  const timer = setInterval(onTick, TICK_MS);
  return () => clearInterval(timer);
};

const currentMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

/** The current time to the minute. React skips the re-render while the minute is unchanged. */
export function useNow(): Date {
  return new Date(useSyncExternalStore(subscribeToTicks, currentMinute));
}

export function formatTime(date: Date, twelveHour: boolean, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    hour: twelveHour ? "numeric" : "2-digit",
    minute: "2-digit",
    hourCycle: twelveHour ? "h12" : "h23",
    timeZone,
  }).formatToParts(date);

  const valueOf = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${valueOf("hour")}:${valueOf("minute")}`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString(LOCALE, { weekday: "long", month: "long", day: "numeric" });
}

const relativeTime = new Intl.RelativeTimeFormat(LOCALE, { numeric: "always" });

export function formatAge(ms: number): string {
  if (ms < MINUTE_MS) return COPY.age.justNow;
  if (ms < HOUR_MS) return relativeTime.format(-Math.floor(ms / MINUTE_MS), "minute");
  if (ms < DAY_MS) return relativeTime.format(-Math.floor(ms / HOUR_MS), "hour");
  return relativeTime.format(-Math.floor(ms / DAY_MS), "day");
}

/**
 * How long ago `since` was, worded like "5 minutes ago". The exact time is read in the
 * store snapshot rather than during render, and React re-renders only when the wording
 * changes, so an age turns over on its own minute instead of the clock's.
 */
export function useAge(since: number): string {
  return useSyncExternalStore(subscribeToTicks, () => formatAge(Date.now() - since));
}
