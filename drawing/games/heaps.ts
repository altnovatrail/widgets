// What a tap means beside two heaps, with no DOM. A heap goes from its end, so a tap on a thing
// chooses it and every one after it in its heap, and the one button takes them: a take there is two
// numbers, which heap and how many, that a button for each could not hold. The thing tapped again is
// let go, and another takes its place, since a turn is from one heap alone. A thing that would begin
// a take the rule does not let one make is no target.
import {
  countOf,
  heapOf,
  type Left,
  leftIn,
  type Position,
  type Take,
  takesFrom,
} from "../../kinds/games/game.js";
import type { Move } from "../../kinds/games/kind.js";
import { ANSWER, GO, heapThingPart, thingPart } from "../../kinds/games/parts.js";
import type { Scene } from "../../kinds/games/scene.js";

/** The parts of the things a take takes, from the first of them, the one a tap begins it at. */
export function thingsOf(left: Left, take: Take): readonly string[] {
  const [heap, count] = [heapOf(take), countOf(take)];
  const first = leftIn(left, heap) - count + 1;
  return Array.from({ length: count }, (_, i) =>
    typeof left === "number" ? thingPart(first + i) : heapThingPart(heap, first + i),
  );
}

/** The takes a tap may begin at a position, each by the thing it begins at; none on the other's turn. */
export function beginnings(
  { rule }: Pick<Scene, "rule">,
  { left, turn }: Position,
): ReadonlyMap<string, Take> {
  const takes = turn === "child" ? takesFrom(rule, left) : [];
  return new Map(takes.map((take) => [thingsOf(left, take)[0] as string, take]));
}

/** What a tap does: chooses a thing with those after it, lets it go, or plays a move. */
export type HeapsAct = { readonly move: Move } | { readonly choose: string | undefined };

/** What a tap on a part does with a thing chosen before it or none; nothing for no target. */
export function heapsAct(
  scene: Pick<Scene, "rule">,
  position: Position,
  part: string,
  chosen: string | undefined,
): HeapsAct | undefined {
  if (part === ANSWER) return { move: { answer: 1 } };
  const takes = beginnings(scene, position);
  if (part === GO) {
    const take = chosen === undefined ? undefined : takes.get(chosen);
    return take === undefined ? undefined : { move: { take } };
  }
  if (!takes.has(part)) return undefined;
  return { choose: part === chosen ? undefined : part };
}
