import type { ReactNode } from "react";
import { COPY } from "../config/copy";
import { formatTime } from "../lib/time";
import type { Daylight } from "./daylight";

// A cubic curve in SVG units: both ends sit on the horizon (y = 60) and the top clears the date.
const ARC = { start: [14, 60], control1: [40, -20], control2: [120, -20], end: [146, 60] } as const;
const ARC_PATH = `M${ARC.start} C${ARC.control1} ${ARC.control2} ${ARC.end}`;

const pointOnArc = (t: number) => {
  const [x, y] = [0, 1].map(
    (axis) =>
      (1 - t) ** 3 * ARC.start[axis] +
      3 * (1 - t) ** 2 * t * ARC.control1[axis] +
      3 * (1 - t) * t ** 2 * ARC.control2[axis] +
      t ** 3 * ARC.end[axis]
  );
  return { x, y };
};

// Held just short of the ends, so the sun's glow rests on the horizon instead of being cut off.
const END_GAP = 0.02;

const SunOrMoon = ({ isDaytime, progress }: { isDaytime: boolean; progress: number }) => {
  const { x, y } = pointOnArc(Math.min(1 - END_GAP, Math.max(END_GAP, progress)));
  return isDaytime ? (
    <g className="fill-sun">
      <circle cx={x} cy={y} r="4.5" opacity="0.25" />
      <circle cx={x} cy={y} r="2.4" />
    </g>
  ) : (
    // A crescent, drawn from the moon's centre.
    <path className="fill-moon" transform={`translate(${x} ${y})`} d="M1 -2.6 A2.8 2.8 0 1 0 2.6 1 A2.2 2.2 0 1 1 1 -2.6Z" />
  );
};

type SunArcProps = {
  daylight: Daylight;
  timeZone?: string;
  twelveHour: boolean;
  children: ReactNode;
};

export function SunArc({ daylight, timeZone, twelveHour, children }: SunArcProps) {
  const { isDaytime, progress, arcStart, arcEnd } = daylight;
  const { sunrise, sunset } = COPY.sky;
  const label = (name: string, moment: number) => `${name} ${formatTime(new Date(moment), twelveHour, timeZone)}`;

  return (
    <div className="arc-stage">
      <div className="arc-sky">
        <svg className="arc" viewBox="0 -6 160 68" aria-hidden="true">
          <path d={ARC_PATH} fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="0.3" strokeDasharray="0.8 1.2" />
          <line x1="2" x2="158" y1="60" y2="60" stroke="white" strokeOpacity="0.4" strokeWidth="0.2" />
          <SunOrMoon isDaytime={isDaytime} progress={progress} />
        </svg>
        <div className="arc-content">{children}</div>
      </div>
      {/* Always rendered: the row holds its height until sun times are known. */}
      <p className="arc-labels">
        {arcStart !== undefined && arcEnd !== undefined && (
          <>
            <span>{label(isDaytime ? sunrise : sunset, arcStart)}</span>
            <span>{label(isDaytime ? sunset : sunrise, arcEnd)}</span>
          </>
        )}
      </p>
    </div>
  );
}
