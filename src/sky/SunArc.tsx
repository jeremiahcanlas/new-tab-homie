import type { ReactNode } from "react";
import { COPY } from "../config/copy";
import { formatTime } from "../lib/time";
import { ARC_PATH } from "./arc";
import type { Daylight } from "./daylight";
import { SunOrMoon } from "./SunOrMoon";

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
