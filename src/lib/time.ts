import { useSyncExternalStore } from "react";
import { COPY } from "../config/copy";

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
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export function formatAge(ms: number): string {
  const { justNow, ago } = COPY.age;
  if (ms < MINUTE_MS) return justNow;
  if (ms < HOUR_MS) return ago(Math.floor(ms / MINUTE_MS), "minute");
  if (ms < DAY_MS) return ago(Math.floor(ms / HOUR_MS), "hour");
  return ago(Math.floor(ms / DAY_MS), "day");
}
