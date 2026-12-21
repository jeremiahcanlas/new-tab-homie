/** No option is highlighted: typing goes to the text box. */
export const NOTHING_HIGHLIGHTED = -1;

/**
 * The option an arrow key moves to in a list of `count` options, wrapping at both ends.
 * From nothing highlighted, Down goes to the first option and Up to the last.
 */
export function nextHighlight(current: number, step: 1 | -1, count: number): number {
  if (current === NOTHING_HIGHLIGHTED) return step === 1 ? 0 : count - 1;
  return (current + step + count) % count;
}
