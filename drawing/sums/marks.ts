// The marks of the panel of sums, worked out with no DOM: which parts are marked — the part a fork's
// supposition breaks at, the place chosen for the next card, a lesson's parts and its next tap, the
// tutor's highlights and the keys' cursor — and the shape each is drawn as round its part: a
// circle round a circle of a magic figure, a pill round a sum's tag or a number's test, the band of a line widened
// round it, a rectangle with its corners a little round round a brick, a card's cell or the box;
// on a target a circle round a ring's outer edge or a dart, a pill round an option, a rectangle
// round a board or its total.
// Each kind of mark lies at its own distance, so that every one shows at once.

import type { Move, State } from "../../kinds/sums/kind.js";
import type { Alone } from "../../kinds/sums/pictures.js";
import type { Supposition } from "../../kinds/sums/suppose.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import { inPanel, pointInPanel, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { movedParts } from "./gesture.js";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the parts a
 * supposition breaks at, the place chosen — every cell of a letter, which its digit goes into at
 * once —, a lesson's parts and its next tap where the step shows
 * the best path, the tutor's highlights and the keys' cursor.
 */
export function panelMarks(
  laid: Supposition | null,
  chosen: readonly string[],
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
  onTarget = false,
  alone: Alone | null = null,
): readonly Mark[] {
  const breaks = laid === null || laid.ring === null ? [] : [laid.ring, ...(laid.also ?? [])];
  const moved = (stage: { readonly move: Move }) => [
    ...new Set(movedParts(stage, onTarget, alone)),
  ];
  return [
    ...breaks.map((id) => ({ id, kind: "break" })),
    ...chosen.map((id) => ({ id, kind: "picked" })),
    ...allMarks(moved, lesson, undefined, highlights, cursor),
  ];
}

/** A target's parts a mark rings round: a ring or a dart of a board, and an option's pill. */
const ROUND_ON_TARGET = /^(board-[a-z0-9]+-(ring|dart)-\d+|option-\d+)$/;

/**
 * How far out from its part each kind of mark is drawn, each past the stroke of the one inside it:
 * the place chosen hugs its part, the ring of a supposition and the keys' cursor outside it, the
 * rings of the solver's showings past them, the tutor's and the lesson's farther out.
 */
const OUT: Readonly<Record<string, number>> = {
  picked: 2,
  break: 4,
  cursor: 6,
  step: 8.5,
  answer: 11,
  highlight: 13.5,
  lesson: 16,
  hint: 18.5,
};

/**
 * A card's cells and a wall's bricks touch their neighbours, and a column, its cells and its carry places, a number's places, a grid's
 * lines and its boxes lie a few pixels from theirs: their marks are drawn this much further in.
 */
const TOUCHING = 4;

/** The parts whose marks are drawn further in. */
const CLOSE =
  /^((brick|box|cell|carry|column|place|test|factor)-|(digit-sum|alternating|result|smaller|working)$|line-(row|column|diagonal)-\d)/;

/** Whether a part's marks are drawn further in: a box of a grid is a slot with an outline. */
const isClose = (part: Pick<StagePart, "id" | "outline">): boolean =>
  CLOSE.test(part.id) || (part.id.startsWith("slot-") && part.outline !== undefined);

/** The radius of a mark's corners round a brick, a card or the box. */
const CORNER = 4;

/** A mark's shape on the stage: a rectangle with its corners' radius, or a polygon. */
export type MarkShape =
  { readonly rect: Box & { readonly r: number } } | { readonly polygon: readonly Point[] };

const unit = (a: Point, b: Point): Point => {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
};

/** A rectangle's corners, in order round it, each moved out by a distance from both its sides. */
export function widened(corners: readonly Point[], out: number): Point[] {
  return corners.map((p, i) => {
    const before = corners[(i + corners.length - 1) % corners.length] as Point;
    const after = corners[(i + 1) % corners.length] as Point;
    const a = unit(after, p);
    const b = unit(before, p);
    return { x: p.x + (a.x + b.x) * out, y: p.y + (a.y + b.y) * out };
  });
}

/**
 * The shape of a mark round its part, within a panel of a size: a line by its band widened, a
 * circle as a circle, a tag as a pill, a brick, a card or the box as a rectangle a little round,
 * those that touch their neighbours or lie close to them drawn further in.
 */
export function markShape(
  mark: Mark,
  part: Pick<StagePart, "id" | "box" | "outline">,
  panel: { readonly width: number; readonly height: number },
): MarkShape {
  const base = Math.max(0, (OUT[mark.kind] ?? 6) - (isClose(part) ? TOUCHING : 0));
  // A ring's outline is its disc or its halves: its mark is the circle round its outer edge.
  const roundOnTarget = ROUND_ON_TARGET.test(part.id);
  const band = roundOnTarget ? undefined : part.outline?.[0];
  if (band !== undefined) {
    return { polygon: widened(band, base).map((p) => pointInPanel(p, panel)) };
  }
  const { id, box } = part;
  const rect = inPanel(
    {
      x: box.x - base,
      y: box.y - base,
      width: box.width + 2 * base,
      height: box.height + 2 * base,
    },
    panel,
  );
  const round = /^(slot|sum|test)-/.test(id) || roundOnTarget;
  return { rect: { ...rect, r: round ? Math.min(rect.width, rect.height) / 2 : CORNER + base } };
}
