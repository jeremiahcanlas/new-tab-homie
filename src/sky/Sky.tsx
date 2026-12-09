import type { ReactNode } from "react";
import type { Daylight } from "./daylight";

type SkyProps = { daylight: Daylight; isGrey: boolean; children: ReactNode };

export function Sky({ daylight, isGrey, children }: SkyProps) {
  const greySky = daylight.phase === "night" ? "grey-night" : "grey-day";
  return (
    <div className="sky" data-sky={isGrey ? greySky : daylight.phase}>
      {children}
    </div>
  );
}
