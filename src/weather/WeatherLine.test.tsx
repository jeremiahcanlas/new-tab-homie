import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { WeatherState } from "./useWeather";
import { toDisplayTemperature } from "./temperature";
import { WeatherLine } from "./WeatherLine";

const ready: WeatherState = {
  status: "ready",
  cityName: "Toronto",
  forecast: {
    temperatureC: 3,
    feelsLikeC: -1,
    weatherCode: 71,
    isDay: true,
    timeZone: "America/Toronto",
    sunrises: [],
    sunsets: [],
  },
};

const show = (state: WeatherState, useCelsius = true) => {
  const onRetry = vi.fn();
  const onSetCity = vi.fn();
  const view = render(<WeatherLine state={state} useCelsius={useCelsius} onRetry={onRetry} onSetCity={onSetCity} />);
  return { onRetry, onSetCity, ...view };
};

const buttonNames = () => screen.queryAllByRole("button").map((button) => button.textContent);

describe("WeatherLine", () => {
  it.each<[Exclude<WeatherState["status"], "ready">, string, string[]]>([
    ["finding", "Finding your weather…", []],
    ["no-position", "Can't find your location.", ["Set your city", "Try again"]],
    ["no-location-chosen", "Choose a city to see the weather.", ["Set your city"]],
    ["failed", "Couldn't load the weather.", ["Try again"]],
  ])("explains the %s state", (status, message, buttons) => {
    show({ status });
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(buttonNames()).toEqual(buttons);
  });

  it("calls back from its buttons", async () => {
    const { onRetry, onSetCity } = show({ status: "no-position" });
    await userEvent.click(screen.getByRole("button", { name: "Set your city" }));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onSetCity).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("shows temperature, conditions, feels-like and city", () => {
    const { container } = show(ready);
    expect(screen.getByText("3° light snow, feels like -1°, Toronto")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("converts to Fahrenheit", () => {
    show(ready, false);
    expect(screen.getByText("37° light snow, feels like 30°, Toronto")).toBeInTheDocument();
  });

  it("leaves out what it does not have", () => {
    show({ status: "ready", forecast: { ...ready.forecast, feelsLikeC: 3, weatherCode: 999 } });
    expect(screen.getByText("3°")).toBeInTheDocument();
  });

  it("shows the age of a stale forecast and offers a retry", () => {
    show({ ...ready, staleSince: Date.now() - 2 * 3_600_000 });
    expect(screen.getByText(/, 2 hours ago$/)).toBeInTheDocument();
    expect(buttonNames()).toEqual(["Try again"]);
  });

  it("announces changes to the weather, but not the ticking age", () => {
    const { container } = show({ ...ready, staleSince: Date.now() - 4 * 60_000 });
    const liveRegion = container.querySelector("[aria-live]");
    expect(liveRegion).toHaveTextContent("3° light snow");
    expect(liveRegion).not.toHaveTextContent("ago");
  });

  it("keeps one live region as the state changes, so updates are announced", () => {
    const props = { useCelsius: true, onRetry: vi.fn(), onSetCity: vi.fn() };
    const { container, rerender } = render(<WeatherLine state={{ status: "finding" }} {...props} />);
    const liveRegion = container.querySelector("[aria-live]");
    rerender(<WeatherLine state={ready} {...props} />);
    expect(container.querySelector("[aria-live]")).toBe(liveRegion);
    expect(liveRegion).toHaveTextContent("Toronto");
  });

  it("never shows a negative zero", () => {
    expect(Object.is(toDisplayTemperature(-0.2, true), 0)).toBe(true);
  });
});
