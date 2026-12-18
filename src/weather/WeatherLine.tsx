import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { COPY } from "../config/copy";
import { formatAge, useNow } from "../lib/time";
import { describeWeather, getWeatherKind } from "./kind";
import type { WeatherKind } from "./kind";
import { toDisplayTemperature } from "./temperature";
import type { WeatherState } from "./useWeather";

type ReadyState = Extract<WeatherState, { status: "ready" }>;

const DAY_ICONS: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};
const NIGHT_ICONS: Record<WeatherKind, LucideIcon> = { ...DAY_ICONS, clear: Moon, partly: CloudMoon };

const describeForecast = ({ forecast, cityName }: ReadyState, useCelsius: boolean) => {
  const temperature = toDisplayTemperature(forecast.temperatureC, useCelsius);
  const feelsLike = toDisplayTemperature(forecast.feelsLikeC, useCelsius);
  return [
    [`${temperature}°`, describeWeather(forecast.weatherCode)].filter(Boolean).join(" "),
    feelsLike === temperature ? undefined : COPY.weather.feelsLike(`${feelsLike}°`),
    cityName,
  ]
    .filter(Boolean)
    .join(COPY.listSeparator);
};

const WeatherIcon = ({ forecast }: { forecast: ReadyState["forecast"] }) => {
  const Icon = (forecast.isDay ? DAY_ICONS : NIGHT_ICONS)[getWeatherKind(forecast.weatherCode)];
  return <Icon aria-hidden="true" className="size-(--weather-icon-size) shrink-0" />;
};

const Age = ({ since }: { since: number }) => {
  // Re-renders each minute so the age stays current. The age itself uses the
  // exact time, because useNow rounds down to the minute.
  useNow();
  return (
    <span>
      {COPY.listSeparator}
      {formatAge(Date.now() - since)}
    </span>
  );
};

type WeatherLineProps = {
  state: WeatherState;
  useCelsius: boolean;
  onRetry: () => void;
  onSetCity: () => void;
};

const MESSAGES: Record<Exclude<WeatherState["status"], "ready">, string> = {
  finding: COPY.weather.finding,
  "no-position": COPY.weather.noPosition,
  "no-location-chosen": COPY.weather.noLocationChosen,
  failed: COPY.weather.failed,
};

export function WeatherLine({ state, useCelsius, onRetry, onSetCity }: WeatherLineProps) {
  const staleSince = state.status === "ready" ? state.staleSince : undefined;
  const canSetCity = state.status === "no-position" || state.status === "no-location-chosen";
  const canRetry = state.status === "no-position" || state.status === "failed" || staleSince !== undefined;

  return (
    <div className="weather-line">
      {state.status === "ready" && <WeatherIcon forecast={state.forecast} />}
      <span>
        {/* The age sits outside the live region, or it would be re-announced every minute. */}
        <span aria-live="polite">
          {state.status === "ready" ? describeForecast(state, useCelsius) : MESSAGES[state.status]}
        </span>
        {staleSince !== undefined && <Age since={staleSince} />}
      </span>
      {canSetCity && (
        <button type="button" className="chip-button" onClick={onSetCity}>
          {COPY.weather.setCity}
        </button>
      )}
      {canRetry && (
        <button type="button" className="chip-button" onClick={onRetry}>
          {COPY.weather.retry}
        </button>
      )}
    </div>
  );
}
