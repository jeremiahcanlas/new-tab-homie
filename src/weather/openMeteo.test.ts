import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchForecast, searchCities } from "./openMeteo";

const toronto = { lat: 43.65, lon: -79.38 };

const body = {
  timezone: "America/Toronto",
  current: { temperature_2m: 4.1, apparent_temperature: 0.3, weather_code: 0, is_day: 0 },
  daily: { sunrise: [1, 2, 3], sunset: [4, 5, 6] },
};

const stubFetch = (response: Response | Error) => {
  const fetchMock = vi.fn<typeof fetch>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => vi.unstubAllGlobals());

describe("fetchForecast", () => {
  it("maps the response, converting seconds to milliseconds", async () => {
    const fetchMock = stubFetch(Response.json(body));
    await expect(fetchForecast(toronto)).resolves.toEqual({
      temperatureC: 4.1,
      feelsLikeC: 0.3,
      weatherCode: 0,
      isDay: false,
      timeZone: "America/Toronto",
      sunrises: [1000, 2000, 3000],
      sunsets: [4000, 5000, 6000],
    });

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe("https://api.open-meteo.com/v1/forecast");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      latitude: "43.65",
      longitude: "-79.38",
      current: "temperature_2m,apparent_temperature,weather_code,is_day",
      daily: "sunrise,sunset",
      past_days: "1",
      forecast_days: "2",
      timeformat: "unixtime",
      timezone: "auto",
    });
  });

  it.each([
    ["a server error", new Response("", { status: 500 })],
    ["a network error", new TypeError("Failed to fetch")],
    ["a response without current weather", Response.json({ ...body, current: undefined })],
  ])("rejects on %s", async (_label, response) => {
    stubFetch(response);
    await expect(fetchForecast(toronto)).rejects.toThrow();
  });

  const hangingFetch = () =>
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
          })
      )
    );

  it("gives up on a hanging request after ten seconds", async () => {
    vi.useFakeTimers();
    hangingFetch();
    const request = expect(fetchForecast(toronto)).rejects.toThrow("aborted");
    await vi.advanceTimersByTimeAsync(10_000);
    await request;
    vi.useRealTimers();
  });

  it("stops when the caller cancels", async () => {
    hangingFetch();
    const caller = new AbortController();
    const request = fetchForecast(toronto, caller.signal);
    caller.abort();
    await expect(request).rejects.toThrow("aborted");
  });

  it("works in Chrome older than 116, which has no AbortSignal.any", async () => {
    const { any } = AbortSignal;
    Reflect.deleteProperty(AbortSignal, "any");
    stubFetch(Response.json(body));
    try {
      await expect(fetchForecast(toronto, new AbortController().signal)).resolves.toMatchObject({ temperatureC: 4.1 });
    } finally {
      AbortSignal.any = any;
    }
  });
});

describe("searchCities", () => {
  it("maps results", async () => {
    stubFetch(
      Response.json({
        results: [{ name: "Toronto", latitude: 43.7, longitude: -79.4, admin1: "Ontario", country: "Canada" }],
      })
    );
    await expect(searchCities("Toronto")).resolves.toEqual([
      { name: "Toronto", lat: 43.7, lon: -79.4, region: "Ontario", country: "Canada" },
    ]);
  });

  it("returns an empty list when there are no results", async () => {
    stubFetch(Response.json({}));
    await expect(searchCities("zzzz")).resolves.toEqual([]);
  });

  it("rejects on a failed request", async () => {
    stubFetch(new Response("", { status: 400 }));
    await expect(searchCities("To")).rejects.toThrow();
  });
});
