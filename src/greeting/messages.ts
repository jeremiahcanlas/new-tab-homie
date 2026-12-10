import { COPY } from "../config/copy";
import type { Messages } from "../config/copy";

/** Each period lasts until the given hour, starting from midnight. */
const PERIODS: ReadonlyArray<readonly [untilHour: number, period: keyof Messages["greetings"]]> = [
  [4, "lateNight"],
  [6, "earlyMorning"],
  [12, "morning"],
  [18, "afternoon"],
  [22, "evening"],
  [24, "night"],
];

// Square brackets mark what disappears without a name: "Good morning[, {{name}}]".
const NAME_SEGMENT = /\[([^\]]*)\]/;
const NAME_PLACEHOLDER = "{{name}}";

export function pickGreeting(date: Date, random: () => number = Math.random): string {
  const hour = date.getHours();
  const [, period] = PERIODS.find(([untilHour]) => hour < untilHour) ?? PERIODS[0];
  const greetings = COPY.greetings[period];
  return greetings[Math.floor(random() * greetings.length)];
}

export function personalize(template: string, name: string): string {
  const trimmed = name.trim();
  // Function replacements keep "$&" and friends in a name from being expanded.
  return template.replace(NAME_SEGMENT, (_match, segment: string) =>
    trimmed ? segment.replace(NAME_PLACEHOLDER, () => trimmed) : ""
  );
}
