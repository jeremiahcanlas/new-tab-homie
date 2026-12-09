import { savedPosition } from "./entries";
import { isNumber, isRecord } from "./guards";
import { readEntry, removeKey, writeEntry } from "./storage";

const OLD_COORDINATES_KEY = "user_coords";
const OLD_DARK_MODE_KEY = "darkToggled";
const OLD_LOCATION_CACHE_PREFIX = "location_cache_";

const readOldCoordinates = () => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(OLD_COORDINATES_KEY) ?? "null");
    return isRecord(value) && isNumber(value.lat) && isNumber(value.lon)
      ? { lat: value.lat, lon: value.lon }
      : null;
  } catch {
    return null;
  }
};

/** Carries data over from version 0.14 and removes what is no longer used. Safe to repeat. */
export function migrateStorage(): void {
  const oldCoordinates = readOldCoordinates();
  if (oldCoordinates && !readEntry(savedPosition)) {
    writeEntry(savedPosition, { ...oldCoordinates, savedAt: 0 });
  }

  const staleKeys = Object.keys(localStorage).filter((key) => key.startsWith(OLD_LOCATION_CACHE_PREFIX));
  [OLD_COORDINATES_KEY, OLD_DARK_MODE_KEY, ...staleKeys].forEach(removeKey);
}
