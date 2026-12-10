import { chosenCity, useDeviceLocation } from "../lib/entries";
import { removeKey, writeEntry } from "../lib/storage";
import type { City } from "../weather/types";

export function chooseCity(city: City): void {
  writeEntry(chosenCity, city);
  writeEntry(useDeviceLocation, false);
}

export function setDeviceLocation(isOn: boolean): void {
  writeEntry(useDeviceLocation, isOn);
  if (isOn) removeKey(chosenCity.key);
}
