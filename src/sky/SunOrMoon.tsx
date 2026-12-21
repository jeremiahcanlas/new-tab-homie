import { pointOnArc } from "./arc";

// Held just short of the ends, so the sun's glow rests on the horizon instead of being cut off.
const END_GAP = 0.02;

export function SunOrMoon({ isDaytime, progress }: { isDaytime: boolean; progress: number }) {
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
}
