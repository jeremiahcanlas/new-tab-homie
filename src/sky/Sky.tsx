import type { ReactNode } from "react";
import { getSkyName } from "./daylight";
import type { Daylight } from "./daylight";

type SkyProps = { daylight: Daylight; isGrey: boolean; children: ReactNode };

export function Sky({ daylight, isGrey, children }: SkyProps) {
  return (
    <div className="sky" data-sky={getSkyName(daylight, isGrey)}>
      {children}
    </div>
  );
}
