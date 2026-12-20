import { COPY } from "../config/copy";
import { Age } from "./Age";
import { describeWeather } from "./kind";
import { toDisplayTemperature } from "./temperature";
import type { WeatherState } from "./useWeather";
import { WeatherIcon } from "./WeatherIcon";

type ReadyState = Extract<WeatherState, { status: "ready" }>;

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
