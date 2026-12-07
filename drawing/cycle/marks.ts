// The marks of the panel of a dial, worked out with no DOM: which parts are marked — a lesson's
// parts and its next tap, the tutor's highlights, the keys' cursor — and the figure each mark is
// drawn as. A clock is marked by a ring, round its rim, or for the keys' cursor within it; a gap
// and a hand along their outline; an hour and a button by a rectangle round its box, the cursor on
// its edge. Every mark keeps within the panel.

import type { Move, State } from "../../kinds/cycle/kind.js";
import type { Lesson } from "../../shell/widget.js";
import { pathOf } from "../dots/layout.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";
import { inPanel, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { movedParts } from "./gesture.js";
import type { Layout } from "./layout.js";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: a lesson's parts
 * and its next tap where the step shows the best path, the tutor's highlights and the keys' cursor.
 * The clock chosen is the state's, ringed with it.
 */
export function panelMarks(
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return allMarks(movedParts, lesson, undefined, highlights, cursor);
}

/**
 * How far out of a part a mark is drawn: the keys' cursor on a clock within its rim, clear of the
 * ring round the clock chosen, and on the edge of any other part; what points at the part — a
 * lesson's mark, its next tap, the tutor's highlight — round it.
 */
const distance = (kind: string, clock: boolean): number => {
  if (kind === "cursor") return clock ? -3 : 0;
  return clock ? 5 : 2;
};

/** Half the widest stroke of a mark, which keeps a ring inside the panel's edge. */
const HALF_STROKE = 1.5;

/**
 * The figures of the marks on the parts given, each of the class `mark` and its kind, within the
 * panel; a mark on a part the panel lacks lays nothing.
 */
export function markFigures(
  marks: readonly Mark[],
  parts: readonly StagePart[],
  l: Layout,
): Drawn[] {
  const byId = new Map(parts.map((part) => [part.id, part] as const));
  const clocks = new Map(l.clocks.map((c) => [c.clock.id, c] as const));
  return marks.flatMap((mark): Drawn[] => {
    const look = `mark ${mark.kind}`;
    const c = clocks.get(mark.id);
    if (c !== undefined) {
      const { x, y } = c.centre;
      const room = Math.min(x, l.width - x, y, l.height - y) - HALF_STROKE;
      return [circle(look, x, y, Math.min(c.size / 2 + distance(mark.kind, true), room))];
    }
    const part = byId.get(mark.id);
    if (part === undefined) return [];
    if (part.outline !== undefined) {
      return [path(look, part.outline.map((polygon) => pathOf(polygon, true)).join(" "))];
    }
    const out = distance(mark.kind, false);
    const b = part.box;
    const m = inPanel(
      { x: b.x - out, y: b.y - out, width: b.width + 2 * out, height: b.height + 2 * out },
      l,
    );
    return [rect(look, m.x, m.y, m.width, m.height, 6 + out)];
  });
}
