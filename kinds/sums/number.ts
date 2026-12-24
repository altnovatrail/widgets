// A number laid from digit cards, the fifth figure of sums: two to four places side by side, the
// ones on the right, and the row of options a pool of digit cards, each to go into one place. Its
// goals are the largest and the smallest number the cards make, perhaps an even or an odd one; no
// number starts with 0. The number is found on the core of constraints, the first place first, as
// a child lays it: at each place the best digit of the cards with which some cards still fill the
// places after it, so a condition on the ones changes the choice as late as it can.
import { type Constraint, constraintsLimit, type Problem, solve } from "../../cores/constraints.js";
import { integer, object } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import type { Spot } from "./figure.js";
import { cardsOf } from "./goals.js";

/** The fewest and the most places of a number. */
export const minPlaces = 2;
export const maxPlaces = 4;

/** A place's part, by its column from the right, the ones 1, as a column's cell is counted. */
export const placePart = (column: number): string => `place-${column}`;

/** The figure as the drawing reads it: how many places it has. */
export interface DigitNumber {
  readonly places: number;
}

/** A place of a number: its part and its column from the right. */
export interface DigitPlace extends Spot {
  readonly column: number;
}

/** The goals of a number, by their names. */
export const numberGoalNames = ["largest", "smallest"] as const;
export type Extreme = (typeof numberGoalNames)[number];

/** What a goal asks beside the largest or the smallest; true asks nothing more. */
export const parities = ["even", "odd"] as const;
export type Parity = (typeof parities)[number];

/** The goal of a number, with its key and the digits that make it. */
export interface NumberGoal {
  readonly asks: Extreme;
  readonly parity: Parity | null;
  /** The digit of each place, by its index, the first place first. */
  readonly digits: ReadonlyMap<number, number>;
  readonly answer: number;
  readonly witness: { readonly [member: string]: Json };
}

/** The places of the number a scene gives, from the first, or undefined with its errors added. */
export function readNumber(value: unknown, errors: SceneError[]): DigitPlace[] | undefined {
  const members = object(value, "/number", errors, ["places"]);
  if (members?.places === undefined) return undefined;
  const count = integer(members.places, "/number/places", errors, minPlaces, maxPlaces);
  if (count === undefined) return undefined;
  return Array.from({ length: count }, (_, i): DigitPlace => {
    const column = count - i;
    return { id: placePart(column), holds: null, column };
  });
}

/** The conditions a number keeps: no 0 first, and the parity its ones have. */
export interface Conditions {
  readonly first: boolean;
  readonly parity: Parity | null;
}

/** Whether a digit in the ones makes a number of a parity. */
export const isOf = (parity: Parity, digit: number): boolean =>
  digit % 2 === (parity === "even" ? 0 : 1);

/** A number laid: its digits from the first place, and what was tried before each and let go. */
interface LaidNumber {
  readonly digits: readonly number[];
  readonly lost: readonly (readonly number[])[];
}

/**
 * The largest or the smallest number that the cards make in so many places, each card once, with
 * the digits already laid, by their places' indexes, and the conditions; null where they make none.
 */
export function numberOf(
  places: number,
  box: readonly number[],
  to: Extreme,
  laid: ReadonlyMap<number, number>,
  keeps: Conditions,
): LaidNumber | null {
  const cards = cardsOf(box);
  const domains = Array.from({ length: places }, (_, place): readonly number[] => {
    const digit = laid.get(place);
    return digit === undefined ? cards : [digit];
  });
  const { parity } = keeps;
  const constraints: Constraint[] = [
    { kind: "pool", variables: domains.map((_, place) => place), values: box },
    ...(keeps.first ? [{ kind: "out", variable: 0, values: [0] } as const] : []),
    ...(parity === null
      ? []
      : [
          {
            kind: "in",
            variable: places - 1,
            values: cards.filter((digit) => isOf(parity, digit)),
          } as const,
        ]),
  ];
  const fills = (problem: Problem): boolean => {
    const solved = solve(problem, constraintsLimit);
    return !("undecided" in solved) && solved.outcome !== "none";
  };
  const lost: number[][] = [];
  for (let place = 0; place < places; place++) {
    const tried = [...(domains[place] as readonly number[])];
    if (to === "largest") tried.reverse();
    const best = tried.findIndex((digit) => {
      domains[place] = [digit];
      return fills({ domains, constraints });
    });
    if (best < 0) return null;
    lost.push(tried.slice(0, best));
  }
  return { digits: domains.map((domain) => domain[0] as number), lost };
}

/**
 * The goal of a number, one of the largest and the smallest, true, "even" or "odd", or undefined
 * with its error added: cards that make no such number are refused.
 */
export function readNumberGoal(
  value: unknown,
  places: readonly Spot[],
  box: readonly number[],
  errors: SceneError[],
): NumberGoal | undefined {
  const before = errors.length;
  const members = object(value, "/goal", errors, [], [...numberGoalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = numberGoalNames.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${numberGoalNames.join(" or ")}` });
    return undefined;
  }
  const path = `/goal/${asks}`;
  const asked = members[asks];
  const parity = parities.find((name) => name === asked) ?? null;
  if (asked !== true && parity === null) {
    errors.push({ path, message: `true, "${parities.join('" or "')}"` });
    return undefined;
  }
  const laid = numberOf(places.length, box, asks, new Map(), { first: true, parity });
  if (laid === null) {
    const what = parity === null ? "a number" : `an ${parity} number`;
    errors.push({
      path,
      message: `${what} of ${places.length} places that the cards of the box make, its first digit not 0`,
    });
    return undefined;
  }
  return {
    asks,
    parity,
    digits: new Map(laid.digits.map((digit, place) => [place, digit])),
    answer: laid.digits.reduce((all, digit) => all * 10 + digit, 0),
    witness: {
      steps: places.map(({ id }, place) => ({
        place: id,
        lost: [...(laid.lost[place] as readonly number[])],
        left: [laid.digits[place] as number],
      })),
    },
  };
}

/** What a digit supposed in a number lays beside it: the rest of the number, and what breaks. */
export interface NumberSupposed {
  readonly digits: ReadonlyMap<number, number>;
  /** The place whose digit breaks a condition, by its index; null where none does. */
  readonly breaks: number | null;
}

/**
 * What the digits laid in a number, one of them supposed, leave of the goal: the largest or the
 * smallest number round them, its conditions kept where the cards let them; else the number with
 * the condition they break let go, and the place that breaks it, the first before the ones. With
 * no goal nothing says which cards come next, so only a 0 first breaks.
 */
export function supposedNumber(
  places: number,
  box: readonly number[],
  goal: Pick<NumberGoal, "asks" | "parity"> | null,
  laid: ReadonlyMap<number, number>,
): NumberSupposed {
  if (goal === null) return { digits: laid, breaks: laid.get(0) === 0 ? 0 : null };
  const { asks, parity } = goal;
  const tries: { readonly keeps: Conditions; readonly breaks: number | null }[] = [
    { keeps: { first: true, parity }, breaks: null },
    { keeps: { first: false, parity }, breaks: 0 },
    { keeps: { first: true, parity: null }, breaks: places - 1 },
    { keeps: { first: false, parity: null }, breaks: 0 },
  ];
  for (const { keeps, breaks } of tries) {
    const number = numberOf(places, box, asks, laid, keeps);
    if (number !== null) {
      return { digits: new Map(number.digits.map((digit, place) => [place, digit])), breaks };
    }
  }
  return { digits: laid, breaks: null };
}
