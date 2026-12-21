import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { chosenCity, enableQuote, enableSearch, skySchedule, useDeviceLocation, username } from "./lib/entries";
import { readEntry, writeEntry } from "./lib/storage";
import { fetchForecast } from "./weather/openMeteo";
import { getFocusedElement } from "./test/helpers";
import { requestPosition } from "./weather/position";

vi.mock("./weather/openMeteo", () => ({ fetchForecast: vi.fn(), searchCities: vi.fn() }));
vi.mock("./weather/position", () => ({ requestPosition: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requestPosition).mockResolvedValue({ lat: 43.65, lon: -79.38 });
  vi.mocked(fetchForecast).mockResolvedValue({
    temperatureC: 3,
    feelsLikeC: 3,
    weatherCode: 71,
    isDay: true,
    timeZone: "America/Toronto",
    sunrises: [],
    sunsets: [],
  });
});
afterEach(() => vi.useRealTimers());

describe("App", () => {
  it("shows greeting, date, time and weather, with search and quote off", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 9, 16, 42));
    writeEntry(username, "Sam");
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sam");
    expect(screen.getByText("Wednesday, December 9")).toBeInTheDocument();
    expect(screen.getByText("16:42")).toBeInTheDocument();
    expect(await screen.findByText("37° light snow")).toBeInTheDocument();
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
    expect(screen.queryByRole("blockquote")).not.toBeInTheDocument();
  });

  it("keeps the greeting out of the sun arc", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).closest(".arc-stage")).toBeNull();
  });

  it("shows search and quote when they are on", () => {
    writeEntry(enableSearch, true);
    writeEntry(enableQuote, true);
    render(<App />);
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByRole("blockquote")).toBeInTheDocument();
  });

  it("opens settings from the keyboard", async () => {
    render(<App />);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("opens settings on the city field from the weather line", async () => {
    writeEntry(useDeviceLocation, false);
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Set your city" }));
    expect(await screen.findByRole("combobox", { name: "Weather location" })).toHaveFocus();
  });

  it("keeps focus in settings when the search bar is switched on", async () => {
    writeEntry(chosenCity, { name: "Toronto", lat: 43.65, lon: -79.38 });
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    await userEvent.click(await screen.findByRole("switch", { name: "Search bar" }));
    expect(screen.getByRole("dialog")).toContainElement(getFocusedElement());
  });

  it("remembers the sky for the next tab, but not a previewed one", () => {
    const { unmount } = render(<App preview={{ time: new Date(2026, 11, 9, 3) }} />);
    expect(localStorage.getItem("skySchedule")).toBeNull();
    unmount();
    render(<App />);
    expect(readEntry(skySchedule)?.changes.length).toBeGreaterThan(0);
  });

  it("keeps the same greeting as the minutes pass", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 9, 0));
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<App />);
    const greeting = screen.getByRole("heading", { level: 1 }).textContent;
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(screen.getByText("09:01")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(greeting ?? "");
  });
});
