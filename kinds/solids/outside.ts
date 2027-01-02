// What a building of cubes shows on its outside, turned any way, its bottom too: how many squares
// there are, or how many dots at most or at least where every cube is an ordinary die. Two cubes
// side by side are glued, each by a whole face that is then inside. The squares are counted by the
// six sides, each pair across alike, and by those a hollow hides from every side; the dots as all
// the dice have less what their glued faces hide: two faces across from each other hide 7 whatever
// the die, and of faces that are not across a die hides 1, 2 and 3 at least, 6, 5 and 4 at most.
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import { type Rows, sideView, topView } from "./views.js";

export const outsides = ["largest", "smallest"] as const;
export type Outside = (typeof outsides)[number];

/** How many squares of a cube's face the outside has, or how many dots. */
export type OutsideGoal = { readonly surface: true } | { readonly outside: Outside };
export const outsideGoals = ["surface", "outside"] as const;

/** All the dots of a die, and those of two faces across from each other. */
const dieDots = 21;
const acrossDots = 7;

export interface Outer {
  readonly thing: string;
  readonly value: number;
  /**
   * The squares from above, the front and the right, and those in hollows; or the dots of all the
   * dice and those their glued faces hide.
   */
  readonly witness:
    | {
        readonly top: number;
        readonly front: number;
        readonly right: number;
        readonly hollows: number;
      }
    | { readonly dots: number; readonly glued: number };
}

const sum = (numbers: readonly number[]) => numbers.reduce((all, n) => all + n, 0);

const at = (rows: Rows, r: number, p: number) => rows[r]?.[p] ?? 0;

/** The squares of a building's outside, by the sides they are seen from. */
export function surfaceOf(rows: Rows) {
  const top = sum(topView(rows).flat());
  const front = sum(sideView(rows, "front"));
  const right = sum(sideView(rows, "right"));
  // Every wall is where a tower stands higher than its neighbour; a side's view counts two of each.
  const walls = sum(
    rows.flatMap((row, r) =>
      row.flatMap((n, p) =>
        [at(rows, r - 1, p), at(rows, r + 1, p), at(rows, r, p - 1), at(rows, r, p + 1)].map(
          (next) => Math.max(0, n - next),
        ),
      ),
    ),
  );
  return { top, front, right, hollows: walls - 2 * (front + right) };
}

/** The dots of the faces a building's dice are glued by, at least or at most. */
export function gluedDots(rows: Rows, least: boolean): number {
  let hidden = 0;
  rows.forEach((row, r) => {
    row.forEach((n, p) => {
      for (let z = 0; z < n; z++) {
        const has = (dr: number, dp: number) => (at(rows, r + dr, p + dp) > z ? 1 : 0);
        const axes = [has(-1, 0) + has(1, 0), has(0, -1) + has(0, 1), +(z > 0) + +(z + 1 < n)];
        const both = axes.filter((glued) => glued === 2).length;
        const one = axes.filter((glued) => glued === 1).length;
        const fewest = (one * (one + 1)) / 2;
        hidden += acrossDots * both + (least ? fewest : acrossDots * one - fewest);
      }
    });
  });
  return hidden;
}

/** The card of a goal of the outside of a building, or what the scene lacks. */
export function outerOf(goal: OutsideGoal, rows: Rows, cards: readonly Card[]): Outer | SceneError {
  if ("surface" in goal) {
    const witness = surfaceOf(rows);
    const { top, front, right, hollows } = witness;
    const value = 2 * (top + front + right) + hollows;
    const card = cardOf(cards, value, "the squares outside");
    return "path" in card ? card : { thing: card.id, value, witness };
  }
  const dots = dieDots * sum(rows.flat());
  const glued = gluedDots(rows, goal.outside === "largest");
  const card = cardOf(cards, dots - glued, "the dots outside");
  return "path" in card ? card : { thing: card.id, value: dots - glued, witness: { dots, glued } };
}
