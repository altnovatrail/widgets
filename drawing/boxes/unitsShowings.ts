// The solver's showings of things shared out and of heaps, worked out with no DOM: how many things
// each box holds in the sharing or the heaps that show the answer, the things past the state's laid
// faded, the box the goal asks of ringed and, of the answer, the option of its number.
import {
  type HeapsScene,
  type HeapsState,
  heapsKey,
  heapsOf,
  shownHeaps,
} from "../../kinds/boxes/heaps.js";
import { isSpread } from "../../kinds/boxes/modes.js";
import { heapPart, LAID } from "../../kinds/boxes/parts.js";
import { optionPart } from "../../kinds/boxes/scene.js";
import { heldIn, type SpreadScene, spreadAnswer } from "../../kinds/boxes/spread.js";
import { NOTHING, type Showing } from "./showings.js";
import { heldAt, type UnitsScene, type UnitsState } from "./unitsShown.js";

/** The option of a number, by its part, where the scene lays one. */
const optionsOf = (scene: UnitsScene, n: number): string[] =>
  (scene.options ?? []).filter(({ id }) => id === String(n)).map(({ id }) => optionPart(id));

/**
 * The sharing that shows the answer from what a state holds, and the box the goal asks of; none
 * where the boxes hold more than that already.
 */
function sharing(
  scene: SpreadScene,
  held: readonly number[],
): { readonly key: number; readonly heaps: readonly number[]; readonly framed: string[] } | null {
  const answer = spreadAnswer(scene);
  if (answer === null) return null;
  const shared = heldIn(scene, answer.shared);
  const rounds = scene.goal?.asks === "rounds";
  // The things past the whole rounds change no answer about them.
  const heaps = rounds ? shared.map((n, i) => Math.max(n, held[i] as number)) : shared;
  if (heaps.some((n, i) => n < (held[i] as number))) return null;
  return { key: answer.key, heaps, framed: rounds ? [] : [heapPart(1)] };
}

/** The boxes the goal of heaps asks of: the fullest, the emptiest, the ones in use, or the line of the sum. */
function askedOf(scene: HeapsScene, heaps: readonly number[]): string[] {
  const asks = scene.goal?.asks;
  if (asks === "fullest") return [heapPart(scene.boxes)];
  if (asks === "emptiest") return [heapPart(1)];
  if (asks === "used") return heaps.flatMap((n, i) => (n > 0 ? [heapPart(i + 1)] : []));
  return [LAID];
}

/**
 * The worst luck of things shared out from a state: the things left laid as evenly as they can be,
 * faded, up to those that show the answer, the box that then must hold enough ringed. Refused with no
 * goal, `no-goal`; on heaps, where no luck is, `op-not-in-scene`; and where nothing is left to lay,
 * `no-answer`.
 */
export function unitsUnlucky(scene: UnitsScene, state: UnitsState): Showing | string {
  if (!isSpread(scene)) return "op-not-in-scene";
  if (scene.goal === null) return "no-goal";
  const held = heldAt(scene, state);
  const at = sharing(scene, held);
  if (at === null || at.heaps.every((n, i) => n === held[i])) return "no-answer";
  return { ...NOTHING, heaps: at.heaps, framed: at.framed };
}

/**
 * The answer from a state: the sharing, or the heaps, that show it, over what the boxes hold; the
 * box the goal asks of ringed, and the option of the number. Refused with no goal, `no-goal`; where
 * the things laid lead to no such boxes, `other-handful`.
 */
export function unitsAnswer(scene: UnitsScene, state: UnitsState): Showing | string {
  if (scene.goal === null) return "no-goal";
  if (isSpread(scene)) {
    const at = sharing(scene, heldAt(scene, state));
    if (at === null) return "other-handful";
    return { ...NOTHING, heaps: at.heaps, framed: [...at.framed, ...optionsOf(scene, at.key)] };
  }
  const heaps = shownHeaps(scene, heapsOf(scene, state as HeapsState));
  if (heaps === null) return "other-handful";
  const key = heapsKey(scene) as number;
  return {
    ...NOTHING,
    heaps,
    framed: [...askedOf(scene, heaps), ...optionsOf(scene, key)],
  };
}
