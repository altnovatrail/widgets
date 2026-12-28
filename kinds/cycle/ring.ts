// The ring of the kind cycle, places in a round with a token that jumps on past the last to the
// first, in its two forms. A ring of rests has 3 to 12 places from 0, so that a count laid on it
// stops at what it leaves over by as many. A ring of last digits holds the last digit of a number
// taken as a factor once, twice and on, a place for each, as far as the first digit comes again: a
// round of one, two or four places, which the digit alone settles. The reading finds no answer:
// what a goal asks is the scene's.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";

/** The fewest and the most places of a ring of rests. */
export const minPlaces = 3;
export const maxPlaces = 12;

/** The digits a ring may take as its factor: 1 and 0 lay one digit whatever the count. */
export const minTimes = 2;
export const maxTimes = 9;

/** The most times a number is taken as a factor, and the most a token counts by jumps. */
export const maxTaken = 10_000;
export const maxCounted = 4_000;

/** The most places a ring of last digits has, which the panel keeps room for whatever the digit. */
export const maxDigits = 4;

/** A ring of rests: its places, 0 to one less than their number. */
export interface Rests {
  readonly places: number;
}

/** A ring of last digits: the factor's own last digit, the digits round it, and the times asked. */
export interface Digits {
  readonly times: number;
  /** The last digits in the order they come, the factor's own first. */
  readonly digits: readonly number[];
  /** How many times the number is taken; null where the scene does not say. */
  readonly taken: number | null;
}

/**
 * The part of a place: of a ring of rests by what is left over there, from 0; of a ring of last
 * digits by its order, from 1.
 */
export const placePart = (place: number): string => `place-${place}`;

/** The place a token stands on after so many places on from 0. */
export const restOf = (places: number, count: number): number =>
  divideWithRemainder(count, places).remainder;

/** The places a token lands on from 0, jump by jump. */
export function landsOn(places: number, jumps: readonly number[]): number[] {
  const lands: number[] = [];
  let at = 0;
  for (const by of jumps) {
    at = restOf(places, at + by);
    lands.push(at);
  }
  return lands;
}

/** The last digits of a digit's powers, from itself until it comes again. */
export function digitsOf(times: number): number[] {
  const digits = [times];
  let next = restOf(10, times * times);
  while (next !== times) {
    digits.push(next);
    next = restOf(10, next * times);
  }
  return digits;
}

/** The place, from 1, of a number taken so many times, from once: whole rounds end on the last. */
export const digitPlace = (length: number, count: number): number => restOf(length, count - 1) + 1;

/**
 * The ring read by the kind's schema: its places, or the digit its number is taken by, with how
 * many times, one of the two forms.
 */
export function readRing(value: unknown, errors: SceneError[]): Rests | Digits | undefined {
  const path = "/ring";
  const members = object(value, path, errors, [], ["places", "times", "taken"]);
  if (members === undefined) return undefined;
  const rests = members.places !== undefined;
  if (rests === (members.times !== undefined) || (rests && members.taken !== undefined)) {
    errors.push({
      path,
      message: "its places, or the digit its number is taken by with the times taken",
    });
    return undefined;
  }
  if (rests) {
    const places = integer(members.places, pointer(path, "places"), errors, minPlaces, maxPlaces);
    return places === undefined ? undefined : { places };
  }
  const times = integer(members.times, pointer(path, "times"), errors, minTimes, maxTimes);
  const taken =
    members.taken === undefined
      ? null
      : integer(members.taken, pointer(path, "taken"), errors, 1, maxTaken);
  if (times === undefined || taken === undefined) return undefined;
  return { times, digits: digitsOf(times), taken };
}
