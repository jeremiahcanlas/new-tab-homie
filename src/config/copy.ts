import { en } from "./locales/en";
import type { Messages } from "./locales/en";

export type { Messages };

export const LOCALE = "en";

export const COPY: Messages = en;

export const CREDITS = {
  openMeteo: { name: "Open-Meteo", url: "https://open-meteo.com/" },
  geoNames: { name: "GeoNames", url: "https://www.geonames.org/" },
};
