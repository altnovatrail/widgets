// What the learner's touch means on rows of shapes and numbers beside the row of options: a tap on a shape
// chooses that shape, every copy of it, and on the shape chosen lets it go; a tap on a number of the
// box then writes it in place of the shape, the move swap — the number the shape holds taking it
// back —, and with no shape chosen chooses the number, the move choose, but where the goal asks the
// shapes' numbers, which no number chosen answers: there it plays nothing and says a shape comes
// first. A number or the "?" on a row, a side, a row and its "=" take no tap: they
// are the pen's to mark. A take and a supposition are no tap either: a lesson's fork plays them by
// its option, the tutor by its handle. Where the scene joins its rows no number is written in a
// shape, so a tap on a row, wherever on it, adds it into the new row or takes it out, the move join,
// and a tap on the button takes half of the new row or gives it back, the move halve; where a row
// comes off a row, a tap on a row takes it off, and the button shares what is left, the move share, as
// it does the sum of the rows where the scene shares that: one tap one step, as a solution goes. Nothing here names the DOM.
import { asksValues } from "../../kinds/balance/box.js";
import { sharesSum } from "../../kinds/balance/join.js";
import type { Move, Scene } from "../../kinds/balance/kind.js";
import type { Box } from "../frame.js";
import type { LaidRows } from "./rows.js";

/**
 * What a tap lands on: a copy of a shape on a row, by the shape's ID, or a number of the box; where
 * the scene joins its rows, a row by its number from 1, the new one's button, or a number.
 */
export type RowTarget = { readonly id: string; readonly box: Box } & (
  | { readonly shape: string }
  | { readonly number: number }
  | { readonly join: number }
  | { readonly button: "halve" | "share" }
);

/**
 * What a tap may land on, in the keys' order: every copy of a shape, row by row, then the numbers
 * of the box; where the scene joins its rows, the task's rows, the button and the numbers. Rows with
 * no box, a scene of moves on them, have none: their moves are no tap.
 */
export function rowTargets(scene: Scene, laid: LaidRows): readonly RowTarget[] {
  if (scene.box.length === 0) return [];
  const numbers = laid.numbers.map((n) => ({ id: n.id, box: n.box, number: n.n }));
  if (laid.sum !== null) {
    const { button } = laid.sum;
    const takes = sharesSum(scene) ? "share" : "halve";
    return [
      ...laid.rows.filter((r) => !r.asked).map((r) => ({ id: r.id, box: r.box, join: r.n })),
      ...(button === null ? [] : [{ id: button.id, box: button.box, button: takes } as const]),
      ...numbers,
    ];
  }
  return [
    ...laid.rows.flatMap((row) =>
      row.items.flatMap((it) =>
        "thing" in it.token ? [{ id: it.id, box: it.box, shape: it.token.thing }] : [],
      ),
    ),
    ...numbers,
  ];
}

/** What a tap on the rows does: the move it plays, if any, and the shape left chosen after it. */
export interface RowTap {
  readonly move?: Move;
  readonly place: null;
  readonly shape: string | null;
  readonly said?: "shape" | "shapeFirst";
}

/** What a tap on a target of the rows does, with a shape chosen or none. */
export function rowTapOn(scene: Scene, target: RowTarget, shape: string | null): RowTap {
  if ("join" in target) return { move: { join: target.join }, place: null, shape: null };
  if ("button" in target) {
    const move = target.button === "share" ? { share: true as const } : { halve: true as const };
    return { move, place: null, shape: null };
  }
  if ("shape" in target) {
    return target.shape === shape
      ? { place: null, shape: null }
      : { place: null, shape: target.shape, said: "shape" };
  }
  if (shape !== null) {
    return { move: { swap: { shape, number: target.number } }, place: null, shape: null };
  }
  if (asksValues(scene)) return { place: null, shape: null, said: "shapeFirst" };
  return { move: { choose: target.number }, place: null, shape: null };
}
