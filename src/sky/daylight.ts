import { DAY_MS, MINUTE_MS } from "../lib/time";

export type SkyPhase = "night" | "dawn" | "day" | "dusk";

/** The names used by the `data-sky` styles in index.css. */
export type SkyName = SkyPhase | "grey-day" | "grey-night";

export type SunTimes = { sunrises: number[]; sunsets: number[]; isDay: boolean };

export type Daylight = {
  phase: SkyPhase;
  isDaytime: boolean;
  /** How far the sun or moon is along the arc, 0 to 1. */
  progress: number;
  /** The moments at the two ends of the arc, when they are known. */
  arcStart?: number;
  arcEnd?: number;
};

const TWILIGHT_MS = 45 * MINUTE_MS;
const ASSUMED_SUNRISE_HOUR = 6;
const ASSUMED_SUNSET_HOUR = 18;

type SunDay = { sunrise: number; sunset: number };

const midpoint = (day: SunDay) => (day.sunrise + day.sunset) / 2;

const assumedDays = (now: number): SunDay[] =>
  [-1, 0, 1].map((offset) => {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    return {
      sunrise: date.setHours(ASSUMED_SUNRISE_HOUR, 0, 0, 0),
      sunset: date.setHours(ASSUMED_SUNSET_HOUR, 0, 0, 0),
    };
  });

// In polar regions Open-Meteo reports a day of zero length or of a full 24 hours.
const isPolar = (day: SunDay) => day.sunset <= day.sunrise || day.sunset - day.sunrise >= DAY_MS;

const nearestDay = (days: SunDay[], now: number) =>
  days.reduce((best, day) => (Math.abs(midpoint(day) - now) < Math.abs(midpoint(best) - now) ? day : best));

/** A saved forecast can be days old; yesterday's sun times are still a good guide. */
const shiftToToday = (days: SunDay[], now: number): SunDay[] => {
  const isCovered = now >= days[0].sunrise && now <= days[days.length - 1].sunset;
  if (isCovered) return days;

  const middle = days[Math.floor(days.length / 2)];
  const offset = Math.round((now - midpoint(middle)) / DAY_MS) * DAY_MS;
  return days.map((day) => ({ sunrise: day.sunrise + offset, sunset: day.sunset + offset }));
};

const phaseAt = (now: number, days: SunDay[], isDaytime: boolean): SkyPhase => {
  const isNear = (moment: number) => Math.abs(now - moment) <= TWILIGHT_MS;
  if (days.some((day) => isNear(day.sunrise))) return "dawn";
  if (days.some((day) => isNear(day.sunset))) return "dusk";
  return isDaytime ? "day" : "night";
};

const positionOnArc = (now: number, days: SunDay[]): Daylight => {
  const today = days.find((day) => now >= day.sunrise && now < day.sunset);
  const lastSunset = days.map((day) => day.sunset).filter((sunset) => sunset <= now).pop();
  const nextSunrise = days.map((day) => day.sunrise).find((sunrise) => sunrise > now);

  const arcStart = today?.sunrise ?? lastSunset ?? days[0].sunset - DAY_MS;
  const arcEnd = today?.sunset ?? nextSunrise ?? days[days.length - 1].sunrise + DAY_MS;
  const isDaytime = today !== undefined;

  return {
    phase: phaseAt(now, days, isDaytime),
    isDaytime,
    progress: Math.min(1, Math.max(0, (now - arcStart) / (arcEnd - arcStart))),
    arcStart,
    arcEnd,
  };
};

export function getDaylight(now: number, sun?: SunTimes): Daylight {
  const days = sun?.sunrises.map((sunrise, index) => ({ sunrise, sunset: sun.sunsets[index] ?? sunrise }));

  if (!sun || !days || days.length === 0) {
    const { phase, isDaytime, progress } = positionOnArc(now, assumedDays(now));
    return { phase, isDaytime, progress };
  }

  if (isPolar(nearestDay(days, now))) {
    return { phase: sun.isDay ? "day" : "night", isDaytime: sun.isDay, progress: 0.5 };
  }

  return positionOnArc(now, shiftToToday(days, now));
}

export function getSkyName({ phase }: Daylight, isGrey: boolean): SkyName {
  if (!isGrey) return phase;
  return phase === "night" ? "grey-night" : "grey-day";
}
