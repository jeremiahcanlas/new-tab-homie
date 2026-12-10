import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchHistory } from "../lib/entries";
import { readEntry, writeEntry } from "../lib/storage";
import { runSearch } from "./runSearch";
import { SearchBar } from "./SearchBar";

vi.mock("./runSearch", () => ({ runSearch: vi.fn() }));

const input = () => screen.getByRole("combobox", { name: "Search the web" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);

beforeEach(() => {
  vi.resetAllMocks();
  writeEntry(searchHistory, ["weather radar", "banana bread"]);
});

describe("SearchBar", () => {
  it("is focused on load with the list closed", () => {
    render(<SearchBar />);
    expect(input()).toHaveFocus();
    expect(options()).toEqual([]);
    expect(input()).toHaveAttribute("aria-expanded", "false");
  });

  it.each([
    ["click", () => userEvent.click(input())],
    ["ArrowDown", () => userEvent.keyboard("{ArrowDown}")],
  ])("opens on %s", async (_label, open) => {
    render(<SearchBar />);
    await open();
    expect(options()).toEqual(["weather radar", "banana bread"]);
    expect(input()).toHaveAttribute("aria-expanded", "true");
  });

  it("filters while typing and hides when nothing matches", async () => {
    render(<SearchBar />);
    await userEvent.keyboard("ban");
    expect(options()).toEqual(["banana bread"]);
    await userEvent.keyboard("zzz");
    expect(options()).toEqual([]);
  });

  it("runs the highlighted entry with the keyboard", async () => {
    render(<SearchBar />);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("option", { name: "banana bread" })).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    expect(runSearch).toHaveBeenCalledWith("banana bread");
  });

  it("starts at the last entry on ArrowUp when nothing is highlighted", async () => {
    writeEntry(searchHistory, ["weather radar", "banana bread", "flights"]);
    render(<SearchBar />);
    await userEvent.click(input());
    await userEvent.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: "flights" })).toHaveAttribute("aria-selected", "true");
  });

  it("runs an entry on click", async () => {
    render(<SearchBar />);
    await userEvent.click(input());
    await userEvent.click(screen.getByRole("option", { name: "banana bread" }));
    expect(runSearch).toHaveBeenCalledWith("banana bread");
  });

  it("closes on Escape and when focus leaves", async () => {
    render(<SearchBar />);
    await userEvent.keyboard("{ArrowDown}{Escape}");
    expect(options()).toEqual([]);
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.tab();
    await userEvent.tab();
    expect(options()).toEqual([]);
  });

  it.each(["{Delete}", "{Backspace}"])("removes the highlighted entry with %s", async (key) => {
    render(<SearchBar />);
    await userEvent.keyboard(`{ArrowDown}${key}`);
    expect(readEntry(searchHistory)).toEqual(["banana bread"]);
  });

  it("leaves history alone when Backspace is editing text", async () => {
    render(<SearchBar />);
    await userEvent.keyboard("ba{Backspace}");
    expect(input()).toHaveValue("b");
    expect(readEntry(searchHistory)).toHaveLength(2);
  });

  it("removes an entry with its button", async () => {
    render(<SearchBar />);
    await userEvent.click(input());
    await userEvent.click(screen.getByRole("button", { name: "Remove weather radar", hidden: true }));
    expect(readEntry(searchHistory)).toEqual(["banana bread"]);
    expect(options()).toEqual(["banana bread"]);
  });

  it("saves the search before leaving the page", async () => {
    let savedAtSearchTime: string[] = [];
    vi.mocked(runSearch).mockImplementation(async () => {
      savedAtSearchTime = readEntry(searchHistory);
    });
    render(<SearchBar />);
    await userEvent.keyboard("flights{Enter}");
    expect(savedAtSearchTime[0]).toBe("flights");
  });

  it("does not search while an input method is composing", () => {
    render(<SearchBar />);
    fireEvent.change(input(), { target: { value: "てんき" } });
    const wasNotCancelled = fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    expect(wasNotCancelled).toBe(false);
    expect(runSearch).not.toHaveBeenCalled();
  });
});
