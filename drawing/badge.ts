// The green badge of a number that the solver's showings lay over a thing — a way's number at its
// leaf, a coin's money counted on, a ball's place in the unluckiest handful —, worked out with no
// DOM, so that the panels that lay one lay it alike.
import { reckon } from "./cards/picture.js";
import type { Box } from "./frame.js";
import { type Drawn, rect, words } from "./line/shapes.js";

/** The type of a number in its badge, on a phone and on an iPad. */
export const BADGE = { phone: 10, ipad: 14 } as const;

/** How far a badge's ends lie out from its number. */
const PAD = 2;

/**
 * The badge of a number at the top right of a box, within it: a way's at its leaf's cell; a text of
 * several numbers, "1,3", where one thing is shown for each.
 */
export function badgeOf(cell: Box, n: number | string, size: number): Drawn[] {
  const text = String(n);
  const height = Math.min(cell.height, 1.4 * size);
  const width = Math.min(cell.width, Math.max(height, reckon(text) * size + 2 * PAD));
  const x = cell.x + cell.width - width;
  const y = cell.y;
  return [
    rect("shown-badge", x, y, width, height, height / 2),
    words("shown-way", x + width / 2, y + height / 2, size, text),
  ];
}

/**
 * A round thing's box moved up and right by half a badge's height, so that a badge at its top right
 * straddles the thing's corner and leaves what the thing shows — a coin's number, a ball's mark — in
 * sight.
 */
export const cornered = (box: Box, size: number): Box => ({
  ...box,
  x: box.x + 0.7 * size,
  y: box.y - 0.7 * size,
});
