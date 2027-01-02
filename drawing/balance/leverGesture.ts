// What the learner's touch means on a beam at the mean of all: a tap on a distance chooses where the
// next number goes, and the first one not written is chosen by itself, so that two taps on the numbers
// write both; a tap on a number writes it there, and the same number again takes it back; a tap on a
// button moves so many to its side, or lets the group that grows take so many more or give them back,
// or moves the pivot. The blocks, the beam and the products take no tap. Nothing here names the DOM.
import { type End, ends, type Lever, otherEnd } from "../../kinds/balance/lever.js";
import { type LeverMove, type LeverScene, stepsOf } from "../../kinds/balance/leverKind.js";
import { distancePart, stepPart } from "../../kinds/balance/leverParts.js";
import { numberPart } from "../../kinds/balance/scene.js";
import type { Box } from "../frame.js";
import type { LaidLever } from "./leverLayout.js";

/** What a tap lands on: a distance, a number, or a button by its side and how many it moves. */
export type LeverTarget = { readonly id: string; readonly box: Box } & (
  | { readonly written: End }
  | { readonly writes: number }
  | { readonly to: End; readonly by: number }
);

/** What may be tapped, in the keys' order: the distances, the buttons and the numbers. */
export function leverTargets(laid: LaidLever): readonly LeverTarget[] {
  const writes = laid.numbers.length > 0;
  return [
    ...ends.flatMap((end) => {
      const box = laid.chips[end];
      return writes && box !== null ? [{ id: distancePart(end), box, written: end }] : [];
    }),
    ...laid.steps.map(({ id, box, to, by }) => ({ id, box, to, by })),
    ...laid.numbers.map(({ id, box, n }) => ({ id, box, writes: n })),
  ];
}

/** The distance a number tapped is written beside: the one chosen, else the first not written. */
export function chosenEnd(laid: LaidLever, chosen: End | null): End | null {
  if (laid.numbers.length === 0) return null;
  const open = ends.filter((end) => laid.chips[end] !== null);
  if (chosen !== null && open.includes(chosen)) return chosen;
  return open.find((end) => laid.now.distances[end] === null) ?? null;
}

/** The group that alone grows; undefined where the total is told, or the pivot moves. */
const grown = ({ groups, total, plays }: Lever): End | undefined =>
  total === null && plays.has("shift") ? ends.find((end) => groups[end].count === null) : undefined;

/** The move a button makes, the pivot where it stands. */
function stepped({ lever: l }: LeverScene, laid: LaidLever, to: End, by: number): LeverMove {
  const way = to === "left" ? -by : by;
  if (l.plays.has("place")) return { place: laid.now.pivot + way };
  const group = grown(l);
  return { shift: group === undefined ? { group: to, by } : { group, by: way } };
}

/** What a tap does: the move it plays, or the distance it chooses, or that one comes first. */
export type LeverTap =
  { readonly move: LeverMove } | { readonly chosen: End } | { readonly said: "first" };

export function leverTapOn(
  scene: LeverScene,
  laid: LaidLever,
  target: LeverTarget,
  chosen: End | null,
): LeverTap {
  if ("written" in target) return { chosen: target.written };
  if ("to" in target) return { move: stepped(scene, laid, target.to, target.by) };
  const group = chosenEnd(laid, chosen);
  return group === null
    ? { said: "first" }
    : { move: { distance: { group, number: target.writes } } };
}

/**
 * The parts a move acts on, as a tap makes it: the distance and its number, or the button; none for
 * a group set at once or moved by what no button moves, which a fork's option plays. Which button
 * puts the pivot at a mean hangs on where it stands, so none is named where that is not told.
 */
export function leverTapped(
  { lever: l }: LeverScene,
  move: unknown,
  pivot?: number,
): readonly string[] {
  const m = move as Partial<Record<string, { group: End; number?: number; by?: number }>>;
  const button = (to: End, by: number) => (stepsOf(l).includes(by) ? [stepPart(to, by)] : []);
  if (typeof m.place === "number") {
    const way = pivot === undefined ? 0 : m.place - pivot;
    return button(way > 0 ? "right" : "left", Math.abs(way));
  }
  if (m.distance !== undefined) {
    return [distancePart(m.distance.group), numberPart(m.distance.number as number)];
  }
  const by = m.shift?.by;
  if (m.shift === undefined || by === undefined) return [];
  const group = grown(l) === undefined ? m.shift.group : "right";
  return button(by > 0 ? group : otherEnd(group), Math.abs(by));
}
