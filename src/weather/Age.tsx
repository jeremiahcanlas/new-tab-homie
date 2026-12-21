import { COPY } from "../config/copy";
import { useAge } from "../lib/time";

/** How old a stale forecast is. Its own component, so only it re-renders as the minutes pass. */
export function Age({ since }: { since: number }) {
  const age = useAge(since);
  return (
    <span>
      {COPY.listSeparator}
      {age}
    </span>
  );
}
