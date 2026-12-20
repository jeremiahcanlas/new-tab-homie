import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { COPY } from "../config/copy";
import { getFocusedElement } from "../test/helpers";
import {
  chosenCity,
  enableQuote,
  enableSearch,
  searchHistory,
  twelveHourMode,
  useCelsius,
  useDeviceLocation,
  username,
} from "../lib/entries";
import { readEntry, writeEntry } from "../lib/storage";
import { chooseCity, setDeviceLocation } from "./locationChoice";
import SettingsPanel from "./SettingsPanel";

const Harness = ({ focusCity = false }: { focusCity?: boolean }) => {
  const [open, setOpen] = useState(false);
  const gear = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={gear} onClick={() => setOpen(true)}>
        Settings
      </button>
      <SettingsPanel open={open} onOpenChange={setOpen} focusCity={focusCity} returnFocusRef={gear} />
    </>
  );
};

const openPanel = async (focusCity = false) => {
  render(<Harness focusCity={focusCity} />);
  await userEvent.click(screen.getByRole("button", { name: "Settings" }));
  return screen.getByRole("dialog");
};

describe("location choice", () => {
  it("turns the device off when a city is chosen, and clears the city when turned on", () => {
    chooseCity({ name: "Toronto", lat: 43.7, lon: -79.4 });
    expect(readEntry(useDeviceLocation)).toBe(false);
    setDeviceLocation(true);
    expect(readEntry(useDeviceLocation)).toBe(true);
    expect(readEntry(chosenCity)).toBeNull();
    setDeviceLocation(false);
    expect(readEntry(useDeviceLocation)).toBe(false);
  });
});

describe("SettingsPanel", () => {
  it("saves each control", async () => {
    await openPanel();
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Sam");
    await userEvent.click(screen.getByRole("radio", { name: "°C" }));
    await userEvent.click(screen.getByRole("radio", { name: "12-hour" }));
    await userEvent.click(screen.getByRole("switch", { name: "Search bar" }));
    await userEvent.click(screen.getByRole("switch", { name: "Quote" }));
    await userEvent.click(screen.getByRole("switch", { name: "Use my device location" }));
    expect(readEntry(username)).toBe("Sam");
    expect(readEntry(useCelsius)).toBe(true);
    expect(readEntry(twelveHourMode)).toBe(true);
    expect(readEntry(enableSearch)).toBe(true);
    expect(readEntry(enableQuote)).toBe(true);
    expect(readEntry(useDeviceLocation)).toBe(false);
  });

  it("keeps a segmented choice when it is clicked again", async () => {
    await openPanel();
    await userEvent.click(screen.getByRole("radio", { name: "°F" }));
    expect(screen.getByRole("radio", { name: "°F" })).toBeChecked();
    expect(readEntry(useCelsius)).toBe(false);
  });

  it("clears search history, and disables the button when there is none", async () => {
    writeEntry(searchHistory, ["a"]);
    await openPanel();
    const clear = screen.getByRole("button", { name: "Clear search history" });
    await userEvent.click(clear);
    expect(readEntry(searchHistory)).toEqual([]);
    expect(clear).toBeDisabled();
  });

  it("credits the data sources with safe external links", async () => {
    await openPanel();
    expect(screen.getByRole("link", { name: "Open-Meteo" })).toHaveAttribute("href", "https://open-meteo.com/");
    expect(screen.getByRole("link", { name: "GeoNames" })).toHaveAttribute("rel", "noopener noreferrer");
  });

  it.each([
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["the Close button", () => userEvent.click(screen.getByRole("button", { name: "Close" }))],
  ])("closes with %s and returns focus", async (_label, close) => {
    const dialog = await openPanel();
    expect(dialog).toContainElement(getFocusedElement());
    await close();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus());
  });

  it("starts on the city field when asked to", async () => {
    await openPanel(true);
    expect(screen.getByRole("combobox", { name: "Weather location" })).toHaveFocus();
  });
});

describe("separators", () => {
  it("joins the credits the way the language does", async () => {
    const english = COPY.listSeparator;
    COPY.listSeparator = "、";
    try {
      const panel = await openPanel();
      expect(panel).toHaveTextContent("Weather by Open-Meteo、place names from GeoNames");
    } finally {
      COPY.listSeparator = english;
    }
  });
});
