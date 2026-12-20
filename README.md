# Homie Dashboard

A fast, minimalist new tab page built with React, TypeScript, Vite and Tailwind CSS. The background follows your sky, and the sun or moon moves along an arc from one end of your day to the other.

---

## Features

- **Sun path** - A sky that changes with the time of day and the weather, with sunrise and sunset times
- **Weather** - From your device location or a city you choose; it says what to do when neither works
- **Greeting, date and clock** - 12 or 24 hour
- **Search with recent searches** - Your last 5 searches from this page, using Chrome's search engine
- **Quotes** - Optional, a new one per tab
- **Local only** - Settings and search history stay in your browser

---

## Why Homie Dashboard?

Replace your cluttered new tab page with a clean, functional dashboard that provides everything you need at a glance. No distractions, just the essentials presented beautifully.

---

## Tech Stack

| Technology       | Purpose                          |
| ---------------- | -------------------------------- |
| **React**        | Component-based UI library       |
| **Vite**         | Fast build tool and dev server   |
| **TypeScript**   | Type-safe JavaScript development |
| **Tailwind CSS** | Utility-first CSS framework      |

---

## Getting Started

You need **Node.js 22** (see `.nvmrc`; run `nvm use`).

```bash
git clone https://github.com/jeremiahcanlas/new-tab-homie.git
cd new-tab-homie
npm install
npm run dev
```

To try it as an extension: `npm run build`, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist/`.

---

## Usage

### Setting as Default New Tab

You can download it [here](https://chromewebstore.google.com/detail/new-tab-homie/fompnhapcdbjbekdabkplcddnmmapbko?authuser=0&hl=en)

### Configuration

Open settings with the gear. The weather uses your device location by default; choose a city to use that instead.

---

## Development

### Scripts

```bash
npm run dev           # Development server
npm run build         # Type check and production build
npm run check:bundle  # Fail if first-load JavaScript is over budget
npm run lint          # ESLint
npm run test          # Vitest
```

### Releases

Releases are made by [release-please](https://github.com/googleapis/release-please) from [conventional commit](https://www.conventionalcommits.org) messages; don't bump the version by hand.

1. Merge work into `main` with conventional commit messages. The prefix decides the bump: `fix:` → patch, `feat:` → minor, `feat!:` or a `BREAKING CHANGE:` footer → major (minor while the version is below 1.0). `chore:`, `docs:`, `ci:`, `refactor:`, `test:` don't trigger a release.
2. release-please opens, and keeps updating, a **Release PR** titled `chore(main): release X.Y.Z` that shows the next version and the changelog.
3. Merge the Release PR when you want to ship. That updates `package.json`, `package-lock.json`, `public/manifest.json` and `CHANGELOG.md`, tags `vX.Y.Z`, publishes a GitHub Release and attaches `new-tab-homie-vX.Y.Z.zip` (the built `dist/`) for the Chrome Web Store.

To force a version, push an empty commit with a `Release-As: 1.0.0` footer. Settings are in `release-please-config.json`; the current version is in `.release-please-manifest.json`. After a release, merge `main` back into `develop` so it picks up the version commit.

### Project structure

```
src/
├── config/     # All UI text, one file per language
├── data/       # Quotes
├── dev/        # Dev preview panel (development only)
├── greeting/   # Greeting
├── lib/        # Storage, migration, time
├── quote/      # Quote
├── search/     # Search bar and history
├── settings/   # Settings panel and city search
├── sky/        # Sky background and sun arc
├── test/       # Test setup and shared helpers
└── weather/    # Location, forecast and the weather line
```

Tests sit beside the files they test. Tests use no type assertions: a stand-in for a browser object goes through `partialMock<T>()` in `test/helpers.ts`, the only place one is allowed.

### Dev preview panel

`npm run dev` shows a panel (bottom left) for previewing languages, weather states, conditions and times of day, and for filling or resetting saved data. It lives in `src/dev/` and is left out of production builds; `npm run check:bundle` fails if it ever slips in.

### Conventions

- **Saved data** goes through a typed entry in `lib/entries.ts`, read with `useStoredValue`. That also keeps open tabs in sync. Do not rename `username`, `useCelsius`, `twelveHourMode`, `enableSearch` or `enableQuote`: users already have them.
- **Text** lives in `config/locales/`, one file per language; `config/copy.ts` picks one from the browser's languages. English (`en.ts`) defines the shape the others must match. The store summary is separate, in `public/_locales/`. To preview a language in development, add `?lang=de` to the address.
- **Sky colours** are the `--sky-*` variables in `index.css`. `sky/contrast.test.ts` fails if white text would be hard to read on one. A single `[data-sky]` rule draws the gradient; each sky only sets `--sky-top`, `--sky-middle` and `--sky-bottom`, so a new sky needs three variables and no new gradient.
- **First paint:** `public/boot.js` paints the sky before the app loads, from the schedule saved by `sky/useRememberSky.ts`. The stylesheet is linked in `index.html` for the same reason.
- **Extension vs web page:** Chrome styles extension pages differently from web pages (system font, smaller text; overridden in `index.css`). Check visual changes by loading `dist/` as an unpacked extension, not only with `npm run dev`.
- **Speed:** first-load JavaScript is capped at 95 kB gzipped (`scripts/check-bundle.mjs`). The settings panel loads on first use.
- **File names** must differ by more than letter case (`greeting.ts` and `Greeting.tsx` collide on macOS).
- **Permissions:** adding one to `manifest.json` can disable the extension for existing users until they approve it.

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/some-feature`)
3. Commit your changes (`git commit -m 'Add some feature'`)
4. Push to the branch (`git push origin feature/some-feature`)
5. Open a Pull Request

---

## Acknowledgments

- Weather and city search by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0; the free service is for [non-commercial use](https://open-meteo.com/en/terms))
- Place names from [GeoNames](https://www.geonames.org/)
- Icons by [Lucide](https://lucide.dev/), type by [Figtree](https://github.com/erikdkennedy/figtree)

---

## Support

If you have any questions or run into issues, please [open an issue](https://github.com/jeremiahcanlas/new-tab-homie/issues) on GitHub.
