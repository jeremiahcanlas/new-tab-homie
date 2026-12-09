import { describe, expect, it } from "vitest";
import { getDaylight } from "./daylight";

const at = (iso: string) => Date.parse(`${iso}-05:00`);
const DAY = 86_400_000;
const days = ["2026-12-08", "2026-12-09", "2026-12-10"];
const sun = {
  sunrises: days.map((day) => at(`${day}T07:39`)),
  sunsets: days.map((day) => at(`${day}T16:40`)),
  isDay: true,
};

describe("getDaylight", () => {
  it("is halfway along the arc at solar noon", () => {
    expect(getDaylight(at("2026-12-09T12:09:30"), sun)).toMatchObject({ phase: "day", progress: 0.5 });
  });

  it("is dawn shortly before sunrise", () => {
    expect(getDaylight(at("2026-12-09T07:00"), sun)).toMatchObject({ phase: "dawn", isDaytime: false });
  });

  it("is dusk just after sunset, with the arc running to the next sunrise", () => {
    expect(getDaylight(at("2026-12-09T16:42"), sun)).toMatchObject({
      phase: "dusk",
      isDaytime: false,
      arcStart: at("2026-12-09T16:40"),
      arcEnd: at("2026-12-10T07:39"),
    });
  });

  it("is night late in the evening", () => {
    expect(getDaylight(at("2026-12-09T23:00"), sun).phase).toBe("night");
  });

  it("keeps the sun on the arc when the data is days old", () => {
    expect(getDaylight(at("2026-12-14T12:09:30"), sun)).toMatchObject({ phase: "day", progress: 0.5 });
  });

  it("follows isDay during polar night and polar day", () => {
    const midnight = at("2026-12-09T00:00");
    expect(
      getDaylight(midnight + DAY / 2, { sunrises: [midnight], sunsets: [midnight], isDay: false })
    ).toEqual({ phase: "night", isDaytime: false, progress: 0.5 });
    expect(
      getDaylight(midnight + DAY / 2, { sunrises: [midnight], sunsets: [midnight + DAY], isDay: true })
    ).toEqual({ phase: "day", isDaytime: true, progress: 0.5 });
  });

  it("assumes 6 to 6 on this computer with no data, without sun times", () => {
    expect(getDaylight(new Date(2026, 11, 9, 12).getTime())).toEqual({
      phase: "day",
      isDaytime: true,
      progress: 0.5,
    });
  });
});
