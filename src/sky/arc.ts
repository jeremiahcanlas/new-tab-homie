// A cubic curve in SVG units: both ends sit on the horizon (y = 60) and the top clears the date.
const ARC = { start: [14, 60], control1: [40, -20], control2: [120, -20], end: [146, 60] } as const;

export const ARC_PATH = `M${ARC.start} C${ARC.control1} ${ARC.control2} ${ARC.end}`;

/** The point `t` of the way along the arc, from 0 at sunrise to 1 at sunset. */
export const pointOnArc = (t: number) => {
  const [x, y] = [0, 1].map(
    (axis) =>
      (1 - t) ** 3 * ARC.start[axis] +
      3 * (1 - t) ** 2 * t * ARC.control1[axis] +
      3 * (1 - t) * t ** 2 * ARC.control2[axis] +
      t ** 3 * ARC.end[axis]
  );
  return { x, y };
};
