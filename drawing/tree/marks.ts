// The marks of the panel of tree, worked out with no DOM: which parts are marked — a lesson's parts
// and its next tap, the tutor's highlights, the keys' cursor —, each drawn as the rectangle round
// its part's box that `markBox` of the shared panel gives: a node's cell, the root's target, a tick
// cell, a group of the choices or a thing of it, an option's pill as a pill. The option chosen is
// the state's, ringed with it.

import type { Move, State } from "../../kinds/tree/kind.js";
import type { Lesson } from "../../shell/widget.js";
import { allMarks, type Mark } from "../solver.js";
import { movedParts } from "./gesture.js";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: a lesson's parts
 * and its next tap where the step shows the best path, the tutor's highlights and the keys' cursor.
 */
export function panelMarks(
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return allMarks(movedParts, lesson, undefined, highlights, cursor);
}
