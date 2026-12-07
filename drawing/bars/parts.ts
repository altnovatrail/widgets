// The small figure of a part of a thing of bars, drawn in each cell of the strip under the thing:
// a leg in its sock, a wheel and an ear — no word, so a child reads the strip as legs, wheels or
// ears to count — and the head that shows over a fence. Each is figures in a square of 100 by
// 100, as a picture of the line's set is, painted by the paints of a thing of
// `drawing/things.css`, so the drawing stamps it at a cell's size in either theme. Nothing here
// names the DOM.

import type { PartName } from "../../kinds/bars/scene.js";
import { circle, type Drawn, path, rect, ring } from "../line/shapes.js";
import { type Paint, paint } from "../line/thing.js";

const c = (p: Paint, cx: number, cy: number, r: number) => circle(paint(p), cx, cy, r);

/** Each part's figures, back to front. */
export const PART_FIGURES: Readonly<Record<PartName, readonly Drawn[]>> = {
  // A leg in a sock, its foot to the right, as Pip knits one for every leg: the sock's shape tells
  // a leg at the smallest cell, its white cuff the sock.
  leg: [
    path(
      paint("red"),
      "M30 8 L64 8 L64 58 Q64 66 72 68 L84 71 Q96 74 96 85 Q96 96 82 96 L42 96 Q30 96 30 84 Z",
    ),
    rect(paint("white"), 30, 8, 34, 16, 3),
  ],
  // A wheel: a dark tyre round a grey rim and its hub.
  wheel: [ring(paint("dark"), 50, 50, 46, 30), c("grey", 50, 50, 30), c("dark", 50, 50, 9)],
  // A long ear standing up, its pink inside, as a rabbit's two are counted.
  ear: [
    path(paint("grey"), "M50 4 Q80 30 75 70 Q71 96 50 96 Q29 96 25 70 Q20 30 50 4 Z"),
    path(paint("pink"), "M50 22 Q65 42 62 70 Q60 86 50 86 Q40 86 38 70 Q35 42 50 22 Z"),
  ],
};

/**
 * A head over a fence: a round face with two eyes and the neck under it, the same for each kind, so
 * that only the strip of its parts tells a hen from a cat — as a child draws a circle for each head.
 * The fence's planks, laid from three fifths of the square down, hide the neck.
 */
export const HEAD_FIGURES: readonly Drawn[] = [
  rect(paint("tan"), 40, 50, 20, 50, 4),
  c("tan", 50, 34, 30),
  c("dark", 39, 30, 5),
  c("dark", 61, 30, 5),
];
