export type Coordinates = { lat: number; lon: number };

export type City = Coordinates & { name: string; region?: string; country?: string };

/** `savedAt` and `fetchedAt` are milliseconds since the epoch. */
export type SavedPosition = Coordinates & { savedAt: number };

export type Forecast = {
  temperatureC: number;
  feelsLikeC: number;
  weatherCode: number;
  isDay: boolean;
  timeZone: string;
  sunrises: number[];
  sunsets: number[];
};

export type SavedForecast = Coordinates & { forecast: Forecast; fetchedAt: number };
