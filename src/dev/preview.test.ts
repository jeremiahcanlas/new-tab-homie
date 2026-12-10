import { describe, expect, it } from "vitest";
import { LIVE_CONTROLS, toPreview } from "./preview";

const now = new Date(2026, 11, 9, 12, 0);

describe("toPreview", () => {
  it("overrides nothing by default", () => {
    expect(toPreview(LIVE_CONTROLS, now)).toEqual({});
  });

  it.each(["finding", "no-position", "no-location-chosen", "failed"] as const)("previews the %s state", (weather) => {
    expect(toPreview({ ...LIVE_CONTROLS, weather }, now).weather).toEqual({ status: weather });
  });

  it("builds a forecast with the chosen condition and city", () => {
    const { weather } = toPreview({ ...LIVE_CONTROLS, weather: "forecast", condition: "snow", showCity: true }, now);
    expect(weather).toMatchObject({ status: "ready", cityName: "Toronto", forecast: { weatherCode: 73, isDay: true } });
    expect(weather).not.toHaveProperty("staleSince", expect.anything());
  });

  it("marks a stale forecast and uses night at night", () => {
    const { weather } = toPreview({ ...LIVE_CONTROLS, weather: "stale", minutes: 22 * 60 }, now);
    expect(weather).toMatchObject({ status: "ready", staleSince: expect.any(Number), forecast: { isDay: false } });
  });

  it("moves the clock to the chosen time of day", () => {
    const { time } = toPreview({ ...LIVE_CONTROLS, minutes: 6 * 60 + 45 }, now);
    expect([time?.getDate(), time?.getHours(), time?.getMinutes()]).toEqual([9, 6, 45]);
  });
});
