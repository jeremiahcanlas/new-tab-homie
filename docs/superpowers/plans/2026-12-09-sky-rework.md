# Sun Path Rework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the New Tab Homie extension with a "sun path" sky design, weather that is never blank, recent searches and a clean, tested codebase.

**Architecture:** Settings and caches live in `localStorage` behind typed entries read with `useSyncExternalStore`, which also gives cross-tab sync, so the React context goes away. Pure functions decide sky, sun position and formatting; one `useWeather` hook owns location and forecast; components only render. New code is built beside the old, then swapped in (Task 8).

**Tech Stack:** React 19, TypeScript 5.8, Vite 7, Tailwind 4, Vitest 3, Testing Library, `radix-ui`, `lucide-react`, `@fontsource-variable/figtree`, Open-Meteo.

**Spec:** `docs/superpowers/specs/2026-12-09-sky-rework-design.md`

## Global Constraints

- Branch `rework`. Never commit to `main`; do not push.
- Manifest V3; permissions stay exactly `["geolocation", "search"]`.
- Existing keys keep names and formats: `username` (raw string), `useCelsius`, `twelveHourMode`, `enableSearch`, `enableQuote` (`"true"`/`"false"`). Defaults: `""`, `false`, `false`, `false`, `false`.
- No third-party requests except `api.open-meteo.com` and `geocoding-api.open-meteo.com`.
- There is no default city.
- First-load JavaScript at most 90,000 bytes gzipped. No animation, state or data-fetching library.
- All text meets WCAG AA (4.5:1) on every sky. Visible focus on every control. Respect `prefers-reduced-motion`.
- All UI copy lives in `src/config/copy.ts`.
- No `any`, `!`, `as unknown as`, lint-disable comments or `console.log`. `import type` for types. List keys are stable.
- Commit messages carry no AI attribution.
- Every task ends with `npm run lint && npx tsc -b && npx vitest run` passing.

## Review Focus

- The browser calls neither geolocation callback: the weather line must leave "Finding your weather…" (Task 4).
- A request hangs on a bad network: it must give up and offer **Try again** (Task 4).
- The city changes while a forecast is in flight: the old city's result must be ignored (Task 5).
- The saved forecast is days old (laptop was closed): the sun must still be on the arc (Task 3).
- Enter pressed while composing Japanese or Chinese text must not search (Task 6).

## File Structure

```
src/
  config/copy.ts            all UI strings
  lib/storage.ts            typed localStorage entries + useStoredValue
  lib/entries.ts            every storage key
  lib/migrate.ts            one-time cleanup of old keys
  lib/time.ts               useNow, formatTime, formatDate, formatAge
  sky/daylight.ts           phase, arc progress
  sky/Sky.tsx  SunArc.tsx   background and arc
  weather/types.ts  kind.ts  openMeteo.ts  position.ts  useWeather.ts  WeatherLine.tsx
  search/history.ts  SearchBar.tsx  runSearch.ts
  settings/SettingsPanel.tsx  CityPicker.tsx  locationChoice.ts
  greeting/greeting.ts      Greeting.tsx
  quote/Quote.tsx
  App.tsx  main.tsx  index.css
  data/                     unchanged
  test/setup.ts
```

Tests sit beside the file they test as `*.test.ts(x)`.

---

### Task 1: Clean, green baseline

**Files:**
- Delete: `src/components/Location/`, `src/hooks/location/`, `src/services/location/`, `src/services/quote/` (git tracks `QuoteService.ts`; use `git rm -r`), `src/services/weather/weatherService.test.ts` (8 stale failures; replaced in Task 4)
- Modify: `package.json`, `vite.config.ts`, `sync-version.js`, `tsconfig.json`, `.env.local` (untracked)
- Create: `scripts/check-bundle.mjs`, `.github/workflows/ci.yml`, `.nvmrc`

**Interfaces:**
- Produces: `npm run build` (always production), `npm run check:bundle`.

- [ ] **Step 1:** Delete the files above. Remove the `LocationPin` export from `src/assets/vectors/index.tsx` and `LocationData` from `src/types/index.ts`.
- [ ] **Step 2:** Remove the dev proxy from `vite.config.ts`; import `defineConfig` from `vitest/config`; set `setupFiles: "./src/test/setup.ts"`. Cut `sync-version.js` down to the manifest update. Remove the dead `compilerOptions` from `tsconfig.json`. Delete the `NODE_ENV` line in `.env.local`.
- [ ] **Step 3:** Write `scripts/check-bundle.mjs`. It reads `dist/index.html`, gzips every `.js` file referenced by a `script` or `modulepreload` tag, and exits 1 if the total exceeds `MAX_GZIP_BYTES = 90_000` or any file contains `Download the React DevTools` (development React).
- [ ] **Step 4:** Set scripts `"build": "tsc -b && NODE_ENV=production vite build"` and `"check:bundle": "node scripts/check-bundle.mjs"`.
- [ ] **Step 5:** Prove the check works: `npx vite build --mode development && NODE_ENV=development npx vite build && npm run check:bundle` → exit 1. Then `npm run build && npm run check:bundle` → exit 0.
- [ ] **Step 6:** Verify and install packages. For `radix-ui`, `lucide-react`, `@fontsource-variable/figtree` confirm publisher repository and license with `npm view <name> repository.url license`, then `npm install` them. Move `tailwindcss` and `@tailwindcss/vite` to `devDependencies`. Run `npm audit fix` (no `--force`), then `npm audit` → `found 0 vulnerabilities`.
- [ ] **Step 7:** `.nvmrc` = `22`. CI on push and pull request: `npm ci`, `npm run lint`, `npx tsc -b`, `npx vitest run`, `npm run build`, `npm run check:bundle`.
- [ ] **Step 8:** `npm run lint && npx tsc -b && npx vitest run` → all pass. Commit `chore: clean baseline, production-only builds, CI`.

### Task 2: Typed storage and migration

**Files:** Create `src/lib/storage.ts`, `src/lib/entries.ts`, `src/lib/migrate.ts`, `src/weather/types.ts` + tests. Modify `src/test/setup.ts` (clear `localStorage` after each test).

**Interfaces (produces):**

```ts
// weather/types.ts
type Coordinates = { lat: number; lon: number };
type City = Coordinates & { name: string; region?: string; country?: string };
type SavedPosition = Coordinates & { savedAt: number };               // ms
type Forecast = {
  temperatureC: number; feelsLikeC: number; weatherCode: number; isDay: boolean;
  timeZone: string; sunrises: number[]; sunsets: number[];            // ms
};
type SavedForecast = Coordinates & { forecast: Forecast; fetchedAt: number };

// lib/storage.ts
type StorageEntry<T> = { key: string; fallback: T; parse: (raw: string) => T | undefined; serialize: (value: T) => string };
function readEntry<T>(entry: StorageEntry<T>): T;
function writeEntry<T>(entry: StorageEntry<T>, value: T): void;
function useStoredValue<T>(entry: StorageEntry<T>): [T, (value: T) => void];

// lib/entries.ts
username: StorageEntry<string>
useCelsius, twelveHourMode, enableSearch, enableQuote, useDeviceLocation: StorageEntry<boolean>  // device defaults true
chosenCity: StorageEntry<City | null>            // key "chosenCity"
savedPosition: StorageEntry<SavedPosition | null>
savedForecast: StorageEntry<SavedForecast | null>
searchHistory: StorageEntry<string[]>

// lib/migrate.ts
function migrateStorage(): void;
```

- [ ] **Step 1: Failing tests.**

```ts
it("falls back for unreadable or wrong-shaped values", () => {
  localStorage.setItem("useCelsius", "yes");
  localStorage.setItem("chosenCity", "{}");
  localStorage.setItem("searchHistory", "{not json");
  localStorage.setItem("savedForecast", JSON.stringify({ lat: 1, lon: 2, fetchedAt: 0, forecast: { timeZone: "Nope/Nowhere" } }));
  expect(readEntry(useCelsius)).toBe(false);
  expect(readEntry(chosenCity)).toBeNull();
  expect(readEntry(searchHistory)).toEqual([]);
  expect(readEntry(savedForecast)).toBeNull();
});
it("does not throw when storage is full", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
  expect(() => writeEntry(username, "Sam")).not.toThrow();
});
it("updates when another tab changes a value, including clearing it", () => {
  writeEntry(username, "Sam");
  const { result } = renderHook(() => useStoredValue(username));
  act(() => {
    localStorage.setItem("username", "");
    window.dispatchEvent(new StorageEvent("storage", { key: "username" }));
  });
  expect(result.current[0]).toBe("");
});
it("migrates old keys once and keeps settings", () => {
  localStorage.setItem("user_coords", '{"lat":43.65,"lon":-79.38}');
  localStorage.setItem("darkToggled", "true");
  localStorage.setItem("location_cache_43.65_-79.38", "{}");
  localStorage.setItem("username", "Sam");
  migrateStorage(); migrateStorage();
  expect(readEntry(savedPosition)).toEqual({ lat: 43.65, lon: -79.38, savedAt: 0 });
  expect(Object.keys(localStorage).sort()).toEqual(["savedPosition", "username"]);
});
```

- [ ] **Step 2:** `npx vitest run src/lib` → FAIL (modules missing).
- [ ] **Step 3:** Implement. `useStoredValue` uses `useSyncExternalStore`; `getSnapshot` must return the same object while the raw string is unchanged (cache by raw string) or React loops. Writes notify same-tab subscribers; the `storage` event covers other tabs. Parsers use type guards; `timeZone` is validated by constructing an `Intl.DateTimeFormat`.
- [ ] **Step 4:** Tests pass. Commit `feat: typed storage with cross-tab sync and migration`.

### Task 3: Time, daylight and sky logic

**Files:** Create `src/lib/time.ts`, `src/sky/daylight.ts`, `src/weather/kind.ts` + tests; add sky colour variables to `src/index.css`; test `src/sky/contrast.test.ts`.

**Interfaces (produces):**

```ts
function useNow(): Date;                       // re-renders once per minute, not per second
function formatTime(date: Date, twelveHour: boolean, timeZone?: string): string; // no AM/PM
function formatDate(date: Date): string;       // "Wednesday, December 9"
function formatAge(ms: number): string;

type SkyPhase = "night" | "dawn" | "day" | "dusk";
type SunTimes = { sunrises: number[]; sunsets: number[]; isDay: boolean };
type Daylight = { phase: SkyPhase; isDaytime: boolean; progress: number; arcStart?: number; arcEnd?: number };
function getDaylight(now: number, sun?: SunTimes): Daylight;

type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";
function getWeatherKind(code: number): WeatherKind;   // unknown -> "cloudy"
function isGreySky(code: number): boolean;            // 3, 45, 48, and known codes >= 51
function describeWeather(code: number): string | undefined; // lower-cased from weatherType.json
```

Rules for `getDaylight`:
- Daytime when `sunrise <= now < sunset` for some day; `arcStart/End` are that sunrise and sunset. Otherwise night; they are the previous sunset and next sunrise.
- `dawn`/`dusk` within 45 minutes either side of a sunrise/sunset.
- Polar (Open-Meteo returns `sunset - sunrise` of 0, or of 24 hours): phase from `isDay`, `progress 0.5`, no arc times.
- `now` outside the supplied days: shift all times by whole days first.
- No `sun`: assume 06:00–18:00 device time and return no arc times.

- [ ] **Step 1: Failing tests.**

```ts
const at = (iso: string) => Date.parse(iso + "-05:00");
const DAY = 86_400_000;
const days = ["2026-12-08", "2026-12-09", "2026-12-10"];
const sun = { sunrises: days.map(d => at(`${d}T07:39`)), sunsets: days.map(d => at(`${d}T16:40`)), isDay: true };

expect(getDaylight(at("2026-12-09T12:09:30"), sun)).toMatchObject({ phase: "day", progress: 0.5 });
expect(getDaylight(at("2026-12-09T07:00"), sun)).toMatchObject({ phase: "dawn", isDaytime: false });
expect(getDaylight(at("2026-12-09T16:42"), sun)).toMatchObject({ phase: "dusk", isDaytime: false, arcStart: at("2026-12-09T16:40"), arcEnd: at("2026-12-10T07:39") });
expect(getDaylight(at("2026-12-09T23:00"), sun).phase).toBe("night");
// five days stale
expect(getDaylight(at("2026-12-14T12:09:30"), sun)).toMatchObject({ phase: "day", progress: 0.5 });
// polar night and polar day
const midnight = at("2026-12-09T00:00");
expect(getDaylight(midnight + DAY / 2, { sunrises: [midnight], sunsets: [midnight], isDay: false })).toEqual({ phase: "night", isDaytime: false, progress: 0.5 });
expect(getDaylight(midnight + DAY / 2, { sunrises: [midnight], sunsets: [midnight + DAY], isDay: true })).toEqual({ phase: "day", isDaytime: true, progress: 0.5 });
// no data
expect(getDaylight(new Date(2026, 11, 9, 12).getTime())).toEqual({ phase: "day", isDaytime: true, progress: 0.5 });

const when = new Date("2026-12-09T21:05:00Z");
expect(formatTime(when, false, "America/Toronto")).toBe("16:05");
expect(formatTime(when, true, "America/Toronto")).toBe("4:05");
expect(formatTime(new Date("2026-12-09T05:05:00Z"), false, "America/Toronto")).toBe("00:05");
expect(formatAge(30_000)).toBe("just now");
expect(formatAge(5 * 60_000)).toBe("5 minutes ago");
expect(formatAge(3_600_000)).toBe("1 hour ago");
expect(formatAge(2 * 3_600_000)).toBe("2 hours ago");
expect(formatAge(3 * DAY)).toBe("3 days ago");
expect(describeWeather(71)).toBe("light snow");
expect(describeWeather(999)).toBeUndefined();
expect(isGreySky(1)).toBe(false);
expect(isGreySky(61)).toBe(true);
```

`useNow` test: with fake timers, advancing 59 s within one minute causes no re-render; crossing the minute causes one.

`contrast.test.ts` reads `src/index.css`, collects every `--sky-(night|dawn|day|dusk|grey-day|grey-night)-[1-3]: #rrggbb`, expects 18 matches, and expects white to reach 4.5:1 against each.

- [ ] **Step 2:** `npx vitest run src/sky src/lib src/weather` → FAIL.
- [ ] **Step 3:** Implement. Use `Intl.DateTimeFormat(...).formatToParts` with `hourCycle` and drop the `dayPeriod` part. Start gradient colours from the mockup hues (navy to mauve to rose) and darken the lower stops until the contrast test passes.
- [ ] **Step 4:** Tests pass. Commit `feat: daylight, sky colours and time formatting`.

### Task 4: Open-Meteo and device position

**Files:** Create `src/weather/openMeteo.ts`, `src/weather/position.ts` + tests.

**Interfaces:**
- Consumes: `Coordinates`, `City`, `Forecast`.
- Produces:

```ts
const REQUEST_TIMEOUT_MS = 10_000;
function fetchForecast(at: Coordinates, signal?: AbortSignal): Promise<Forecast>; // rejects on any failure
function searchCities(query: string, signal?: AbortSignal): Promise<City[]>;     // [] when no results; rejects on failure
const POSITION_TIMEOUT_MS = 15_000;
const POSITION_WATCHDOG_MS = 20_000;
function requestPosition(): Promise<Coordinates>;
```

Forecast URL `https://api.open-meteo.com/v1/forecast` with `latitude`, `longitude`, `current=temperature_2m,apparent_temperature,weather_code,is_day`, `daily=sunrise,sunset`, `past_days=1`, `forecast_days=2`, `timeformat=unixtime`, `timezone=auto`. Times arrive in seconds. City URL `https://geocoding-api.open-meteo.com/v1/search` with `name`, `count=5`, `language=en`, `format=json`; map `latitude/longitude/name/admin1/country`.

- [ ] **Step 1: Failing tests** (stub `fetch` and `navigator.geolocation`):
  - `maps a forecast`: response `{ timezone: "America/Toronto", current: { temperature_2m: 4.1, apparent_temperature: 0.3, weather_code: 0, is_day: 0 }, daily: { sunrise: [1, 2, 3], sunset: [4, 5, 6] } }` → `{ temperatureC: 4.1, feelsLikeC: 0.3, weatherCode: 0, isDay: false, timeZone: "America/Toronto", sunrises: [1000, 2000, 3000], sunsets: [4000, 5000, 6000] }`, and the requested URL contains each parameter above.
  - `rejects` for: HTTP 500, thrown network error, and a 200 with `current` missing (never `NaN`).
  - `gives up on a hanging request`: `fetch` that only rejects when its signal aborts; assert the signal passed to `fetch` aborts (stub `AbortSignal.timeout` to a controller you abort).
  - `searchCities`: maps one result; `{}` response → `[]`; HTTP 400 → rejects.
  - `requestPosition` calls `getCurrentPosition` with `{ enableHighAccuracy: false, timeout: 15000, maximumAge: 1800000 }`; resolves `{ lat, lon }`; rejects on error callback; rejects when `navigator.geolocation` is missing.
  - `rejects when neither callback fires`: fake timers, advance 20,000 ms, expect rejection.
- [ ] **Step 2:** `npx vitest run src/weather` → FAIL.
- [ ] **Step 3:** Implement with `AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])` and type guards on the JSON.
- [ ] **Step 4:** Pass. Commit `feat: forecast, city search and position requests`.

### Task 5: `useWeather` and the weather line

**Files:** Create `src/weather/useWeather.ts`, `src/weather/WeatherLine.tsx`, `src/config/copy.ts` + tests.

**Interfaces:**
- Consumes: entries (Task 2), `fetchForecast`, `requestPosition` (Task 4), `formatAge`, `describeWeather`, `getWeatherKind` (Task 3).
- Produces:

```ts
const FORECAST_FRESH_MS = 15 * 60_000;
type WeatherState =
  | { status: "finding" }
  | { status: "ready"; forecast: Forecast; cityName?: string; staleSince?: number } // staleSince = fetchedAt when refresh failed
  | { status: "no-position" }
  | { status: "no-location-chosen" }
  | { status: "failed" };
function useWeather(): { state: WeatherState; retry: () => void };
function toDisplayTemperature(celsius: number, useCelsius: boolean): number; // rounded, never -0
function WeatherLine(props: { state: WeatherState; useCelsius: boolean; onRetry: () => void; onSetCity: () => void }): JSX.Element;
```

Location order: chosen city (device is not requested); else device if `useDeviceLocation`, falling back to `savedPosition` on failure and saving each success; else `no-location-chosen`. The first render uses storage only (city or saved position plus a matching saved forecast). Positions match when both coordinates agree to 2 decimals. Fetch when there is no matching forecast or it is older than `FORECAST_FRESH_MS`; check again on `visibilitychange` to visible.

Copy (exact): `Finding your weather…`, `Can't find your location.`, `Choose a city to see the weather.`, `Couldn't load the weather.`, buttons `Set your city`, `Try again`. Ready line: `3° light snow`, then `, feels like -1°` only when the rounded values differ, then `, Toronto` for a city. Stale: the same plus `, 2 hours ago` and **Try again**. An unknown code gives `3°`.

- [ ] **Step 1: Failing hook tests** (mock the two Task 4 modules; one `it` each):
  - chosen city → fetches for it, `cityName: "Toronto"`, `requestPosition` not called
  - device success → `ready`, no `cityName`, `savedPosition` written
  - device fails with saved position → fetches for the saved position
  - device fails with nothing saved → `no-position`; `retry()` after a success → `ready`
  - device off, no city → `no-location-chosen`, nothing requested
  - fresh matching saved forecast → `ready` on the first render, no fetch
  - forecast older than 15 minutes → shown at once, then refetched
  - refresh fails with a matching saved forecast → `ready` with `staleSince`
  - fetch fails, nothing saved → `failed`
  - saved forecast for another place is never shown
  - city A in flight, user chooses B, A resolves last → state shows B and `savedForecast` holds B
  - hidden tab becomes visible with a stale forecast → refetches
- [ ] **Step 2: Failing component tests:** one per spec state asserting the exact copy and buttons; `{ temperatureC: 3, feelsLikeC: -1, weatherCode: 71 }` + Celsius + Toronto renders `3° light snow, feels like -1°, Toronto`; Fahrenheit renders `37°`; `toDisplayTemperature(-0.2, true)` is `0` by `Object.is`. The icon is `aria-hidden`.
- [ ] **Step 3:** `npx vitest run src/weather` → FAIL.
- [ ] **Step 4:** Implement. Derive state during render; call `setState` only from async callbacks; abort on cleanup. Icons are a `Record<WeatherKind, LucideIcon>`, with a moon variant for `clear`/`partly` when `isDay` is false. The line sits in an `aria-live="polite"` region.
- [ ] **Step 5:** Pass. Commit `feat: weather that always shows a forecast or a way to get one`.

### Task 6: Search with recent searches

**Files:** Create `src/search/history.ts`, `src/search/runSearch.ts`, `src/search/SearchBar.tsx` + tests. Modify `src/config/copy.ts`.

**Interfaces (produces):**

```ts
const MAX_RECENT_SEARCHES = 5;
function addSearch(history: string[], query: string): string[];
function removeSearch(history: string[], query: string): string[];
function filterSearches(history: string[], typed: string): string[];
function runSearch(query: string): Promise<void>; // chrome.search.query({ text, disposition: "CURRENT_TAB" }); else Google results URL
function SearchBar(): JSX.Element;
```

- [ ] **Step 1: Failing tests.**

```ts
expect(addSearch(["a","b","c","d","e"], "f")).toEqual(["f","a","b","c","d"]);
expect(addSearch(["Banana Bread","b"], "  banana bread ")).toEqual(["banana bread","b"]);
expect(addSearch(["a"], "   ")).toEqual(["a"]);
```

Component (input labelled `Search the web`, `role="combobox"`):
  - autofocused on mount with no list
  - click, typing and ArrowDown each open it; typing filters; no matches → no list
  - ArrowDown then Enter runs the highlighted entry; clicking an entry runs it
  - Escape closes; moving focus away closes
  - `Delete` and `Backspace` on a highlighted entry remove it; after typing, Backspace only edits text
  - the button `Remove weather radar` removes that entry
  - submit writes history **before** `runSearch` is called
  - `fireEvent.keyDown(input, { key: "Enter", isComposing: true })` does not search
  - `runSearch` uses the Google URL, with the query encoded, when `chrome` is undefined or `query` rejects
- [ ] **Step 2:** `npx vitest run src/search` → FAIL.
- [ ] **Step 3:** Implement as an ARIA combobox with a listbox; focus stays in the input and `aria-activedescendant` marks the highlight. Each row is the option plus a sibling remove button (`tabIndex={-1}`), never a button inside the option. `onMouseDown` on the list calls `preventDefault` so a click is not lost to blur.
- [ ] **Step 4:** Pass. Commit `feat: search with recent searches`.

### Task 7: Settings panel and city picker

**Files:** Create `src/settings/locationChoice.ts`, `src/settings/CityPicker.tsx`, `src/settings/SettingsPanel.tsx` + tests. Modify `src/config/copy.ts`.

**Interfaces:**
- Consumes: entries, `searchCities`.
- Produces:

```ts
function chooseCity(city: City): void;              // saves city, device off
function setDeviceLocation(isOn: boolean): void;    // on clears the city
const CITY_SEARCH_DELAY_MS = 300;
function CityPicker(props: { selected: City | null; onSelect: (city: City) => void; autoFocus: boolean }): JSX.Element;
export default function SettingsPanel(props: { open: boolean; onOpenChange: (open: boolean) => void; focusCity: boolean; returnFocusRef: RefObject<HTMLElement | null> }): JSX.Element;
```

Controls, in order, with these accessible names: `Name`; `Weather location`; switch `Use my device location`; group `Temperature` (`°C`, `°F`); group `Clock` (`12-hour`, `24-hour`); switch `Search bar`; switch `Quote`; button `Clear search history` (disabled when empty); credit `Weather by Open-Meteo, place names from GeoNames` linking `https://open-meteo.com/` and `https://www.geonames.org/` (`target="_blank" rel="noopener noreferrer"`). Picker messages: `No places found.`, `Couldn't search. Try again.`

- [ ] **Step 1: Failing tests:**
  - each control writes its entry, including that a segmented control cannot be deselected
  - `chooseCity` / `setDeviceLocation` follow the rules above
  - picker: 1 character searches nothing; typing "Toronto" quickly makes one request after 300 ms; results read `Toronto, Ontario, Canada`; keyboard selection calls `onSelect`; both messages; a slow earlier response never replaces a newer one
  - Escape and Close call `onOpenChange(false)`; focus starts inside the panel (on the city field when `focusCity`) and ends on `returnFocusRef`
- [ ] **Step 2:** `npx vitest run src/settings` → FAIL.
- [ ] **Step 3:** Check current Radix docs, then build with `Dialog`, `Switch`, `ToggleGroup` from `radix-ui`. Ignore the empty value `ToggleGroup` emits on re-click. Return focus in `onCloseAutoFocus`. One switch component and one segmented component, reused.
- [ ] **Step 4:** Pass. Commit `feat: settings panel with city search`.

### Task 8: Assemble the page and remove the old code

**Files:**
- Create: `src/greeting/greeting.ts`, `src/greeting/Greeting.tsx`, `src/quote/Quote.tsx`, `src/sky/Sky.tsx`, `src/sky/SunArc.tsx` + tests, `src/App.test.tsx`
- Rewrite: `src/App.tsx`, `src/main.tsx`, `src/index.css` (keep the sky variables)
- Modify: `public/manifest.json`
- Delete: `src/components/`, `src/hooks/`, `src/services/`, `src/context/`, `src/types/`, `src/assets/`

**Interfaces (produces):**

```ts
function pickGreeting(date: Date, random?: () => number): string;   // template with {{name}}
function personalize(template: string, name: string): string;
function Sky(props: { daylight: Daylight; isGrey: boolean; children: ReactNode }): JSX.Element; // sets data-sky
function SunArc(props: { daylight: Daylight; timeZone?: string; twelveHour: boolean }): JSX.Element;
```

- [ ] **Step 1: Failing tests.**

```ts
expect(personalize("Good evening, {{name}}", "Sam")).toBe("Good evening, Sam");
expect(personalize("Good evening, {{name}}", "  ")).toBe("Good evening");
expect(personalize("Can't sleep, {{name}}?", "")).toBe("Can't sleep?");
expect(personalize("Hello, {{name}}", "$& Co")).toBe("Hello, $& Co");
```

`SunArc`: day shows `Sunrise 7:39` left and `Sunset 4:40` right (12-hour); night swaps them; no arc times → no labels; the SVG is `aria-hidden`.

`App`: shows greeting, date, time and weather line; search and quote absent by default and present when enabled; the button `Settings` opens the panel by click and by keyboard; **Set your city** opens it with the city field focused; the greeting does not change when the minute ticks.

- [ ] **Step 2:** `npx vitest run src/App.test.tsx src/greeting src/sky` → FAIL.
- [ ] **Step 3:** Implement. Page order: gear, greeting, date, clock, weather line, arc and labels, search, quote. Lay out as a flex column that scrolls when short, with the arc drawn behind the centre block, so nothing is absolutely positioned over other content. Greeting and quote are picked once with `useState` initialisers. `SettingsPanel` is `React.lazy` and mounted only after first opened. `main.tsx` calls `migrateStorage()` before rendering, handles a missing `#root` without `!`, and imports `@fontsource-variable/figtree/wght.css` (family `"Figtree Variable"`).
- [ ] **Step 4:** Delete the old folders. Set the manifest CSP to `script-src 'self'; object-src 'self'; font-src 'self'; style-src 'self' 'unsafe-inline';`.
- [ ] **Step 5:** `npm run lint && npx tsc -b && npx vitest run && npm run build && npm run check:bundle` → all pass; `grep -r "fonts.googleapis\|nominatim" src public dist` → no matches.
- [ ] **Step 6:** Commit `feat: sun path new tab page`.

### Task 9: Docs and real-browser check

**Files:** Modify `README.md`.

- [ ] **Step 1:** Update the README: features, Node 22, scripts, folder structure, load-unpacked steps, and a Conventions section (storage entries, copy file, sky colour variables with their contrast test, bundle budget). Drop location display and Nominatim.
- [ ] **Step 2:** `npm run build`, then `npm run preview`; screenshot at 1440×900, 800×600 and 400×700 with the panel closed and open, and fix any clipping, overlap or console error.
- [ ] **Step 3:** Hand the owner this checklist for `chrome://extensions` → Load unpacked → `dist/` (cannot be automated here): weather appears; with OS location services off, **Set your city** appears and works; a search runs and shows in recent searches; the console has no CSP errors; previous settings survived the update.
- [ ] **Step 4:** Commit `docs: update README for the rework`.
