// A tower of dice, one on another from the table up: each shows its front and its right, and the
// highest its top too. The lying faces, the top and the bottom of every die, go in twos that add up
// to 7, so all of them but the top of the tower are told by how many dice there are and that top:
// no side of a die is read for it. Nothing in a tower moves.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import { acrossSum, isDie, maxDots } from "./dice.js";
import { readWords } from "./read.js";

/** The fewest dice of a tower and the most. */
export const leastTower = 2;
export const mostTower = 4;

export interface Tower {
  readonly label: string | null;
  /** The dots each die shows, from the table up; the top is the highest die's alone. */
  readonly dice: readonly { readonly front: number; readonly right: number }[];
  readonly top: number;
}

/**
 * The parts of a tower: the whole, a die by its place from the table, and a face of it in sight.
 */
export const towerWhole = "tower";
export const towerDie = (place: number) => `tower-${place}`;
export const towerFace = (place: number, face: "top" | "front" | "right") =>
  `${towerDie(place)}-${face}`;

/** The faces a die of a tower shows: its top on the highest alone. */
export const towerFaces = (tower: Tower, place: number): readonly ("top" | "front" | "right")[] =>
  place === tower.dice.length ? ["top", "front", "right"] : ["front", "right"];

/** A tower of dice, or undefined with every error it names. */
export function readTower(value: unknown, errors: SceneError[]): Tower | undefined {
  const path = "/tower";
  const before = errors.length;
  const o = object(value, path, errors, ["dice", "top"], ["label"]);
  if (o === undefined) return undefined;
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  const top = integer(o.top, pointer(path, "top"), errors, 1, maxDots);
  const at = pointer(path, "dice");
  const dice = (array(o.dice, at, errors, leastTower, mostTower) ?? []).map((item, i) => {
    const one = pointer(at, i);
    const d = object(item, one, errors, ["front", "right"]);
    const [front, right] = (["front", "right"] as const).map((face) =>
      d === undefined ? undefined : integer(d[face], pointer(one, face), errors, 1, maxDots),
    );
    if (
      front !== undefined &&
      right !== undefined &&
      (front === right || front + right === acrossSum)
    ) {
      errors.push({ path: one, message: "two faces of a die side by side: not alike, not 7" });
    }
    return { front: front ?? 0, right: right ?? 0 };
  });
  if (errors.length > before || top === undefined) return undefined;
  const highest = dice.at(-1) as Tower["dice"][number];
  if (!isDie(top, highest.front, highest.right)) {
    errors.push({
      path: pointer(path, "top"),
      message: "a top the highest die can have beside its front and its right",
    });
    return undefined;
  }
  return { label, dice, top };
}

/** The goal of a tower: the dots of every lying face but its top, the lowest on the table too. */
export type LyingGoal = { readonly lying: true };

export interface Lying {
  readonly thing: string;
  readonly value: number;
  /** How many dice there are, 7 on the two lying faces of each, and the top taken off. */
  readonly witness: { readonly dice: number; readonly top: number };
}

/** The card of the dots on a tower's lying faces but its top. */
export function lyingOf(tower: Tower, cards: readonly Card[]): Lying | SceneError {
  const value = acrossSum * tower.dice.length - tower.top;
  const card = cardOf(cards, value, "the dots on the lying faces");
  return "path" in card
    ? card
    : { thing: card.id, value, witness: { dice: tower.dice.length, top: tower.top } };
}
