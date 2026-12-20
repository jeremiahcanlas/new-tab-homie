import { useCallback, useEffect, useState } from "react";
import { chosenCity, savedForecast, savedPosition, useDeviceLocation } from "../lib/entries";
import { readEntry, useStoredValue, writeEntry } from "../lib/storage";
import { MINUTE_MS } from "../lib/time";
import { fetchForecast } from "./openMeteo";
import { requestPosition } from "./position";
import type { Coordinates, Forecast, SavedForecast, SavedPosition } from "./types";

const FORECAST_FRESH_MS = 15 * MINUTE_MS;

export type WeatherState =
  | { status: "finding" }
  /** `staleSince` is set when refreshing failed and this forecast is an older one. */
  | { status: "ready"; forecast: Forecast; cityName?: string; staleSince?: number }
  | { status: "no-position" }
  | { status: "no-location-chosen" }
  | { status: "failed" };

// `|| 0` turns -0 into 0. Without it a key built as "-0.00" is read back and rebuilt as "0.00".
const toKeyPart = (degrees: number) => (Number(degrees.toFixed(2)) || 0).toFixed(2);

/** Two decimals is about 1 km: close enough to share a forecast. */
const toPlaceKey = ({ lat, lon }: Coordinates) => `${toKeyPart(lat)},${toKeyPart(lon)}`;

const fromPlaceKey = (key: string): Coordinates => {
  const [lat, lon] = key.split(",").map(Number);
  return { lat, lon };
};

const newestFor = (placeKey: string, candidates: Array<SavedForecast | null>): SavedForecast | undefined =>
  candidates
    .flatMap((candidate) => (candidate && toPlaceKey(candidate) === placeKey ? [candidate] : []))
    .sort((a, b) => b.fetchedAt - a.fetchedAt)[0];

/** Counts the moments at which a forecast should be checked for staleness. */
const useStalenessChecks = () => {
  const [checkCount, setCheckCount] = useState(0);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") setCheckCount((count) => count + 1);
    };
    const timer = setInterval(check, FORECAST_FRESH_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return checkCount;
};

export function useWeather(): { state: WeatherState; retry: () => void } {
  const [city] = useStoredValue(chosenCity);
  const [isDeviceOn] = useStoredValue(useDeviceLocation);
  const [storedPosition] = useStoredValue(savedPosition);
  const [storedForecast] = useStoredValue(savedForecast);

  // Kept in memory too, so weather still appears when storage cannot be written.
  const [livePosition, setLivePosition] = useState<SavedPosition | null>(null);
  const [liveForecast, setLiveForecast] = useState<SavedForecast | null>(null);

  const [hasPositionFailed, setHasPositionFailed] = useState(false);
  const [failure, setFailure] = useState<{ placeKey: string; at: number } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const checkCount = useStalenessChecks();

  const shouldLocate = !city && isDeviceOn;
  const target = city ?? (isDeviceOn ? (livePosition ?? storedPosition) : null);
  const placeKey = target ? toPlaceKey(target) : null;

  useEffect(() => {
    if (!shouldLocate) return;
    let isCurrent = true;

    requestPosition().then(
      (coordinates) => {
        if (!isCurrent) return;
        const position = { ...coordinates, savedAt: Date.now() };
        writeEntry(savedPosition, position);
        setLivePosition(position);
        setHasPositionFailed(false);
      },
      () => {
        if (isCurrent) setHasPositionFailed(true);
      }
    );

    return () => {
      isCurrent = false;
    };
  }, [shouldLocate, attempt]);

  useEffect(() => {
    if (!placeKey) return;

    const known = newestFor(placeKey, [readEntry(savedForecast)]);
    // A negative age means the clock was ahead when this was saved, so fetch again.
    const age = known ? Date.now() - known.fetchedAt : undefined;
    if (age !== undefined && age >= 0 && age < FORECAST_FRESH_MS) return;

    const controller = new AbortController();
    const place = fromPlaceKey(placeKey);

    fetchForecast(place, controller.signal).then(
      (forecast) => {
        if (controller.signal.aborted) return;
        const result = { ...place, forecast, fetchedAt: Date.now() };
        writeEntry(savedForecast, result);
        setLiveForecast(result);
        setFailure(null);
      },
      () => {
        if (!controller.signal.aborted) setFailure({ placeKey, at: Date.now() });
      }
    );

    return () => controller.abort();
  }, [placeKey, attempt, checkCount]);

  const retry = useCallback(() => {
    setHasPositionFailed(false);
    setFailure(null);
    setAttempt((count) => count + 1);
  }, []);

  const toState = (): WeatherState => {
    if (!city && !isDeviceOn) return { status: "no-location-chosen" };
    if (!placeKey) return { status: hasPositionFailed ? "no-position" : "finding" };

    const failedAt = failure?.placeKey === placeKey ? failure.at : undefined;
    const match = newestFor(placeKey, [storedForecast, liveForecast]);
    if (!match) return { status: failedAt === undefined ? "finding" : "failed" };

    // Another tab may have saved a newer forecast since this one failed.
    const isStale = failedAt !== undefined && match.fetchedAt < failedAt;

    return {
      status: "ready",
      forecast: match.forecast,
      cityName: city?.name,
      staleSince: isStale ? match.fetchedAt : undefined,
    };
  };

  return { state: toState(), retry };
}
