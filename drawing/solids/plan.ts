// The plan of solids laid in CSS pixels: the floor's squares seen from above, the back row at the
// top, the squares the statement names the building stands on framed and the others dotted, each
// square of the ground with the number written on it. A square chosen by a tap, before a card of
// the row of options writes on it, is marked. The solver's answer writes each square's number in its own
// look over what the square holds. The plan given in place of the building frames every square,
// writes each tower's number on its square and an empty square none, and lays the arrow under the
// front row with its word; what makes a view outlines its towers' squares and fades the others'.
// Nothing here names the DOM.

import { floorOf, towersOf } from "../../kinds/solids/count.js";
import { planPart } from "../../kinds/solids/parts.js";
import type { Scene } from "../../kinds/solids/scene.js";
import type { Rows } from "../../kinds/solids/views.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { arrowAt, boxOf } from "./building.js";
import type { Arrow, Sizes } from "./sizes.js";
import { type Language, planLabel, planSquareLabel, rowOf } from "./text.js";

export { planPart };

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
  laid: Pick<LaidPlan, "squares">,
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

/** The squares of a plan, the ground's framed, the one chosen marked, and the numbers on them. */
export function planFigures(
  squares: readonly LaidPlanSquare[],
  chosen: string | null,
  s: Pick<Sizes, "planSquare" | "planNumber">,
): Drawn[] {
  const side = s.planSquare;
  const inset = side / 10;
  return [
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
}

/**
 * The plan laid from its top left corner at the size of its squares: one row of squares for each
 * row of the building, the back row at the top, one square for each place from the left; the
 * numbers the state writes, and the square chosen, by its tower's part, or none. The plan given
 * frames every square of the floor, an empty one said to hold none.
 */
export function layPlan(
  rows: Rows,
  ground: Scene["ground"],
  filled: Readonly<Record<string, number>>,
  chosen: string | null,
  s: Pick<Sizes, "planSquare" | "planNumber">,
  at: Point,
  lang: Language,
  given = false,
): LaidPlan {
  const side = s.planSquare;
  const on = given ? new Set(floorOf(rows)) : groundOf(rows, ground);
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
  return {
    id: "plan",
    label: planLabel(lang),
    box: { x: at.x, y: at.y, width: places * side, height: rows.length * side },
    squares,
    figures: planFigures(squares, chosen, s),
  };
}

/** The plan given as laid: the plan, the arrow under it, and the room round both. */
export interface LaidGivenPlan extends LaidPlan {
  /** The arrow and its word; null where the scene's words give no arrow. */
  readonly arrow: Box | null;
  readonly room: Box;
}

/**
 * The plan given in place of the building, laid from its top left corner: every square framed,
 * each tower's number on its square, and the arrow pointing up at the middle of the front row
 * with its word under it, where the words give one, as a task's picture of a plan draws it.
 */
export function layGivenPlan(
  rows: Rows,
  arrow: { readonly sizes: Arrow; readonly word: string | null } | null,
  s: Pick<Sizes, "planSquare" | "planNumber">,
  at: Point,
  lang: Language,
): LaidGivenPlan {
  const plan = layPlan(rows, null, towersOf(rows), null, s, at, lang, true);
  if (arrow === null) return { ...plan, arrow: null, room: plan.box };
  const mid = { x: plan.box.x + plan.box.width / 2, y: plan.box.y + plan.box.height };
  const laid = arrowAt(arrow.sizes, arrow.word, mid, { x: 0, y: 1 });
  const arrowBox = boxOf(laid.points);
  const corners = [plan.box, arrowBox].flatMap((b) => [
    { x: b.x, y: b.y },
    { x: b.x + b.width, y: b.y + b.height },
  ]);
  return {
    ...plan,
    figures: [...plan.figures, ...laid.figures],
    arrow: arrowBox,
    room: boxOf(corners),
  };
}

/**
 * What makes a view, laid on the plan given: each square of a tower that makes it outlined within
 * its frame, and the number of each tower the view does not show faded under a veil of the
 * square's own ground.
 */
export function planMakers(
  laid: LaidPlan,
  makers: readonly string[],
  faded: readonly string[],
  s: Pick<Sizes, "planSquare">,
): Drawn[] {
  const side = s.planSquare;
  const inset = side / 10;
  return laid.squares.flatMap((q) => {
    if (faded.includes(q.square)) return [rect("plan-faded", q.box.x, q.box.y, side, side)];
    if (!makers.includes(q.square)) return [];
    const width = side - 2 * inset;
    return [rect("maker", q.box.x + inset, q.box.y + inset, width, width, inset)];
  });
}
