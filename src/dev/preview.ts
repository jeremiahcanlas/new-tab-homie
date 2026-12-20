import type { AppPreview } from "../App";
import { isRecord } from "../lib/guards";
import { MINUTE_MS } from "../lib/time";
import type { WeatherState } from "../weather/useWeather";

export const WEATHER_CHOICES = [
  "live",
  "forecast",
  "stale",
  "finding",
  "no-position",
  "no-location-chosen",
  "failed",
] as const;

export const CONDITION_CODES = {
  clear: 0,
  partly: 2,
  cloudy: 3,
  fog: 45,
  rain: 63,
  snow: 73,
  storm: 95,
  unknown: 999,
} as const;

type Condition = keyof typeof CONDITION_CODES;

const isCondition = (value: unknown): value is Condition =>
  typeof value === "string" && Object.hasOwn(CONDITION_CODES, value);

export const CONDITIONS: Condition[] = Object.keys(CONDITION_CODES).filter(isCondition);

export type DevControls = {
  weather: (typeof WEATHER_CHOICES)[number];
  condition: Condition;
  showCity: boolean;
  /** Minutes after midnight, or `null` to follow the real clock. */
  minutes: number | null;
};

export const LIVE_CONTROLS: DevControls = { weather: "live", condition: "clear", showCity: false, minutes: null };

const STORAGE_KEY = "devControls";

const isDevControls = (value: unknown): value is DevControls =>
  isRecord(value) &&
  WEATHER_CHOICES.some((choice) => choice === value.weather) &&
  isCondition(value.condition) &&
  typeof value.showCity === "boolean" &&
  (value.minutes === null || typeof value.minutes === "number");

/** The panel's settings are kept for this tab, so they survive the reload a language switch needs. */
export function loadControls(): DevControls {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    return isDevControls(saved) ? saved : LIVE_CONTROLS;
  } catch {
    return LIVE_CONTROLS;
  }
}

export function forgetControls(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function saveControls(controls: DevControls): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(controls));
}

const SAMPLE_CITY = "Toronto";
const SAMPLE_SUNRISE_HOUR = 7;
const SAMPLE_SUNSET_HOUR = 17;
const STALE_AGE_MS = 2 * 60 * MINUTE_MS;

const atHour = (date: Date, dayOffset: number, hour: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayOffset, hour).getTime();

const sampleForecast = ({ weather, condition, showCity }: DevControls, time: Date): WeatherState => ({
  status: "ready",
  cityName: showCity ? SAMPLE_CITY : undefined,
  staleSince: weather === "stale" ? Date.now() - STALE_AGE_MS : undefined,
  forecast: {
    temperatureC: 3,
    feelsLikeC: -1,
    weatherCode: CONDITION_CODES[condition],
    isDay: time.getHours() >= SAMPLE_SUNRISE_HOUR && time.getHours() < SAMPLE_SUNSET_HOUR,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    sunrises: [-1, 0, 1].map((offset) => atHour(time, offset, SAMPLE_SUNRISE_HOUR)),
    sunsets: [-1, 0, 1].map((offset) => atHour(time, offset, SAMPLE_SUNSET_HOUR)),
  },
});

const toWeather = (controls: DevControls, time: Date): WeatherState | undefined => {
  const { weather } = controls;
  if (weather === "live") return undefined;
  if (weather === "forecast" || weather === "stale") return sampleForecast(controls, time);
  return { status: weather };
};

export function toPreview(controls: DevControls, now: Date): AppPreview {
  const time =
    controls.minutes === null
      ? undefined
      : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, controls.minutes);

  return { time, weather: toWeather(controls, time ?? now) };
}
