import { afterEach, describe, expect, it, vi } from "vitest";
import { runSearch } from "./runSearch";

const originalLocation = window.location;
const stubLocation = () => {
  const location = { href: "" };
  Object.defineProperty(window, "location", { configurable: true, value: location });
  return location;
};

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
});

describe("runSearch", () => {
  it("uses the browser's search engine in this tab", async () => {
    const query = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("chrome", { search: { query } });
    await runSearch("cats & dogs");
    expect(query).toHaveBeenCalledWith({ text: "cats & dogs", disposition: "CURRENT_TAB" });
  });

  it.each([
    ["outside an extension", undefined],
    ["when the search API fails", { search: { query: vi.fn().mockRejectedValue(new Error("no")) } }],
  ])("opens Google %s", async (_label, chromeStub) => {
    vi.stubGlobal("chrome", chromeStub);
    const location = stubLocation();
    await runSearch("cats & dogs");
    expect(location.href).toBe("https://www.google.com/search?q=cats%20%26%20dogs");
  });
});
