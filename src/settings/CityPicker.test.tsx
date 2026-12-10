import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COPY } from "../config/copy";
import { searchCities } from "../weather/openMeteo";
import type { City } from "../weather/types";
import { CityPicker } from "./CityPicker";

vi.mock("../weather/openMeteo", () => ({ searchCities: vi.fn() }));

const toronto: City = { name: "Toronto", region: "Ontario", country: "Canada", lat: 43.7, lon: -79.4 };
const input = () => screen.getByRole("combobox", { name: "Weather location" });
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const wait = () => act(() => vi.advanceTimersByTimeAsync(300));

const show = () => {
  const onSelect = vi.fn();
  render(<CityPicker selected={null} onSelect={onSelect} autoFocus={false} />);
  return onSelect;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.mocked(searchCities).mockResolvedValue([toronto]);
});
afterEach(() => vi.useRealTimers());

describe("CityPicker", () => {
  it("does not search for one character", async () => {
    show();
    type("T");
    await wait();
    expect(searchCities).not.toHaveBeenCalled();
  });

  it("searches once after typing pauses", async () => {
    show();
    ["To", "Tor", "Toronto"].forEach(type);
    await wait();
    expect(searchCities).toHaveBeenCalledOnce();
    expect(screen.getByRole("option")).toHaveTextContent("Toronto, Ontario, Canada");
  });

  it("joins a place the way the language does", async () => {
    const english = COPY.listSeparator;
    COPY.listSeparator = "、";
    try {
      show();
      type("Toronto");
      await wait();
      expect(screen.getByRole("option")).toHaveTextContent("Toronto、Ontario、Canada");
    } finally {
      COPY.listSeparator = english;
    }
  });

  it("selects with the keyboard", async () => {
    const onSelect = show();
    type("Toronto");
    await wait();
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(toronto);
    expect(input()).toHaveValue("");
  });

  it.each([
    ["No places found.", () => vi.mocked(searchCities).mockResolvedValue([])],
    ["Couldn't search. Try again.", () => vi.mocked(searchCities).mockRejectedValue(new Error("x"))],
  ])("says %s", async (message, arrange) => {
    arrange();
    show();
    type("zzzz");
    await wait();
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it("never replaces newer results with a slower, older answer", async () => {
    let answerFirst: (cities: City[]) => void = () => {};
    vi.mocked(searchCities).mockImplementationOnce(() => new Promise((resolve) => (answerFirst = resolve)));
    show();
    type("Tor");
    await wait();
    type("Toronto");
    await wait();
    await act(async () => answerFirst([{ ...toronto, name: "Torino" }]));
    expect(screen.getByRole("option")).toHaveTextContent("Toronto");
  });
});

describe("CityPicker focus", () => {
  it("takes focus when asked", () => {
    render(<CityPicker selected={toronto} onSelect={vi.fn()} autoFocus />);
    expect(input()).toHaveFocus();
    expect(input()).toHaveAttribute("placeholder", "Toronto, Ontario, Canada");
  });
});
