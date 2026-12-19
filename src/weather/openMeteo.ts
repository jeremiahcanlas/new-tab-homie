import { LOCALE } from "../config/copy";
import { isNumber, isNumberList, isRecord, isTimeZone } from "../lib/guards";
import type { City, Coordinates, Forecast } from "./types";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CITY_SEARCH_URL = "https://geocoding-api.open-meteo.com/v1/search";
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_CITY_RESULTS = 5;
const MS_PER_SECOND = 1_000;

// One controller for both the time limit and the caller's cancel. AbortSignal.any
// would be shorter, but it needs Chrome 116.
const getJson = async (baseUrl: string, params: Record<string, string>, signal?: AbortSignal): Promise<unknown> => {
  signal?.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, REQUEST_TIMEOUT_MS);
  signal?.addEventListener("abort", abort);

  try {
    const response = await fetch(`${baseUrl}?${new URLSearchParams(params)}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Open-Meteo request failed: ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
};

const toForecast = (body: unknown): Forecast => {
  const { timezone, current, daily } = isRecord(body) ? body : {};
  if (
    !isTimeZone(timezone) ||
    !isRecord(current) ||
    !isRecord(daily) ||
    !isNumber(current.temperature_2m) ||
    !isNumber(current.apparent_temperature) ||
    !isNumber(current.weather_code) ||
    !isNumberList(daily.sunrise) ||
    !isNumberList(daily.sunset)
  ) {
    throw new Error("Open-Meteo returned an unexpected forecast");
  }

  return {
    temperatureC: current.temperature_2m,
    feelsLikeC: current.apparent_temperature,
    weatherCode: current.weather_code,
    isDay: current.is_day === 1,
    timeZone: timezone,
    sunrises: daily.sunrise.map((seconds) => seconds * MS_PER_SECOND),
    sunsets: daily.sunset.map((seconds) => seconds * MS_PER_SECOND),
  };
};

const optionalText = (value: unknown) => (typeof value === "string" ? value : undefined);

const toCity = (result: unknown): City[] => {
  if (!isRecord(result)) return [];
  const { name, latitude, longitude, admin1, country } = result;
  if (typeof name !== "string" || !isNumber(latitude) || !isNumber(longitude)) return [];
  return [{ name, lat: latitude, lon: longitude, region: optionalText(admin1), country: optionalText(country) }];
};

export async function fetchForecast({ lat, lon }: Coordinates, signal?: AbortSignal): Promise<Forecast> {
  const params = {
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,apparent_temperature,weather_code,is_day",
    daily: "sunrise,sunset",
    past_days: "1",
    forecast_days: "2",
    timeformat: "unixtime",
    timezone: "auto",
  };
  return toForecast(await getJson(FORECAST_URL, params, signal));
}

// Place names come back in the page's language and are saved as they are. A chosen city keeps
// that language if the browser's language changes later, until the user chooses it again.
export async function searchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const params = { name: query, count: String(MAX_CITY_RESULTS), language: LOCALE.split("-")[0], format: "json" };
  const body = await getJson(CITY_SEARCH_URL, params, signal);
  return isRecord(body) && Array.isArray(body.results) ? body.results.flatMap(toCity) : [];
}
