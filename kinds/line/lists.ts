// Two or three lists of numbers one under the other, as a child looks for a number that fits two
// clues at once: by fives with 3 left over, 3, 8, 13, and by sixes with 1 left over, 1, 7, 13. Each
// list has its words, its first number and its step, and the line's places are the lists' in turn,
// so many each: of ten places the first five are the first list's. A list lays its numbers one after
// another, from those the scene gives; the state keeps how many each has laid. A list may be told by
// a number in place of its first and its step: it then lays that number's divisors, the largest
// first, so that the first card in every list is the greatest divisor they share. This module reads
// the lists, their numbers, the first number they share, and what a number held against them gives.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Line, State } from "./line.js";
import type { Schema } from "./operation.js";
import { maxLineCard } from "./things.js";

/** How many lists stand one under the other. */
export const leastLists = 2;
export const mostLists = 3;
/** The fewest and the most cards a list has room for, and the most where they pass three digits. */
export const leastRoom = 4;
export const mostRoom = 8;
export const wideRoom = 5;
/** The longest words of a list, in characters: one line of a phone's sheet. */
export const maxLabel = 40;

/**
 * A list: its words, how many of its numbers the scene gives, and those numbers — its first and the
 * step to the next, or every one of them, a number's divisors from the largest.
 */
export type List = { readonly label: string; readonly given: number } & (
  | { readonly first: number; readonly step: number }
  | { readonly divisors: readonly number[] }
);

/** The divisors of a whole number from 1, the largest, itself, first. */
export function divisorsOf(number: number): readonly number[] {
  const small: number[] = [];
  const large: number[] = [];
  for (let d = 1; d * d <= number; d++) {
    const { quotient, remainder } = divideWithRemainder(number, d);
    if (remainder !== 0) continue;
    large.push(quotient);
    if (quotient !== d) small.unshift(d);
  }
  return [...large, ...small];
}

/** The part of a list, by its place among them, from 1: its words with its cards. */
export const listPart = (list: number): string => `list-${list}`;

/** The members of the line beside the lists: the things are the row of options' alone. */
const withLists = ["places", "first", "things", "box", "untold", "lists"];

/** The lists of a line, or undefined with their errors added: `o` is the line's object. */
export function readLists(
  o: { readonly [member: string]: unknown },
  places: number,
  path: string,
  errors: SceneError[],
): readonly List[] | undefined {
  const before = errors.length;
  for (const member of Object.keys(o)) {
    if (withLists.includes(member)) continue;
    errors.push({ path: pointer(path, member), message: "no such member beside lists of numbers" });
  }
  const at = pointer(path, "lists");
  const items = array(o.lists, at, errors, leastLists, mostLists);
  if (items === undefined) return undefined;
  const { quotient: room, remainder } = divideWithRemainder(places, Math.max(1, items.length));
  if (remainder !== 0 || room < leastRoom || room > mostRoom) {
    errors.push({
      path: pointer(path, "places"),
      message: `room for ${leastRoom} to ${mostRoom} cards in each list, as many in every one`,
    });
    return undefined;
  }
  const lists: List[] = [];
  const told = items.map((item) => isObject(item) && item.divisors !== undefined);
  if (told.includes(true) && told.includes(false)) {
    errors.push({ path: at, message: "lists all of divisors, or none" });
    return undefined;
  }
  items.forEach((item, i) => {
    const here = pointer(at, i);
    const named = told[i] ? ["label", "divisors"] : ["label", "first", "step"];
    const one = object(item, here, errors, named, ["given"]);
    if (one === undefined) return;
    const { label } = one;
    const words = typeof label === "string" && /\S/.test(label) && [...label].length <= maxLabel;
    if (!words) {
      errors.push({
        path: pointer(here, "label"),
        message: `words of 1 to ${maxLabel} characters, not only spaces`,
      });
    }
    const divided = told[i]
      ? integer(one.divisors, pointer(here, "divisors"), errors, 1, maxLineCard)
      : null;
    const first = told[i]
      ? null
      : integer(one.first, pointer(here, "first"), errors, 0, maxLineCard);
    const step = told[i] ? null : integer(one.step, pointer(here, "step"), errors, 1, maxLineCard);
    const divisors = divided == null ? null : divisorsOf(divided);
    const most = Math.min(room, divisors?.length ?? room);
    const given =
      one.given === undefined ? 1 : integer(one.given, pointer(here, "given"), errors, 1, most);
    if (!words || given === undefined || divided === undefined) return;
    if (first === undefined || step === undefined) return;
    // The greatest number a list lays: its last, or the number whose divisors it holds.
    const last = divided ?? (first ?? 0) + (step ?? 0) * (room - 1);
    if (last > maxLineCard) {
      errors.push({ path: here, message: `a last number of at most ${maxLineCard}, not ${last}` });
    } else if (last > 999 && room > wideRoom) {
      errors.push({
        path: here,
        message: `room for at most ${wideRoom} cards in each list where one shows four digits, as ${last}`,
      });
    }
    lists.push(
      divisors === null
        ? { label, given, first: first ?? 0, step: step ?? 1 }
        : { label, given, divisors },
    );
  });
  return errors.length > before ? undefined : lists;
}

/** The member of the line's schema this module reads. */
export function listsSchema(): Schema {
  const number = (description: string, minimum: number, maximum: number): Schema => ({
    description,
    type: "integer",
    minimum,
    maximum,
  });
  return {
    description: `Two or three lists of numbers one under the other, each going up by its own step, as the numbers that leave 3 over by fives and those that leave 1 over by sixes, or each the divisors of a number, the largest first, as 72, 36, 24, 18. The line's places are the lists' in turn, as many in each, ${leastRoom} to ${mostRoom}, and at most ${wideRoom} where a list's last number passes 999: with ten places from 1 on, places 1 to 5 are the first list's cards and 6 to 10 the second's. Each list is a part "list-<n>", from 1. Beside the lists the line has only its places, its first number, and the things of its row of options; the operations next, choose and suppose alone are played on it, and the goal common alone is asked.`,
    type: "array",
    items: {
      description: "A list of numbers.",
      type: "object",
      properties: {
        label: {
          description: `The words over the list, in the lesson's language, as "In rows of 5: 3 left over", 1 to ${maxLabel} characters, not only spaces.`,
          type: "string",
          minLength: 1,
          maxLength: maxLabel,
          pattern: "\\S",
        },
        first: number("The list's first number.", 0, maxLineCard),
        step: number("How much more each next number is.", 1, maxLineCard),
        divisors: number(
          "In place of the first number and the step, of every list or of none: the number whose divisors the list lays, the largest, the number itself, first. A list with fewer of them than its room ends at 1.",
          1,
          maxLineCard,
        ),
        given: number(
          "How many of its numbers the scene lays from the start, 1 where left out.",
          1,
          mostRoom,
        ),
      },
      required: ["label"],
      oneOf: [
        {
          description: "A list that keeps a step.",
          properties: {
            first: { description: "Its first number." },
            step: { description: "Its step." },
            divisors: { description: "No divisors.", not: {} },
          },
          required: ["first", "step"],
        },
        {
          description: "A list of divisors.",
          properties: {
            divisors: { description: "Whose they are." },
            first: { description: "No first number.", not: {} },
            step: { description: "No step.", not: {} },
          },
          required: ["divisors"],
        },
      ],
      unevaluatedProperties: false,
    },
    minItems: leastLists,
    maxItems: mostLists,
  };
}

/** The scenes the reading refuses that the schema can say too: a member beside the lists. */
export const listsRules = (): Schema[] => [
  {
    description: "Lists of numbers beside no other member of a line but its row of options.",
    not: {
      properties: { lists: { description: "Lists of numbers." } },
      required: ["lists"],
      not: { propertyNames: { description: "A member beside lists.", enum: [...withLists] } },
    },
  },
];

/** How many cards each list of a line has room for. */
export const roomOf = (line: Line, lists: readonly List[]): number =>
  divideWithRemainder(line.places, lists.length).quotient;

/** How many numbers a list has: every divisor, or no end of them where it keeps a step. */
export const lengthOf = (list: List): number =>
  "divisors" in list ? list.divisors.length : Number.POSITIVE_INFINITY;

/** The number a list lays at a place along it, from 0, before its end. */
export const numberIn = (list: List, index: number): number =>
  "divisors" in list ? (list.divisors[index] ?? 1) : list.first + list.step * index;

/** How many of a list's numbers stand before a number: those less, or of divisors those greater. */
export const beforeIn = (list: List, number: number): number =>
  "divisors" in list
    ? list.divisors.filter((one) => one > number).length
    : Math.max(0, divideWithRemainder(number - list.first + list.step - 1, list.step).quotient);

/** How many numbers a list may lay: as many as its room, or as it has where they are fewer. */
export const mostLaid = (line: Line, lists: readonly List[], list: List): number =>
  Math.min(roomOf(line, lists), lengthOf(list));

/** The place of a list's card, by the list's and the card's indices from 0. */
export const placeIn = (line: Line, lists: readonly List[], list: number, index: number): number =>
  line.first + list * roomOf(line, lists) + index;

/**
 * How many numbers each list has laid in a state, in order: those the scene gives where the state
 * holds no count a list can have, as one reported from outside the kind may not.
 */
export function lengthsOf(line: Line, lists: readonly List[], state: State): readonly number[] {
  const kept = Array.isArray(state.lengths) ? state.lengths : [];
  return lists.map((list, i) => {
    const { given } = list;
    const length = kept[i];
    const most = mostLaid(line, lists, list);
    return Number.isInteger(length) && (length as number) >= given && (length as number) <= most
      ? (length as number)
      : given;
  });
}

/** Where a number stands in a list, from 0, or null where the list steps over it or starts past it. */
export function indexIn(list: List, number: number): number | null {
  if ("divisors" in list) {
    const index = list.divisors.indexOf(number);
    return index < 0 ? null : index;
  }
  if (number < list.first) return null;
  const { quotient, remainder } = divideWithRemainder(number - list.first, list.step);
  return remainder === 0 ? quotient : null;
}

/**
 * The first number in every list, from one on and to another, both included, or null where none is:
 * the least, or of divisors, which go down, the greatest.
 */
export function firstCommon(lists: readonly List[], from: number, to: number): number | null {
  const [one, ...others] = lists;
  if (one === undefined) return null;
  for (let i = 0; i < lengthOf(one); i++) {
    const number = numberIn(one, i);
    if (number > to) {
      if ("divisors" in one) continue;
      return null;
    }
    if (number >= from && others.every((list) => indexIn(list, number) !== null)) return number;
  }
  return null;
}

/** The number a move or a state holds against the lists, or why it names none. */
export function numberNamed(value: unknown): number | "no-number" {
  if (typeof value !== "object" || value === null) return "no-number";
  const { number, ...more } = value as { readonly [member: string]: unknown };
  const taken =
    Object.keys(more).length === 0 &&
    Number.isInteger(number) &&
    (number as number) >= 0 &&
    (number as number) <= maxLineCard;
  return taken ? (number as number) : "no-number";
}

/** The number held against the lists in a state, or null where none is. */
export function supposedNumberOf(line: Line, state: State): number | null {
  const number = line.lists === null ? "no-number" : numberNamed(state.supposed);
  return typeof number === "string" ? null : number;
}
