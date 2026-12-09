import { describe, expect, it } from "vitest";
import { addSearch, filterSearches, removeSearch } from "./history";

describe("search history", () => {
  it("keeps the newest five", () => {
    expect(addSearch(["a", "b", "c", "d", "e"], "f")).toEqual(["f", "a", "b", "c", "d"]);
  });

  it("moves a repeat to the top, ignoring case and spaces", () => {
    expect(addSearch(["Banana Bread", "b"], "  banana bread ")).toEqual(["banana bread", "b"]);
  });

  it("ignores empty searches", () => {
    expect(addSearch(["a"], "   ")).toEqual(["a"]);
  });

  it("removes and filters", () => {
    expect(removeSearch(["a", "b"], "a")).toEqual(["b"]);
    expect(filterSearches(["Weather radar", "flights"], " RAD ")).toEqual(["Weather radar"]);
  });
});
