import type { SkySchedule } from "../sky/schedule";
import type { City, Forecast, SavedForecast, SavedPosition } from "../weather/types";
import { isNumber, isNumberList, isRecord, isTimeZone } from "./guards";
import type { StorageEntry } from "./storage";

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

const textEntry = (key: string): StorageEntry<string> => ({
  key,
  fallback: "",
  parse: (raw) => raw,
  serialize: (value) => value,
});

const booleanEntry = (key: string, fallback = false): StorageEntry<boolean> => ({
  key,
  fallback,
  parse: (raw) => (raw === "true" ? true : raw === "false" ? false : undefined),
  serialize: String,
});

const jsonEntry = <T>(key: string, fallback: T, isValid: (value: unknown) => value is T): StorageEntry<T> => ({
  key,
  fallback,
  parse: (raw) => {
    const value = parseJson(raw);
    return isValid(value) ? value : undefined;
  },
  serialize: (value) => JSON.stringify(value),
});

const hasCoordinates = (value: unknown): value is Record<string, unknown> & { lat: number; lon: number } =>
  isRecord(value) && isNumber(value.lat) && isNumber(value.lon);

const isCity = (value: unknown): value is City => hasCoordinates(value) && typeof value.name === "string";

const isSavedPosition = (value: unknown): value is SavedPosition => hasCoordinates(value) && isNumber(value.savedAt);

const isForecast = (value: unknown): value is Forecast =>
  isRecord(value) &&
  isNumber(value.temperatureC) &&
  isNumber(value.feelsLikeC) &&
  isNumber(value.weatherCode) &&
  typeof value.isDay === "boolean" &&
  isTimeZone(value.timeZone) &&
  isNumberList(value.sunrises) &&
  isNumberList(value.sunsets);

const isSavedForecast = (value: unknown): value is SavedForecast =>
  hasCoordinates(value) && isNumber(value.fetchedAt) && isForecast(value.forecast);

const isSkySchedule = (value: unknown): value is SkySchedule =>
  isRecord(value) && isNumber(value.start) && Array.isArray(value.changes);

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

// These five keys and their formats date from earlier releases: do not rename them.
export const username = textEntry("username");
export const useCelsius = booleanEntry("useCelsius");
export const twelveHourMode = booleanEntry("twelveHourMode");
export const enableSearch = booleanEntry("enableSearch");
export const enableQuote = booleanEntry("enableQuote");

export const useDeviceLocation = booleanEntry("useDeviceLocation", true);
export const chosenCity = jsonEntry<City | null>("chosenCity", null, isCity);
export const savedPosition = jsonEntry<SavedPosition | null>("savedPosition", null, isSavedPosition);
export const savedForecast = jsonEntry<SavedForecast | null>("savedForecast", null, isSavedForecast);
export const searchHistory = jsonEntry<string[]>("searchHistory", [], isTextList);
export const skySchedule = jsonEntry<SkySchedule | null>("skySchedule", null, isSkySchedule);
