import { enableQuote, enableSearch, searchHistory, username } from "../lib/entries";
import { writeEntry } from "../lib/storage";

export function fillSampleData(): void {
  writeEntry(username, "Sam");
  writeEntry(enableSearch, true);
  writeEntry(enableQuote, true);
  writeEntry(searchHistory, [
    "weather radar",
    "banana bread recipe",
    "flights to manila",
    "css grid guide",
    "coffee near me",
  ]);
}

/** Back to what a new user sees. */
export function resetSavedData(): void {
  localStorage.clear();
  window.location.reload();
}
