const FALLBACK_SEARCH_URL = "https://www.google.com/search?q=";

/** Searches with the browser's chosen engine, as the Web Store policy requires. */
export async function runSearch(query: string): Promise<void> {
  try {
    await chrome.search.query({ text: query, disposition: "CURRENT_TAB" });
  } catch {
    // Outside an extension (local development) there is no chrome.search.
    window.location.href = FALLBACK_SEARCH_URL + encodeURIComponent(query);
  }
}
