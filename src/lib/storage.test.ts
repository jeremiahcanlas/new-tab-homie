import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { chosenCity, savedForecast, savedPosition, searchHistory, useCelsius, username } from "./entries";
import { migrateStorage } from "./migrate";
import { readEntry, useStoredValue, writeEntry } from "./storage";

describe("storage", () => {
  it("falls back for unreadable or wrong-shaped values", () => {
    localStorage.setItem("useCelsius", "yes");
    localStorage.setItem("chosenCity", "{}");
    localStorage.setItem("searchHistory", "{not json");
    localStorage.setItem(
      "savedForecast",
      JSON.stringify({ lat: 1, lon: 2, fetchedAt: 0, forecast: { timeZone: "Nope/Nowhere" } })
    );
    expect(readEntry(useCelsius)).toBe(false);
    expect(readEntry(chosenCity)).toBeNull();
    expect(readEntry(searchHistory)).toEqual([]);
    expect(readEntry(savedForecast)).toBeNull();
  });

  it("does not throw when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(() => writeEntry(username, "Sam")).not.toThrow();
  });

  it("returns the same object while the stored text is unchanged", () => {
    writeEntry(searchHistory, ["a"]);
    expect(readEntry(searchHistory)).toBe(readEntry(searchHistory));
  });

  it("updates components in this tab on write", () => {
    const { result } = renderHook(() => useStoredValue(username));
    act(() => result.current[1]("Sam"));
    expect(result.current[0]).toBe("Sam");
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

  it("does not stop the page loading when storage is blocked", () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    try {
      expect(() => migrateStorage()).not.toThrow();
    } finally {
      if (original) Object.defineProperty(window, "localStorage", original);
    }
  });

  it("migrates old keys once and keeps settings", () => {
    localStorage.setItem("user_coords", '{"lat":43.65,"lon":-79.38}');
    localStorage.setItem("darkToggled", "true");
    localStorage.setItem("location_cache_43.65_-79.38", "{}");
    localStorage.setItem("username", "Sam");
    migrateStorage();
    migrateStorage();
    expect(readEntry(savedPosition)).toEqual({ lat: 43.65, lon: -79.38, savedAt: 0 });
    expect(Object.keys(localStorage).sort()).toEqual(["savedPosition", "username"]);
  });
});
