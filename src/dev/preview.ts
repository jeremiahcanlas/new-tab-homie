import type { AppPreview } from "../App";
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

export type DevControls = {
  weather: (typeof WEATHER_CHOICES)[number];
  condition: keyof typeof CONDITION_CODES;
  showCity: boolean;
  /** Minutes after midnight, or `null` to follow the real clock. */
  minutes: number | null;
};

export const LIVE_CONTROLS: DevControls = { weather: "live", condition: "clear", showCity: false, minutes: null };

const SAMPLE_CITY = "Toronto";
const SAMPLE_SUNRISE_HOUR = 7;
const SAMPLE_SUNSET_HOUR = 17;
const STALE_AGE_MS = 2 * 60 * 60_000;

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
