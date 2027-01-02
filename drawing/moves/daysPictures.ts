// The figures of two days in a square of 100 by 100, worked out with no DOM: the far end of the
// road, a school with its clock and its flag. The home, the car and the one on foot are the line's
// set.
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";

const SCHOOL: readonly Drawn[] = [
  path("p-red", "M52 4 L74 11 L52 18 Z"),
  rect("p-dark", 49, 4, 3, 26, 0),
  rect("p-yellow", 6, 52, 88, 44, 2),
  path("p-orange", "M2 54 L14 40 L86 40 L98 54 Z"),
  rect("p-yellow", 32, 40, 36, 56, 0),
  path("p-orange", "M26 42 L50 24 L74 42 Z"),
  circle("p-white", 50, 53, 8),
  path("school-hands", "M50 48 L50 53 L54 55"),
  rect("p-brown", 42, 72, 16, 24, 2),
  ...[12, 76].map((x) => rect("p-blue", x, 62, 12, 14, 1)),
];

export const schoolAt = (box: Box): Stamp => ({ look: "thing", box, figures: SCHOOL });
