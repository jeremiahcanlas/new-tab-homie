/**
 * Stands in for a browser object a test only needs part of. The one place in the
 * project where a type assertion is allowed: everything else builds real values.
 */
export function partialMock<T>(implementation: Partial<T>): T {
  return implementation as T;
}

/** The focused element, for checks like `toContainElement` that need an HTMLElement. */
export function getFocusedElement(): HTMLElement {
  const focused = document.activeElement;
  if (!(focused instanceof HTMLElement)) throw new Error("No HTML element has focus");
  return focused;
}
