import { describe, expect, it } from "vitest";
import { describeWeather, getWeatherKind, isGreySky } from "./kind";

describe("weather codes", () => {
  it("groups codes", () => {
    expect([0, 2, 3, 48, 82, 86, 99, 999].map(getWeatherKind)).toEqual([
      "clear", "partly", "cloudy", "fog", "rain", "snow", "storm", "cloudy",
    ]);
  });

  it("describes known codes only", () => {
    expect(describeWeather(71)).toBe("light snow");
    expect(describeWeather(999)).toBeUndefined();
  });

  it("greys the sky for bad weather", () => {
    expect(isGreySky(1)).toBe(false);
    expect(isGreySky(61)).toBe(true);
    expect(isGreySky(999)).toBe(false);
  });
});
