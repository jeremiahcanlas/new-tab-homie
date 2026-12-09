export function toDisplayTemperature(celsius: number, useCelsius: boolean): number {
  // `|| 0` turns -0 into 0.
  return Math.round(useCelsius ? celsius : (celsius * 9) / 5 + 32) || 0;
}
