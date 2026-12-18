import { renderHook, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatAge, formatDate, formatTime, useAge, useNow } from "./time";

describe("time formatting", () => {
  const when = new Date("2026-12-09T21:05:00Z");

  it("formats 12 and 24 hour time in a time zone, without AM or PM", () => {
    expect(formatTime(when, false, "America/Toronto")).toBe("16:05");
    expect(formatTime(when, true, "America/Toronto")).toBe("4:05");
    expect(formatTime(new Date("2026-12-09T05:05:00Z"), false, "America/Toronto")).toBe("00:05");
  });

  it("formats the date", () => {
    expect(formatDate(new Date(2026, 11, 9))).toBe("Wednesday, December 9");
  });

  it("describes an age", () => {
    expect(formatAge(30_000)).toBe("just now");
    expect(formatAge(5 * 60_000)).toBe("5 minutes ago");
    expect(formatAge(3_600_000)).toBe("1 hour ago");
    expect(formatAge(2 * 3_600_000)).toBe("2 hours ago");
    expect(formatAge(3 * 86_400_000)).toBe("3 days ago");
  });
});

describe("useNow", () => {
  afterEach(() => vi.useRealTimers());

  it("re-renders when the minute changes, not every second", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 12, 0, 0));
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useNow();
    });
    act(() => vi.advanceTimersByTime(59_000));
    expect(renders).toBe(1);
    act(() => vi.advanceTimersByTime(1_000));
    expect(renders).toBe(2);
    expect(result.current.getMinutes()).toBe(1);
  });
});

describe("useAge", () => {
  afterEach(() => vi.useRealTimers());

  it("turns over on the age's own minute and re-renders only when the wording changes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 12, 0, 30));
    const fourMinutesTwentyAgo = Date.now() - 4 * 60_000 - 20_000;
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useAge(fourMinutesTwentyAgo);
    });
    expect(result.current).toBe("4 minutes ago");

    // Past the clock's minute (12:01) but still 4 minutes old: no re-render.
    act(() => vi.advanceTimersByTime(39_000));
    expect(renders).toBe(1);

    // Exactly 5 minutes old at 12:01:10, not at the next clock minute.
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toBe("5 minutes ago");
    expect(renders).toBe(2);
  });
});
