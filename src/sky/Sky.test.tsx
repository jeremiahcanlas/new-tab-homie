import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sky } from "./Sky";
import { SunArc } from "./SunArc";

const sunrise = Date.parse("2026-12-09T07:39-05:00");
const sunset = Date.parse("2026-12-09T16:40-05:00");
const day = { phase: "day" as const, isDaytime: true, progress: 0.5, arcStart: sunrise, arcEnd: sunset };

const labels = (container: HTMLElement) =>
  [...container.querySelectorAll(".arc-labels span")].map((label) => label.textContent);

const showArc = (daylight: Parameters<typeof SunArc>[0]["daylight"]) =>
  render(
    <SunArc daylight={daylight} timeZone="America/Toronto" twelveHour>
      content
    </SunArc>
  );

describe("SunArc", () => {
  it("labels sunrise on the left and sunset on the right by day", () => {
    const { container } = showArc(day);
    expect(labels(container)).toEqual(["Sunrise 7:39", "Sunset 4:40"]);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("swaps the labels at night", () => {
    const { container } = showArc({ ...day, phase: "night", isDaytime: false, arcStart: sunset, arcEnd: sunrise });
    expect(labels(container)).toEqual(["Sunset 4:40", "Sunrise 7:39"]);
  });

  it.each([0, 1])("keeps the sun's glow above the horizon at progress %s", (progress) => {
    const { container } = showArc({ phase: "dusk", isDaytime: true, progress });
    const glow = container.querySelector(".fill-sun circle");
    const lowestPoint = Number(glow?.getAttribute("cy")) + Number(glow?.getAttribute("r"));
    expect(lowestPoint).toBeLessThanOrEqual(60);
  });

  it("keeps the label row without sun times, so nothing moves when they arrive", () => {
    const { container } = showArc({ phase: "day", isDaytime: true, progress: 0.5 });
    expect(container.querySelector(".arc-labels")).toBeEmptyDOMElement();
  });
});

describe("Sky", () => {
  it.each([
    ["dusk", false, "dusk"],
    ["day", true, "grey-day"],
    ["night", true, "grey-night"],
  ] as const)("paints %s (grey: %s) as %s", (phase, isGrey, expected) => {
    const { container } = render(
      <Sky daylight={{ phase, isDaytime: true, progress: 0 }} isGrey={isGrey}>
        child
      </Sky>
    );
    expect(container.firstElementChild).toHaveAttribute("data-sky", expected);
  });
});
