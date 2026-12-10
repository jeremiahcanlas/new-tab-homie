import { Settings } from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";
import { COPY } from "./config/copy";
import { Greeting } from "./greeting/Greeting";
import { enableQuote, enableSearch, twelveHourMode, useCelsius } from "./lib/entries";
import { useStoredValue } from "./lib/storage";
import { formatDate, formatTime, useNow } from "./lib/time";
import { Quote } from "./quote/Quote";
import { SearchBar } from "./search/SearchBar";
import { getDaylight } from "./sky/daylight";
import { Sky } from "./sky/Sky";
import { SunArc } from "./sky/SunArc";
import { useRememberSky } from "./sky/useRememberSky";
import { isGreySky } from "./weather/kind";
import { useWeather } from "./weather/useWeather";
import type { WeatherState } from "./weather/useWeather";
import { WeatherLine } from "./weather/WeatherLine";

// Loaded the first time it is opened, to keep new tabs fast.
const SettingsPanel = lazy(() => import("./settings/SettingsPanel"));

/** Replaces what the page would show. Only the development preview panel passes this. */
export type AppPreview = { weather?: WeatherState; time?: Date };

export default function App({ preview }: { preview?: AppPreview }) {
  const { state: liveWeather, retry } = useWeather();
  const clock = useNow();
  const weather = preview?.weather ?? liveWeather;
  const now = preview?.time ?? clock;
  const [isCelsius] = useStoredValue(useCelsius);
  const [isTwelveHour] = useStoredValue(twelveHourMode);
  const [isSearchOn] = useStoredValue(enableSearch);
  const [isQuoteOn] = useStoredValue(enableQuote);
  /** `null` until the panel has been opened once. */
  const [panel, setPanel] = useState<{ open: boolean; focusCity: boolean } | null>(null);
  const gearRef = useRef<HTMLButtonElement>(null);

  const forecast = weather.status === "ready" ? weather.forecast : undefined;
  const daylight = getDaylight(now.getTime(), forecast);
  const isGrey = forecast !== undefined && isGreySky(forecast.weatherCode);
  useRememberSky(forecast, isGrey, preview?.time !== undefined || preview?.weather !== undefined);

  return (
    <Sky daylight={daylight} isGrey={isGrey}>
      <main className="page">
        {/* The greeting sits up here, where the arc can't run through a long one. */}
        <header className="page-header">
          {/* The key picks a new greeting when the previewed hour changes. */}
          <Greeting key={preview?.time?.getHours()} date={now} />
          <button
            ref={gearRef}
            type="button"
            className="icon-button"
            aria-label={COPY.settings.open}
            onClick={() => setPanel({ open: true, focusCity: false })}
          >
            <Settings aria-hidden="true" className="size-6" />
          </button>
        </header>

        <SunArc daylight={daylight} timeZone={forecast?.timeZone} twelveHour={isTwelveHour}>
          <p>{formatDate(now)}</p>
          <p className="clock">{formatTime(now, isTwelveHour)}</p>
          <WeatherLine
            state={weather}
            useCelsius={isCelsius}
            onRetry={retry}
            onSetCity={() => setPanel({ open: true, focusCity: true })}
          />
        </SunArc>

        {isSearchOn && <SearchBar />}
        {isQuoteOn && <Quote />}
      </main>

      {panel && (
        <Suspense fallback={null}>
          <SettingsPanel
            open={panel.open}
            onOpenChange={(open) => setPanel({ open, focusCity: false })}
            focusCity={panel.focusCity}
            returnFocusRef={gearRef}
          />
        </Suspense>
      )}
    </Sky>
  );
}
