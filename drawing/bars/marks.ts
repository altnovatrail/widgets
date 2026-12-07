// The marks of the panel of bars, worked out with no DOM: which parts are marked — a lesson's parts
// and its next tap, the tutor's highlights, the keys' cursor — and the rectangle each mark is drawn
// as round its part's box: round an option's pill as a pill, round any other part with its corners
// a little round; what points at a part 2 out of it, the cursor on its edge; each within the panel.
// The option chosen is the state's, ringed with it.

import type { Move, State } from "../../kinds/bars/kind.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { inPanel } from "../panel.js";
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

/** How far out of a part's box a mark is drawn: the cursor on its edge, any other 2 round it. */
const outOf = (kind: string): number => (kind === "cursor" ? 0 : 2);

/** The radius of a part's corners: an option's pill round at its ends, any other part a little. */
const CORNER = 4;

/** The rectangle of a mark round its part's box, within a panel of a size. */
export function markBox(
  mark: Mark,
  box: Box,
  panel: { readonly width: number; readonly height: number },
): Box & { readonly r: number } {
  const out = outOf(mark.kind);
  const m = inPanel(
    { x: box.x - out, y: box.y - out, width: box.width + 2 * out, height: box.height + 2 * out },
    panel,
  );
  const pill = mark.id.startsWith("option-");
  return { ...m, r: (pill ? box.height / 2 : CORNER) + out };
}
