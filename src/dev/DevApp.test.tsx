import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enableQuote, enableSearch, searchHistory, username } from "../lib/entries";
import { readEntry } from "../lib/storage";
import { fetchForecast } from "../weather/openMeteo";
import { requestPosition } from "../weather/position";
import DevApp from "./DevApp";
import { switchLanguage } from "./language";

vi.mock("../weather/openMeteo", () => ({ fetchForecast: vi.fn(), searchCities: vi.fn() }));
vi.mock("./language", async (original) => ({ ...(await original()), switchLanguage: vi.fn() }));
vi.mock("../weather/position", () => ({ requestPosition: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  vi.mocked(requestPosition).mockReturnValue(new Promise(() => {}));
});

const choose = (label: string, value: string) =>
  userEvent.selectOptions(screen.getByRole("combobox", { name: label }), value);

describe("DevApp", () => {
  it("previews weather states on the real page", async () => {
    const { container } = render(<DevApp />);
    await choose("Weather", "failed");
    expect(screen.getByText("Couldn't load the weather.")).toBeInTheDocument();
    await choose("Weather", "forecast");
    await choose("Condition", "rain");
    expect(screen.getByText(/moderate rain/)).toBeInTheDocument();
    expect(container.querySelector(".sky")?.getAttribute("data-sky")).toMatch(/^grey-/);
    await choose("Weather", "live");
    expect(screen.getByText("Finding your weather…")).toBeInTheDocument();
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("moves the clock and sky with the time slider", () => {
    const { container } = render(<DevApp />);
    fireEvent.change(screen.getByRole("slider", { name: /Time of day/ }), { target: { value: "0" } });
    expect(screen.getByText("00:00")).toBeInTheDocument();
    expect(container.querySelector(".sky")).toHaveAttribute("data-sky", "night");
  });

  it("offers every translation, named in English", async () => {
    render(<DevApp />);
    const picker = screen.getByRole("combobox", { name: "Language" });
    expect([...picker.querySelectorAll("option")].map((option) => option.textContent)).toEqual([
      "Browser's language", "English", "Spanish", "French", "German", "Brazilian Portuguese", "Japanese", "Chinese (China)",
    ]);
    await choose("Language", "de");
    expect(switchLanguage).toHaveBeenCalledWith("de");
  });

  it("keeps its settings when the page reloads for a new language", async () => {
    const { unmount } = render(<DevApp />);
    await choose("Weather", "failed");
    unmount();
    render(<DevApp />);
    expect(screen.getByRole("combobox", { name: "Weather" })).toHaveValue("failed");
  });

  it("fills sample data", async () => {
    render(<DevApp />);
    await userEvent.click(screen.getByRole("button", { name: "Fill sample data", hidden: true }));
    expect(readEntry(username)).toBe("Sam");
    expect(readEntry(enableSearch)).toBe(true);
    expect(readEntry(enableQuote)).toBe(true);
    expect(readEntry(searchHistory)).toHaveLength(5);
  });
});
