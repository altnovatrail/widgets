// The fold a tap on a line's tab makes and the side it lays over, apart from the gestures so that a
// show handle's module reaches it without the kind's registry and its solvers.
import type { Move } from "../../kinds/cells/kind.js";
import type { GridLine, Side } from "./geometry.js";
import { type Picture, paperExtent } from "./picture.js";

/** The name of a side of a line, as a fold of paper lays it. */
function sideName(line: GridLine, side: Side): string {
  if (line.vertical) return side === "a" ? "left" : "right";
  return side === "a" ? "top" : "bottom";
}

/**
 * The side of a line the paper is narrower on, which a tap on its tab lays over; the left or top
 * one where both are as wide.
 */
export function narrower(picture: Picture, line: GridLine): Side {
  const extent = paperExtent(picture);
  const [first, last] = line.vertical ? [extent.c0, extent.c1] : [extent.r0, extent.r1];
  return last + 1 - line.k < line.k - first ? "b" : "a";
}

/** The side with fewer cells of paper, which the prototype folds over: the left or top one on a tie. */
export function smaller(picture: Picture, line: GridLine): Side {
  let a = 0;
  let b = 0;
  for (const place of picture.places) {
    if (place.hole) continue;
    const at = line.vertical ? place.col : place.row;
    if (at < line.k) a++;
    else b++;
  }
  return b < a ? "b" : "a";
}

/** The fold along a line with a side laid over: the scene's fold, or a fold of its paper. */
export function foldMove(picture: Picture, line: GridLine, side: Side): Move {
  if (picture.operations.has("fold")) return { fold: { line: line.name } };
  return { paper: { fold: { line: line.name, lay: sideName(line, side) } } };
}

/** The side a tap on a line's tab lays over: the paper's narrower part, or the side with fewer cells. */
export function tabSide(picture: Picture, line: GridLine): Side {
  return picture.operations.has("fold") ? smaller(picture, line) : narrower(picture, line);
}
