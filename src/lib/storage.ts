import { useCallback, useSyncExternalStore } from "react";

export type StorageEntry<T> = {
  key: string;
  fallback: T;
  parse: (raw: string) => T | undefined;
  serialize: (value: T) => string;
};

// useSyncExternalStore compares snapshots by identity, so parsed objects are
// reused for as long as the stored text stays the same.
const parsedCache = new Map<string, { raw: string; value: unknown }>();
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // The storage event only fires for changes made by other tabs.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const readRaw = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    // Storage can be blocked by browser settings.
    return null;
  }
};

const isCached = <T>(
  cached: { raw: string; value: unknown } | undefined,
  raw: string
): cached is { raw: string; value: T } => cached?.raw === raw;

export function readEntry<T>(entry: StorageEntry<T>): T {
  const raw = readRaw(entry.key);
  if (raw === null) return entry.fallback;

  const cached = parsedCache.get(entry.key);
  if (isCached<T>(cached, raw)) return cached.value;

  const value = entry.parse(raw) ?? entry.fallback;
  parsedCache.set(entry.key, { raw, value });
  return value;
}

export function writeEntry<T>(entry: StorageEntry<T>, value: T): void {
  try {
    localStorage.setItem(entry.key, entry.serialize(value));
  } catch {
    // Full or blocked storage: the page keeps working without saving.
    return;
  }
  notify();
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
  notify();
}

export function useStoredValue<T>(entry: StorageEntry<T>): [T, (value: T) => void] {
  const value = useSyncExternalStore(subscribe, () => readEntry(entry));
  const setValue = useCallback((next: T) => writeEntry(entry, next), [entry]);
  return [value, setValue];
}
