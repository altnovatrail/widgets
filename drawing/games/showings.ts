// The tutor's showings on the panel of games, worked out with no DOM from the scene and the state by
// the game itself. The next move: the button of a take that is sure to win or of the opponent's
// turn, or the next number to mark. The answer: the first take ringed on its button, the bad numbers
// ringed, or the takes of both to the win in the log. And why a number is bad or not: the number
// ringed, and those its takes lead to. What a showing lays is laid by shown.ts;
// the showings on places are placesShowings.ts's.
import { type Left, type Ply, type Take, total, winning } from "../../kinds/games/game.js";
import { counted } from "../../kinds/games/index.js";
import { nextMark, nextMove, positionOf } from "../../kinds/games/kind.js";
import { ANSWER, GO, markPart, takePart } from "../../kinds/games/parts.js";
import { across, buttonTakes, leftAtFirst, type Scene } from "../../kinds/games/scene.js";
import { thingsOf } from "./heaps.js";
import type { Seen } from "./rounds.js";

export interface Showing {
  /** The parts of the next move, ringed. */
  readonly next: readonly string[];
  /** The parts of the answer, ringed, and the takes to the win still to make. */
  readonly answer: readonly string[];
  readonly line: readonly Ply[];
  /** The number shown and those one take leads to from it, by their parts. */
  readonly number: { readonly id: string; readonly leads: readonly string[] } | null;
  /** On places, the opponent's squares on the way to the win. */
  readonly theirs: readonly string[];
}

export const NOTHING: Showing = { next: [], answer: [], line: [], number: null, theirs: [] };

/** The parts of a take: its button, or of two heaps the things it takes and the one button. */
const partsOfTake = (left: Left, take: Take): readonly string[] =>
  typeof take === "number" ? [takePart(take)] : [...thingsOf(left, take), GO];

/**
 * The next move toward the goal from a state, by its part; refused with no goal, `no-goal`; at the
 * goal, `met`; once the game is over, `over`; and where no take is sure to win, `no-answer`.
 */
export function nextShown({ scene, state }: Seen): Showing | string {
  if (scene.goal === null) return "no-goal";
  if (counted.meets(scene, state)) return "met";
  const mark = nextMark(scene, state);
  if (mark !== undefined) return { ...NOTHING, next: [markPart(scene, mark)] };
  const position = positionOf(scene, state);
  if (total(position.left) === 0) return "over";
  const move = nextMove(scene, position);
  if (move === undefined) return "no-answer";
  return { ...NOTHING, next: "take" in move ? partsOfTake(position.left, move.take) : [ANSWER] };
}

/**
 * The answer: the first take, every number asked, or the takes to the win from the state; refused
 * with no goal, `no-goal`; the first take once one was made, `past`; for the win, at it, `met`, once
 * the game is lost, `over`, and where the opponent can always win, `no-answer`.
 */
export function answerShown({ scene, state }: Seen): Showing | string {
  const { goal, rule } = scene;
  if (goal === null) return "no-goal";
  if (goal.asks === "first") {
    const { left } = positionOf(scene, state);
    const fresh = String(left) === String(leftAtFirst(scene.board));
    return fresh ? { ...NOTHING, answer: partsOfTake(left, goal.take) } : "past";
  }
  if (goal.asks !== "win") {
    return { ...NOTHING, answer: goal.bad.map((n) => markPart(scene, n)) };
  }
  if (counted.meets(scene, state)) return "met";
  const position = positionOf(scene, state);
  if (total(position.left) === 0) return "over";
  const line = winning(rule, position);
  return line === null ? "no-answer" : { ...NOTHING, line };
}

/**
 * A number of the table or a cell with those one take leads to; refused on a heap with no table and
 * on two heaps, `no-table`, and for a number the scene has not and the strip's last cell, `no-number`.
 */
export function numberShown(scene: Scene, n: number): Showing | string {
  const { board } = scene;
  if (board.of === "heaps" || (board.of === "heap" && board.table === null)) return "no-table";
  const left = across(board, n);
  const most = board.of === "heap" ? (board.table ?? 0) : board.cells - 1;
  if (left < 1 || left > most) return "no-number";
  const leads = buttonTakes(scene).filter((take) => take <= left);
  return {
    ...NOTHING,
    number: {
      id: markPart(scene, n),
      leads: leads.map((take) => markPart(scene, across(board, left - take))),
    },
  };
}

/** Two showings of one version together. */
export const joined = (before: Showing, showing: Showing): Showing => ({
  next: showing.next.length > 0 ? showing.next : before.next,
  answer: showing.answer.length > 0 ? showing.answer : before.answer,
  line: showing.line.length > 0 ? showing.line : before.line,
  number: showing.number ?? before.number,
  theirs: showing.answer.length > 0 ? showing.theirs : before.theirs,
});
