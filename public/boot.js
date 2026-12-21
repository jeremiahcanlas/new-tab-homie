// Runs before the app, so a new tab opens on the right sky instead of a flat colour.
// The app saves the schedule (src/sky/schedule.ts). Kept as a separate file because
// the extension's security policy forbids inline scripts. It cannot import from src/, so the
// storage key and DAY_MS are repeated here; sky/boot.test.ts runs this file against the app's
// saved schedule and fails if they drift apart.
try {
  const DAY_MS = 86400000;
  const { start, changes } = JSON.parse(localStorage.getItem("skySchedule"));
  // The schedule repeats daily, so it still works days later.
  const intoDay = (((Date.now() - start) % DAY_MS) + DAY_MS) % DAY_MS;
  document.documentElement.dataset.sky = changes.filter(([from]) => from <= intoDay).pop()[1];
} catch {
  // Nothing usable saved yet: the stylesheet's default colour shows instead.
}
