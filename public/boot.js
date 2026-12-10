// Runs before the app, so a new tab opens on the right sky instead of a flat colour.
// The app saves the schedule (src/sky/schedule.ts). Kept as a separate file because
// the extension's security policy forbids inline scripts.
try {
  const DAY_MS = 86400000;
  const { start, changes } = JSON.parse(localStorage.getItem("skySchedule"));
  // The schedule repeats daily, so it still works days later.
  const intoDay = (((Date.now() - start) % DAY_MS) + DAY_MS) % DAY_MS;
  document.documentElement.dataset.sky = changes.filter(([from]) => from <= intoDay).pop()[1];
} catch {
  // Nothing usable saved yet: the stylesheet's default colour shows instead.
}
