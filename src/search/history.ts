const MAX_RECENT_SEARCHES = 5;

const isSameSearch = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function addSearch(history: string[], query: string): string[] {
  const search = query.trim();
  if (!search) return history;
  return [search, ...history.filter((item) => !isSameSearch(item, search))].slice(0, MAX_RECENT_SEARCHES);
}

export function removeSearch(history: string[], query: string): string[] {
  return history.filter((item) => item !== query);
}

export function filterSearches(history: string[], typed: string): string[] {
  const needle = typed.trim().toLowerCase();
  return history.filter((item) => item.toLowerCase().includes(needle));
}
