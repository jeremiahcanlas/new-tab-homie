import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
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

const Message = ({ text, children }: { text: string; children?: ReactNode }) => (
  <>
    <span>{text}</span>
    {children}
  </>
);

const Forecast = ({ state, useCelsius, retryButton }: { state: ReadyState; useCelsius: boolean; retryButton: ReactNode }) => {
  // Re-renders each minute so the age below stays current. The age itself uses the
  // exact time, because useNow rounds down to the minute.
  useNow();
  const { forecast, cityName, staleSince } = state;
  const temperature = toDisplayTemperature(forecast.temperatureC, useCelsius);
  const feelsLike = toDisplayTemperature(forecast.feelsLikeC, useCelsius);
  const description = describeWeather(forecast.weatherCode);
  const Icon = (forecast.isDay ? DAY_ICONS : NIGHT_ICONS)[getWeatherKind(forecast.weatherCode)];

  const line = [
    [`${temperature}°`, description].filter(Boolean).join(" "),
    feelsLike === temperature ? undefined : `${COPY.weather.feelsLike} ${feelsLike}°`,
    cityName,
    staleSince === undefined ? undefined : formatAge(Date.now() - staleSince),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span>{line}</span>
      {staleSince !== undefined && retryButton}
    </>
  );
};

type WeatherLineProps = {
  state: WeatherState;
  useCelsius: boolean;
  onRetry: () => void;
  onSetCity: () => void;
};

export function WeatherLine({ state, useCelsius, onRetry, onSetCity }: WeatherLineProps) {
  const retryButton = (
    <button type="button" className="chip-button" onClick={onRetry}>
      {COPY.weather.retry}
    </button>
  );
  const setCityButton = (
    <button type="button" className="chip-button" onClick={onSetCity}>
      {COPY.weather.setCity}
    </button>
  );

  const content: Record<Exclude<WeatherState["status"], "ready">, ReactNode> = {
    finding: <Message text={COPY.weather.finding} />,
    "no-position": (
      <Message text={COPY.weather.noPosition}>
        {setCityButton}
        {retryButton}
      </Message>
    ),
    "no-location-chosen": <Message text={COPY.weather.noLocationChosen}>{setCityButton}</Message>,
    failed: <Message text={COPY.weather.failed}>{retryButton}</Message>,
  };

  return (
    <div aria-live="polite" className="weather-line">
      {state.status === "ready" ? (
        <Forecast state={state} useCelsius={useCelsius} retryButton={retryButton} />
      ) : (
        content[state.status]
      )}
    </div>
  );
}
