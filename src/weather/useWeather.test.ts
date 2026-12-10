import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { chosenCity, savedForecast, savedPosition, useDeviceLocation } from "../lib/entries";
import { readEntry, writeEntry } from "../lib/storage";
import { fetchForecast } from "./openMeteo";
import { requestPosition } from "./position";
import type { City, Forecast, SavedForecast } from "./types";
import { useWeather } from "./useWeather";

vi.mock("./openMeteo", () => ({ fetchForecast: vi.fn() }));
vi.mock("./position", () => ({ requestPosition: vi.fn() }));

const forecast = (temperatureC: number): Forecast => ({
  temperatureC,
  feelsLikeC: temperatureC,
  weatherCode: 0,
  isDay: true,
  timeZone: "America/Toronto",
  sunrises: [],
  sunsets: [],
});

const toronto: City = { name: "Toronto", lat: 43.65, lon: -79.38 };
const manila: City = { name: "Manila", lat: 14.6, lon: 120.98 };
const MINUTE = 60_000;

const saved = (city: City, temperatureC: number, ageMs: number): SavedForecast => ({
  lat: city.lat,
  lon: city.lon,
  forecast: forecast(temperatureC),
  fetchedAt: Date.now() - ageMs,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(fetchForecast).mockResolvedValue(forecast(3));
  vi.mocked(requestPosition).mockRejectedValue(new Error("no position"));
});

describe("useWeather", () => {
  it("uses a chosen city without asking the device", async () => {
    writeEntry(chosenCity, toronto);
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state).toMatchObject({ status: "ready", cityName: "Toronto" }));
    expect(requestPosition).not.toHaveBeenCalled();
    expect(fetchForecast).toHaveBeenCalledWith({ lat: 43.65, lon: -79.38 }, expect.any(AbortSignal));
  });

  it("uses and saves the device position, with no city name", async () => {
    vi.mocked(requestPosition).mockResolvedValue({ lat: 43.65432, lon: -79.38321 });
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state.status).toBe("ready"));
    expect(result.current.state).not.toHaveProperty("cityName", expect.anything());
    expect(readEntry(savedPosition)).toMatchObject({ lat: 43.65432, lon: -79.38321 });
  });

  it("falls back to the saved position", async () => {
    writeEntry(savedPosition, { lat: 43.65, lon: -79.38, savedAt: 0 });
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state.status).toBe("ready"));
  });

  it("reports no position, then recovers on retry", async () => {
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state.status).toBe("no-position"));
    vi.mocked(requestPosition).mockResolvedValue({ lat: 43.65, lon: -79.38 });
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state.status).toBe("ready"));
  });

  it("asks for a city when the device is off", () => {
    writeEntry(useDeviceLocation, false);
    const { result } = renderHook(() => useWeather());
    expect(result.current.state.status).toBe("no-location-chosen");
    expect(requestPosition).not.toHaveBeenCalled();
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("shows a fresh saved forecast on the first render without fetching", () => {
    writeEntry(chosenCity, toronto);
    writeEntry(savedForecast, saved(toronto, 7, MINUTE));
    const { result } = renderHook(() => useWeather());
    expect(result.current.state).toMatchObject({ status: "ready", forecast: { temperatureC: 7 } });
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("shows an old forecast at once, then refreshes it", async () => {
    writeEntry(chosenCity, toronto);
    writeEntry(savedForecast, saved(toronto, 7, 20 * MINUTE));
    const { result } = renderHook(() => useWeather());
    expect(result.current.state).toMatchObject({ forecast: { temperatureC: 7 } });
    await waitFor(() => expect(result.current.state).toMatchObject({ forecast: { temperatureC: 3 } }));
  });

  it("refreshes a forecast dated in the future after a clock correction", async () => {
    writeEntry(chosenCity, toronto);
    writeEntry(savedForecast, saved(toronto, 7, -24 * 60 * MINUTE));
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state).toMatchObject({ forecast: { temperatureC: 3 } }));
  });

  it("marks the saved forecast stale when refreshing fails", async () => {
    const old = saved(toronto, 7, 20 * MINUTE);
    writeEntry(chosenCity, toronto);
    writeEntry(savedForecast, old);
    vi.mocked(fetchForecast).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state).toMatchObject({ status: "ready", staleSince: old.fetchedAt }));
  });

  it("reports failure when there is nothing saved", async () => {
    writeEntry(chosenCity, toronto);
    vi.mocked(fetchForecast).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state.status).toBe("failed"));
  });

  it("never shows another place's saved forecast", () => {
    writeEntry(chosenCity, manila);
    writeEntry(savedForecast, saved(toronto, 7, MINUTE));
    const { result } = renderHook(() => useWeather());
    expect(result.current.state.status).toBe("finding");
  });

  it("ignores a slow answer for a city that is no longer chosen", async () => {
    let answerToronto: (value: Forecast) => void = () => {};
    vi.mocked(fetchForecast).mockImplementationOnce(
      () => new Promise((resolve) => (answerToronto = resolve))
    );
    vi.mocked(fetchForecast).mockResolvedValue(forecast(30));
    writeEntry(chosenCity, toronto);
    const { result } = renderHook(() => useWeather());
    act(() => writeEntry(chosenCity, manila));
    await waitFor(() => expect(result.current.state).toMatchObject({ cityName: "Manila" }));
    await act(async () => answerToronto(forecast(-10)));
    expect(result.current.state).toMatchObject({ forecast: { temperatureC: 30 } });
    expect(readEntry(savedForecast)).toMatchObject({ lat: manila.lat });
  });

  it("refreshes a stale forecast when the tab becomes visible", async () => {
    writeEntry(chosenCity, toronto);
    writeEntry(savedForecast, saved(toronto, 7, MINUTE));
    const { result } = renderHook(() => useWeather());
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 30 * MINUTE);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(result.current.state).toMatchObject({ forecast: { temperatureC: 3 } }));
  });

  it("shows weather just west of Greenwich, where the longitude rounds to -0.00", async () => {
    writeEntry(chosenCity, { name: "Greenwich", lat: 51.48, lon: -0.001 });
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state.status).toBe("ready"));
  });

  it("drops the stale mark when another tab saves a newer forecast", async () => {
    writeEntry(chosenCity, toronto);
    writeEntry(savedForecast, saved(toronto, 7, 20 * MINUTE));
    vi.mocked(fetchForecast).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state).toHaveProperty("staleSince", expect.any(Number)));
    act(() => writeEntry(savedForecast, saved(toronto, 9, 0)));
    expect(result.current.state).toMatchObject({ forecast: { temperatureC: 9 }, staleSince: undefined });
  });

  it("still shows weather when storage cannot be written", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    vi.mocked(requestPosition).mockResolvedValue({ lat: 43.65, lon: -79.38 });
    const { result } = renderHook(() => useWeather());
    await waitFor(() => expect(result.current.state.status).toBe("ready"));
  });
});
