import { afterEach, describe, expect, it, vi } from "vitest";
import { username } from "../lib/entries";
import { readEntry, writeEntry } from "../lib/storage";
import { LIVE_CONTROLS, loadControls, saveControls } from "./preview";
import { resetSavedData } from "./sampleData";

describe("resetSavedData", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("also forgets the panel's settings, then reloads", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    writeEntry(username, "Sam");
    saveControls({ ...LIVE_CONTROLS, weather: "failed" });
    resetSavedData();
    expect(readEntry(username)).toBe("");
    expect(loadControls()).toEqual(LIVE_CONTROLS);
    expect(reload).toHaveBeenCalled();
  });
});
