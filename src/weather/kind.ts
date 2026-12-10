import weatherType from "../data/weatherType.json";

export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

// WMO weather codes: https://open-meteo.com/en/docs
const CODE_RANGES: ReadonlyArray<readonly [from: number, to: number, kind: WeatherKind]> = [
  [0, 0, "clear"],
  [1, 2, "partly"],
  [3, 3, "cloudy"],
  [45, 48, "fog"],
  [51, 67, "rain"],
  [71, 77, "snow"],
  [80, 82, "rain"],
  [85, 86, "snow"],
  [95, 99, "storm"],
];

const descriptions: Partial<Record<string, string>> = weatherType;

export function getWeatherKind(code: number): WeatherKind {
  return CODE_RANGES.find(([from, to]) => code >= from && code <= to)?.[2] ?? "cloudy";
}

export function describeWeather(code: number): string | undefined {
  return descriptions[String(code)]?.toLowerCase();
}

export function isGreySky(code: number): boolean {
  const kind = getWeatherKind(code);
  return describeWeather(code) !== undefined && kind !== "clear" && kind !== "partly";
}
