// Dice standing still, read off the faces in sight with no search: a die in view shows its top, its
// front and its right, and each face out of sight has the dots that make 7 with the face across
// from it — the bottom with the top, the back with the front, the left with the right —; a die seen
// from above alone shows its top. Which way a die's 1, 2 and 3 turn round their corner tells no
// face's dots, so nothing here reads it.
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";

/** The dots two faces across from each other add up to, and the most dots on a face. */
export const acrossSum = 7;
export const maxDots = 6;

/** The faces a drawing in depth shows, and the faces out of sight, each across from one shown. */
export const inSight = ["top", "front", "right"] as const;
export type InSight = (typeof inSight)[number];
export const outOfSight = ["bottom", "back", "left"] as const;
export type OutOfSight = (typeof outOfSight)[number];

/** The face in sight across from a face out of sight. */
export const acrossOf: Readonly<Record<OutOfSight, InSight>> = {
  bottom: "top",
  back: "front",
  left: "right",
};

/** A die by an ID of its own, its caption, and the dots of each face it shows. */
export interface Die {
  readonly id: string;
  readonly label: string | null;
  /** Top, front and right for a die in view; the top alone for a die seen from above alone. */
  readonly shows: Readonly<Partial<Record<InSight, number>>>;
}

/** A flat face beside a die: a face of it out of sight, "?" or its dots, with its caption. */
export interface Face {
  readonly id: string;
  readonly of: string;
  readonly face: OutOfSight;
  readonly label: string;
  /** Whether its dots are laid; "?" stands on it where they are not. */
  readonly dots: boolean;
}

/** A die in view, its three faces in sight, not one seen from above alone. */
export const inView = (die: Die) => die.shows.front !== undefined;

/** The part of a face of a die, "die-top", and of a flat face, "face-bottom". */
export const sidePart = (die: string, face: InSight | OutOfSight) => `${die}-${face}`;
export const facePart = (id: string) => `face-${id}`;

/** The dots of a face of a die in view, in sight or out of it. */
export function dotsOf(die: Die, face: InSight | OutOfSight): number {
  const across = (outOfSight as readonly string[]).includes(face)
    ? acrossOf[face as OutOfSight]
    : null;
  return across === null ? (die.shows[face as InSight] ?? 0) : acrossSum - (die.shows[across] ?? 0);
}

/** Whether three faces in sight are a die's: no two alike, and no two that add up to 7. */
export function isDie(top: number, front: number, right: number): boolean {
  const faces = [top, front, right];
  return faces.every((a, i) => faces.every((b, j) => i === j || (a !== b && a + b !== acrossSum)));
}

/** The dots of each face in sight of every die, by the face's part, die by die. */
export const seenOf = (dice: readonly Die[]): Record<string, number> =>
  Object.fromEntries(
    dice.flatMap((die) =>
      inSight.flatMap((face) => {
        const dots = die.shows[face];
        return dots === undefined ? [] : [[sidePart(die.id, face), dots]];
      }),
    ),
  );

/** The dots of each face out of sight of every die in view, by the face's part, die by die. */
export const unseenOf = (dice: readonly Die[]): Record<string, number> =>
  Object.fromEntries(
    dice.flatMap((die) => outOfSight.map((face) => [sidePart(die.id, face), dotsOf(die, face)])),
  );

/**
 * The faces in sight that break a supposition of dots on a face out of sight, by their parts: the
 * face across from it where the two do not make 7, and a face that shows the same dots.
 */
export function breaksOf(die: Die, face: OutOfSight, dots: number): string[] {
  const across = acrossOf[face];
  return inSight.flatMap((shown) => {
    const n = die.shows[shown];
    const broken = n === dots || (shown === across && n !== undefined && n + dots !== acrossSum);
    return broken ? [sidePart(die.id, shown)] : [];
  });
}

/** A goal of dice: the dots across from a face in sight, of the faces in sight, or of those out of it. */
export type DiceGoal =
  | { readonly opposite: string }
  | { readonly seen: true }
  | { readonly hidden: true };

/** What a goal of dice answers: the card of the number, the number, and the faces that make it. */
export interface Dotted {
  readonly thing: string;
  readonly value: number;
  readonly witness: { readonly faces: Readonly<Record<string, number>> };
}

/**
 * The number a goal of dice asks, read off the faces in sight, and the faces it adds up, by their
 * parts: for the dots across, the face in sight across from the flat face. The error names what
 * cannot be: a die seen from above alone where its hidden faces are asked, a number past the
 * greatest card, or no card of it.
 */
export function dottedOf(
  goal: DiceGoal,
  dice: readonly Die[],
  faces: readonly Face[],
  cards: readonly Card[],
  maxCard: number,
): Dotted | SceneError {
  let witness: Record<string, number>;
  if ("opposite" in goal) {
    const face = faces.find((f) => f.id === goal.opposite) as Face;
    const die = dice.find((d) => d.id === face.of) as Die;
    const across = acrossOf[face.face];
    witness = { [sidePart(die.id, across)]: dotsOf(die, across) };
  } else if ("seen" in goal) {
    witness = seenOf(dice);
  } else {
    const above = dice.findIndex((die) => !inView(die));
    if (above >= 0) {
      return { path: `/dice/${above}`, message: "a die in view: its hidden faces are asked" };
    }
    witness = unseenOf(dice);
  }
  const sum = Object.values(witness).reduce((total, n) => total + n, 0);
  const value = "opposite" in goal ? acrossSum - sum : sum;
  if (value > maxCard) {
    return { path: "/goal", message: `a number of ${maxCard} at most, as a card's` };
  }
  const card = cardOf(cards, value, "the dots");
  return "path" in card ? card : { thing: card.id, value, witness: { faces: witness } };
}
