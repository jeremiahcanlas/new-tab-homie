# New Tab Homie rework: "Sun path"

Date: 2026-12-09. Branch: `rework`. Status: approved.

## Intent

New Tab Homie replaces Chrome's new tab page. It feels very basic, and some users never see the weather. Rework the whole repo so the page has real character while staying minimal and fast, and so weather always shows either a forecast or a clear way to get one.

## Goals

- Weather is never a blank space.
- A new visual design: a sky that follows the time of day and weather, with the sun or moon on an arc.
- A new settings panel.
- Recent searches: reuse one of the last 5 from the search bar.
- Fix the bugs, accessibility gaps, tests and build problems listed under "Fixes included".
- Existing users keep their saved settings.

## Non-goals

- New features beyond what is described here (no hourly forecast, to-dos, links or accounts).
- Other browsers.
- Publishing to the Chrome Web Store or choosing the next version number.

## Anti-goals

The rework has failed if any of these happen:

- A user sees an empty weather area.
- A user sees another city's weather without having chosen it.
- The update asks for a new extension permission.
- A saved name or preference is lost.
- The page feels busier or slower than today's.

## Constraints

- Chrome extension, Manifest V3. Permissions stay exactly `geolocation` and `search`.
- React, TypeScript, Vite, Tailwind and Vitest stay.
- Open-Meteo's free API is for non-commercial use only, under 10,000 calls a day, with CC BY 4.0 attribution ([terms](https://open-meteo.com/en/terms)). Ads or subscriptions would require a paid plan.
- With the `geolocation` permission, Chrome does not prompt the user ([docs](https://developer.chrome.com/docs/extensions/reference/permissions-list)). Failures come from the device or operating system.

## Approaches

**Look** (chosen by the owner from mockups):

| Option | Trade-off |
|---|---|
| Sky | Character from the background alone; nothing extra to read |
| Day line | Most informative; needs an hourly forecast |
| Sentence | Most distinctive; slower to glance at |

The owner chose Sky, then its "Sun path" layout over Centred, Horizon and Frosted bar.

**Code** (builder's choice, open to correction):

| Option | Trade-off |
|---|---|
| Rewrite `src/` on the same toolchain (chosen) | The UI and weather logic both change completely, so little is worth keeping. A larger diff to review. |
| Refactor in place | Smaller steps, but most files would be replaced anyway. |

Data files (`greetings.json`, `quotes.json`, `weatherType.json`) and the greeting logic carry over.

## The page

```
                                                     [settings]
            . - - - - - - - - - - - - - - - - .
        .            Good evening, Sam            (o)
      .                    4:42                      .
    .              3° light snow, Toronto             .
  ______________________________________________________________
  Sunrise 7:39            [ Search the web ]        Sunset 4:41

             "Simplicity is the soul of efficiency."
                       Austin Freeman
```

- Order: greeting, date (as today, e.g. "Wednesday, December 9"), clock, weather line with a small weather icon, horizon with sunrise and sunset, search, quote.
- Figtree type; white text on a gradient sky; a thin, large clock with tabular figures.
- The sky has night, dawn, day and dusk gradients, plus a grey variant for overcast, rain, snow, fog and storms. Dawn and dusk cover the 45 minutes either side of sunrise and sunset.
- The sun moves along the arc from sunrise to sunset. At night a moon moves from sunset to the next sunrise, and the two labels swap to match the ends of the arc.
- Search and quote can each be turned off. Both stay off by default, as today. The quote is picked at random per tab from the existing list.
- All text meets WCAG AA contrast on every sky.
- Narrow and short windows must not clip or overlap content.
- Motion is limited to the settings panel and gentle fades, and respects `prefers-reduced-motion`.

## Weather and location

### Which location

1. A chosen city, if there is one. The device location is not requested.
2. Otherwise the device location, if "Use my device location" is on. It is on by default.
3. Otherwise none.

Choosing a city turns the device toggle off. Turning the toggle on clears the city.

### Device location

- Low accuracy, 15-second time limit, positions up to 30 minutes old accepted.
- The last good position is saved. If a new request fails, the saved one is used.
- Today's `user_coords` value counts as a saved position, so existing users benefit on first open.

### What the weather line shows

| State | Shows |
|---|---|
| First open, still finding | "Finding your weather…" |
| Device location | `3° light snow` (no city name) |
| Chosen city | `3° light snow, Toronto` |
| No location at all | "Can't find your location." with **Set your city** and **Try again** |
| Device off and no city | "Choose a city to see the weather." with **Set your city** |
| Forecast failed, saved forecast exists | Saved forecast, its age, and **Try again** |
| Forecast failed, nothing saved | "Couldn't load the weather." with **Try again** |

There is no default city.

### Forecast data

- Open-Meteo forecast: current temperature, feels-like, weather code and `is_day`; daily sunrise and sunset for yesterday, today and tomorrow, with `timeformat=unixtime` and `timezone=auto`.
- The last forecast is saved and drawn immediately on open. It is refreshed when older than 15 minutes, including when a hidden tab becomes visible again.
- Temperatures are saved in Celsius and converted on screen, so switching units needs no request.
- A saved forecast is only used for the location it was fetched for. Positions that match to two decimal places count as the same location.
- Feels-like appears after the weather description when it differs from the temperature.
- Unknown weather codes show the temperature without a description.

### Time zones

The clock and greeting use the computer's time. The sky, sun position and sunrise and sunset times follow the weather location; the times are shown in that location's zone.

### When sun times are unavailable

With no forecast, the sky and arc assume 6:00 to 18:00 and hide the sunrise and sunset labels. During polar day or night, hide the labels and follow `is_day`.

### City search

[Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api), from two characters, with requests delayed while typing. Results show city, region and country. No results and failed searches each say so.

## Recent searches

```
   [ Search the web                        ]
   | weather radar                       x |
   | banana bread recipe                 x |
   | flights to manila                   x |
```

- The last 5 searches made from this page's search bar, newest first. Searches typed in Chrome's address bar are not included, because reading browser history needs a new permission.
- Repeating a search moves it to the top instead of adding a copy (ignoring case and surrounding spaces).
- The list opens when the user clicks the search box, types, or presses the down arrow. It does not open from the automatic focus on page load, so past searches are not on show in every new tab.
- Typing filters the list. With no matches, no list is shown.
- Arrow keys move through it, Enter runs the highlighted search, Escape closes it. Selecting an entry runs it immediately.
- Each entry has a remove button, also reachable by keyboard (Delete or Backspace on the highlighted entry).
- Saved on this computer only, and synced to other open tabs. It is saved before the page navigates away.
- Turning the search bar off hides the history but keeps it.

## Settings panel

A panel from the right, opened by a gear button.

- Name
- Weather location: city search
- Use my device location (switch)
- Temperature: °C / °F (default °F, as today)
- Clock: 12-hour / 24-hour (default 24-hour, as today)
- Search bar (switch)
- Clear search history (button, disabled when there is none)
- Quote (switch)
- Credit line: weather by Open-Meteo, place names from GeoNames

It closes with the Close button, Escape or a click outside. Focus moves into it when opened and returns to the gear when closed. Changes apply and save immediately and sync to other open tabs.

The dark mode switch is removed because the sky already follows the time of day.

## Saved data

| Key | After the update |
|---|---|
| `username`, `useCelsius`, `twelveHourMode`, `enableSearch`, `enableQuote` | Kept, same names and formats |
| `user_coords` | Read once as the saved position |
| `darkToggled`, `location_cache_*` | Deleted |
| Search history (new key) | Starts empty |

Unreadable stored values fall back to defaults instead of crashing the page.

## Packages and performance

Verify each package (publisher, maintenance, downloads, audit) and check its current docs before installing.

| Package | Why |
|---|---|
| `@fontsource-variable/figtree` | Self-hosted font; removes the Google Fonts request |
| `lucide-react` | Icons, tree-shaken; replaces the hand-copied SVG file where it can |
| `radix-ui` (dialog, switch, toggle group) | Keyboard and screen-reader behaviour |

No animation, state or data-fetching library.

Budget: first-load JavaScript at most 90 kB gzipped (a production build today is 72 kB). Load the settings panel on demand. No third-party requests other than Open-Meteo.

## Fixes included

- `.env.local` forces development React into production builds. Remove the line, and make the build force production mode so a local file cannot do this again.
- Cross-tab sync uses the wrong key for Celsius, changes search when the quote changes, and ignores a cleared name.
- `QuoteService.ts` differs in letter case from its import. The unused quote service is deleted.
- The gear is not keyboard accessible, the hidden menu is tabbable, toggles have no focus indicator, the search input has no label, and some `role` values are invalid.
- Remove unused code: reverse geocoding (including the hardcoded email address and the version-stamping of it in `sync-version.js`), the quote service, and the suggestions proxy.
- Remove Google Fonts entries from the content security policy, and allow inline styles, which the settings panel library needs.
- Update dependencies to clear `npm audit` findings.
- Update the README, and document the conventions this rework introduces.
- Add a GitHub Actions workflow that runs lint, type check, tests and build.

## Testing

Vitest and Testing Library, testing what the user sees. At minimum:

- Every row of the weather state table.
- The location order, including a failed request with and without a saved position.
- Sun position and sky selection at the boundaries, at night, and in a different time zone.
- Settings migration, unreadable values and cross-tab sync.
- The panel's keyboard behaviour.
- Recent searches: the limit of 5, repeats, removing, clearing and keyboard use.

Finish by loading the built `dist/` as an unpacked extension in Chrome and checking it by hand, including with the operating system's location services off.

## Left to the builder

Folder structure, component and hook names, exact gradient colours, spacing, and icon choices.
