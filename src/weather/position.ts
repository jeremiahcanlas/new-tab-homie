import { MINUTE_MS } from "../lib/time";
import type { Coordinates } from "./types";

const POSITION_OPTIONS: PositionOptions = {
  // High accuracy waits for GPS, which most computers do not have.
  enableHighAccuracy: false,
  timeout: 15_000,
  maximumAge: 30 * MINUTE_MS,
};
// Some systems call neither callback, and `timeout` does not cover every case.
const WATCHDOG_MS = 20_000;

export function requestPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    const watchdog = setTimeout(() => reject(new Error("Geolocation never answered")), WATCHDOG_MS);

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        clearTimeout(watchdog);
        resolve({ lat: coords.latitude, lon: coords.longitude });
      },
      (error) => {
        clearTimeout(watchdog);
        reject(new Error(error.message));
      },
      POSITION_OPTIONS
    );
  });
}
