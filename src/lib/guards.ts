export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isNumber = (value: unknown): value is number => Number.isFinite(value);

export const isNumberList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every(isNumber);

export const isTimeZone = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    // Intl throws a RangeError for unknown zone names.
    return false;
  }
};
