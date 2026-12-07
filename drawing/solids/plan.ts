// The plan of solids laid in CSS pixels: the floor's squares seen from above, the back row at the
// top, the squares the statement names the building stands on framed and the others dotted, each
// square of the ground with the number written on it. A square chosen by a tap, before a card of
// Pip's box writes on it, is marked. The solver's answer writes each square's number in its own
// look over what the square holds. Nothing here names the DOM.

import { floorOf } from "../../kinds/solids/count.js";
import type { Scene } from "../../kinds/solids/scene.js";
import type { Rows } from "../../kinds/solids/views.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { Sizes } from "./sizes.js";
import { type Language, planLabel, planSquareLabel, rowOf } from "./text.js";

/** The part of a square of the plan: "plan-" and its tower's part, "plan-back-2". */
export const planPart = (square: string): string => `plan-${square}`;

/** A square of the plan as laid. */
export interface LaidPlanSquare {
  /** Its part, and its tower's part, as a move of `fill` names it. */
  readonly id: string;
  readonly square: string;
  readonly box: Box;
  /** Whether the statement names it: a learner writes on it. */
  readonly ground: boolean;
  /** The number written on it; null where none is. */
  readonly number: number | null;
  readonly label: string;
}

/** The plan as laid: the part `plan`, round its squares. */
export interface LaidPlan {
  readonly id: "plan";
  readonly label: string;
  readonly box: Box;
  readonly squares: readonly LaidPlanSquare[];
  /** The dotted squares, then the framed ones, the chosen one's mark, then the numbers. */
  readonly figures: readonly Drawn[];
}

/**
 * The squares of the floor the statement names: every one for "row". The kind's reading holds the
 * ground to the squares that hold a cube, the ones `fill` writes on, so the squares framed are the
 * squares a learner fills.
 */
export function groundOf(rows: Rows, ground: Scene["ground"]): Set<string> {
  const floor = floorOf(rows);
  if (ground === "row") return new Set(floor);
  return new Set(ground ?? []);
}

/**
 * The answer written on a plan as laid: on each square of the ground whose number is not the
 * answer's already, a ground of the square's own within its frame, which hides a number written
 * there and the mark of the square chosen, and the answer's number over it.
 */
export function planAnswer(
  laid: LaidPlan,
  answer: Readonly<Record<string, number>>,
  s: Pick<Sizes, "planSquare" | "planNumber">,
): Drawn[] {
  const side = s.planSquare;
  const inset = side / 10;
  return laid.squares.flatMap((q) => {
    const number = answer[q.square];
    if (!q.ground || number === undefined || number === q.number) return [];
    return [
      rect("plan-answer", q.box.x + inset, q.box.y + inset, side - 2 * inset, side - 2 * inset),
      words(
        "plan-number answer",
        q.box.x + side / 2,
        q.box.y + side / 2,
        s.planNumber,
        String(number),
      ),
    ];
  });
}

/**
 * The plan laid from its top left corner at the size of its squares: one row of squares for each
 * row of the building, the back row at the top, one square for each place from the left; the
 * numbers the state writes, and the square chosen, by its tower's part, or none.
 */
export function layPlan(
  rows: Rows,
  ground: Scene["ground"],
  filled: Readonly<Record<string, number>>,
  chosen: string | null,
  s: Pick<Sizes, "planSquare" | "planNumber">,
  at: Point,
  lang: Language,
): LaidPlan {
  const side = s.planSquare;
  const on = groundOf(rows, ground);
  const places = rows[0]?.length ?? 0;
  const squares = floorOf(rows).map((square, i): LaidPlanSquare => {
    const row = Math.floor(i / places);
    const place = i % places;
    const isGround = on.has(square);
    const number = isGround ? (filled[square] ?? null) : null;
    return {
      id: planPart(square),
      square,
      box: { x: at.x + place * side, y: at.y + row * side, width: side, height: side },
      ground: isGround,
      number,
      label: planSquareLabel(rowOf(square), place + 1, number, isGround, lang),
    };
  });
  const inset = side / 10;
  const figures: Drawn[] = [
    ...squares
      .filter((q) => !q.ground)
      .map((q) => rect("plan-square", q.box.x, q.box.y, side, side)),
    ...squares
      .filter((q) => q.ground)
      .map((q) => rect("plan-square framed", q.box.x, q.box.y, side, side)),
    ...squares
      .filter((q) => q.ground && q.square === chosen)
      .map((q) =>
        rect(
          "plan-chosen",
          q.box.x + inset,
          q.box.y + inset,
          side - 2 * inset,
          side - 2 * inset,
          inset,
        ),
      ),
    ...squares.flatMap((q) =>
      q.number === null
        ? []
        : [
            words(
              "plan-number",
              q.box.x + side / 2,
              q.box.y + side / 2,
              s.planNumber,
              String(q.number),
            ),
          ],
    ),
  ];
  return {
    id: "plan",
    label: planLabel(lang),
    box: { x: at.x, y: at.y, width: places * side, height: rows.length * side },
    squares,
    figures,
  };
}
