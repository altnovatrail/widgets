// What the learner's touch and keys mean on the panel of games, with no DOM: a tap on a button takes
// so many, the opponent's answer in the same move; one on the opponent's button lets it take; one
// on a number of the table or a cell marks it bad or lets the mark go; what one on a thing of two
// heaps means is heaps.ts's. A button whose take the rules would refuse is dimmed and no target.
// After a take the panel says whose turn it is and what the opponent took; after a mark, what the
// number is now.
import { type Move, positionOf } from "../../kinds/games/kind.js";
import { ANSWER, GO, markPart, TURN, takePart } from "../../kinds/games/parts.js";
import { buttonTakes, marked, type Scene } from "../../kinds/games/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import { thingsOf } from "./heaps.js";
import type { Seen } from "./rounds.js";

/** A part a tap lands on. */
export type Target = Aimed;

/** The move a tap on a part makes; none for a part no tap acts on. */
export function act(scene: Scene, part: string): Move | undefined {
  if (part === ANSWER) return { answer: 1 };
  const take = buttonTakes(scene).find((n) => takePart(n) === part);
  if (take !== undefined) return { take };
  const mark = marked(scene.board).find((n) => markPart(scene, n) === part);
  return mark === undefined ? undefined : { mark };
}

/**
 * The parts a move's taps land on, which a lesson's next tap marks: of two heaps the first thing to
 * go and then the button; none for a supposition's own.
 */
export function movedParts({ scene, state }: Seen, move: Move): readonly string[] {
  if ("answer" in move) return [ANSWER];
  if ("mark" in move) return [markPart(scene, move.mark)];
  if (!("take" in move)) return [];
  if (typeof move.take === "number") return [takePart(move.take)];
  return [...thingsOf(positionOf(scene, state).left, move.take).slice(0, 1), GO];
}

/** What the panel says after a move a tap made: the number marked or let go, else the turn now. */
export function movedSaid(
  part: string,
  move: Move,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
): string {
  return cursorSaid(parts.find(({ id }) => id === ("mark" in move ? part : TURN)));
}

/** Whether the panel lays the learner's undo and reset over a scene: a mark is let go by its tap. */
export const undoes = (scene: Scene): boolean => scene.plays.has("take");
