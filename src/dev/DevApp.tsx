// Development only: main.tsx loads this when `import.meta.env.DEV` is true, so
// none of this folder is part of a production build.
import { useEffect, useState } from "react";
import App from "../App";
import { useNow } from "../lib/time";
import "./dev.css";
import { DevSelect } from "./DevSelect";
import { chosenLanguage, LANGUAGE_CHOICES, nameLanguage, switchLanguage } from "./language";
import { CONDITION_CODES, LIVE_CONTROLS, loadControls, saveControls, toPreview, WEATHER_CHOICES } from "./preview";
import type { DevControls } from "./preview";
import { fillSampleData, resetSavedData } from "./sampleData";

const MINUTES_PER_DAY = 24 * 60;
const SLIDER_STEP_MINUTES = 15;
const NOON = 12 * 60;

const CONDITIONS = Object.keys(CONDITION_CODES) as Array<keyof typeof CONDITION_CODES>;

const formatMinutes = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export default function DevApp() {
  const [controls, setControls] = useState(loadControls);
  useEffect(() => saveControls(controls), [controls]);
  const now = useNow();
  const update = (change: Partial<DevControls>) => setControls((current) => ({ ...current, ...change }));
  const isSample = controls.weather === "forecast" || controls.weather === "stale";

  return (
    <>
      <App preview={toPreview(controls, now)} />

      <details className="dev-panel" lang="en" open>
        <summary>Dev preview</summary>

        <DevSelect
          label="Language"
          value={chosenLanguage(window.location.search)}
          options={LANGUAGE_CHOICES}
          nameOption={nameLanguage}
          onChange={switchLanguage}
        />
        <DevSelect label="Weather" value={controls.weather} options={WEATHER_CHOICES} onChange={(weather) => update({ weather })} />
        <DevSelect label="Condition" value={controls.condition} options={CONDITIONS} onChange={(condition) => update({ condition, weather: isSample ? controls.weather : "forecast" })} />

        <label>
          Show city
          <input type="checkbox" checked={controls.showCity} onChange={(event) => update({ showCity: event.target.checked })} />
        </label>

        <label>
          Time of day {controls.minutes === null ? "(live)" : formatMinutes(controls.minutes)}
          <input
            type="range"
            min={0}
            max={MINUTES_PER_DAY - SLIDER_STEP_MINUTES}
            step={SLIDER_STEP_MINUTES}
            value={controls.minutes ?? NOON}
            onChange={(event) => update({ minutes: Number(event.target.value) })}
          />
        </label>

        <button type="button" onClick={() => setControls(LIVE_CONTROLS)}>
          Back to live
        </button>
        <button type="button" onClick={fillSampleData}>
          Fill sample data
        </button>
        <button type="button" onClick={resetSavedData}>
          Reset saved data
        </button>
      </details>
    </>
  );
}
