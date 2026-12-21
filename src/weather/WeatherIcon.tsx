import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getWeatherKind } from "./kind";
import type { WeatherKind } from "./kind";
import type { Forecast } from "./types";

const DAY_ICONS: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};
const NIGHT_ICONS: Record<WeatherKind, LucideIcon> = { ...DAY_ICONS, clear: Moon, partly: CloudMoon };

export function WeatherIcon({ forecast }: { forecast: Forecast }) {
  const Icon = (forecast.isDay ? DAY_ICONS : NIGHT_ICONS)[getWeatherKind(forecast.weatherCode)];
  return <Icon aria-hidden="true" className="size-(--weather-icon-size) shrink-0" />;
}
