// The marks of the panel of dots, worked out with no DOM: which parts are marked — the number of
// the row of options chosen, the side of a plane figure chosen to write on, the answer the tutor shows, a lesson's parts and its next tap, the tutor's
// highlights, the keys' cursor — and the figure each mark is drawn as. A piece or a band is marked
// along its shape, since the boxes of a triangle's pieces overlap, and the keys' cursor on either
// is the square a finger taps; a stretch of a line, a band's side and a figure's side are marked
// along their band;
// every other part by a rectangle round its box or within it, kept within the panel.

import { bandPart } from "../../kinds/dots/bands.js";
import type { Move, State } from "../../kinds/dots/kind.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, path, rect } from "../line/shapes.js";
import { inPanel, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { movedParts } from "./gesture.js";
import { type Layout, pathOf } from "./layout.js";
import type { Held } from "./showing.js";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the number chosen
 * and the side chosen to write a length on, but one whose number's place says that itself, the
 * marks of the answer the tutor shows, a lesson's parts and its next tap where the step shows the
 * best path, the tutor's highlights and the keys' cursor.
 */
export function panelMarks(
  held: Held,
  answer: readonly Mark[],
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
  side?: string,
): readonly Mark[] {
  return [
    ...(held.chosen === null ? [] : [{ id: boxPart(held.chosen), kind: "chosen" }]),
    ...(side === undefined ? [] : [{ id: side, kind: "chosen" }]),
    ...answer,
    ...allMarks(movedParts, lesson, undefined, highlights, cursor),
  ];
}

/**
 * How far out of its part's box a rectangle of a mark is drawn: what the part holds, the number
 * chosen, lies within its cell, since the cells of the box share their edges, and the answer the
 * tutor frames within that ring; the cursor on the edge; what points at the part — a lesson's
 * mark, its next tap, the tutor's highlight — 2 round it, which keeps two copies 4 apart told apart.
 */
function distance(kind: string): number {
  if (kind === "chosen") return -3;
  if (kind === "answer") return -7;
  return kind === "cursor" ? 0 : 2;
}

/** The inset of the cursor within the square a finger taps a piece or a band in. */
const SQUARE_INSET = 2;

/**
 * The figures of the marks on the parts given, each of the class `mark` and its kind, within a
 * panel of a width and the height the state asks; a mark on a part the panel lacks lays nothing.
 */
export function markFigures(
  marks: readonly Mark[],
  parts: readonly StagePart[],
  l: Layout,
  height: number,
): Drawn[] {
  const byId = new Map(parts.map((part) => [part.id, part] as const));
  const shaped = new Map<string, { readonly shape: readonly Point[]; readonly square: Box }>([
    ...l.pieces.map((piece) => [piecePart(piece.number), piece] as const),
    ...(l.lattice?.bands ?? []).map(
      (b) => [bandPart(b.id), { shape: b.corners, square: b.square }] as const,
    ),
  ]);
  return marks.flatMap((mark): Drawn[] => {
    const look = `mark ${mark.kind}`;
    const piece = shaped.get(mark.id);
    if (piece !== undefined && mark.kind === "cursor") {
      const s = piece.square;
      const side = Math.max(0, s.width - 2 * SQUARE_INSET);
      return [rect(look, s.x + SQUARE_INSET, s.y + SQUARE_INSET, side, side, 4)];
    }
    if (piece !== undefined) return [path(look, pathOf(piece.shape, true))];
    const part = byId.get(mark.id);
    if (part === undefined) return [];
    if (part.outline !== undefined) {
      return [path(look, part.outline.map((polygon) => pathOf(polygon, true)).join(" "))];
    }
    const out = distance(mark.kind);
    const m: Box = inPanel(
      {
        x: part.box.x - out,
        y: part.box.y - out,
        width: part.box.width + 2 * out,
        height: part.box.height + 2 * out,
      },
      { width: l.width, height },
    );
    return [rect(look, m.x, m.y, m.width, m.height, Math.max(2, 6 + out))];
  });
}
