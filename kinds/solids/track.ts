// A die that rolls over its edges along a track, from square to square: the track is the ways it
// goes from the square it stands on at the start, to the right, to the left, to the front and to
// the back, and never comes to a square twice. A roll to a side turns four faces like a wheel and
// leaves two, so the die on every square is worked out one roll after another, its faces out of
// sight 7 less those across from them. A goal asks the dots of a face of the die on a square, or
// the prints added up, the lowest face on every square of the track, the first and the last too.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import {
  acrossSum,
  type Die,
  dotsOf,
  type InSight,
  inSight,
  maxDots,
  type OutOfSight,
  outOfSight,
} from "./dice.js";

/** The ways a die rolls, as the reader sees them: the front toward the reader. */
export const ways = ["right", "left", "front", "back"] as const;
export type Way = (typeof ways)[number];

/** The most rolls of a track, one square less than its squares. */
export const maxRolls = 6;

/** The faces of a die, those in sight first. */
export const dieFaces = [...inSight, ...outOfSight] as const;
export type DieFace = InSight | OutOfSight;

/** A die as it stands: the dots of its three faces in sight. */
export type Standing = Readonly<Record<InSight, number>>;

/** A square of the table: its place from the left and its row from the back. */
export interface Square {
  readonly x: number;
  readonly y: number;
}

export interface Track {
  readonly ways: readonly Way[];
  /** Its squares, the first where the die starts, the least place and the least row 0. */
  readonly squares: readonly Square[];
  /** The die on each square, one roll after another. */
  readonly stands: readonly Standing[];
  /** Whether each square the die has left shows the dots of the face that lay on it. */
  readonly prints: boolean;
  /** Whether the die is drawn anew after every roll, in a line under the track. */
  readonly log: boolean;
}

/** The parts of a track: the whole, a square by its number from 1, and its buttons. */
export const trackPart = "track";
export const trackSquare = (square: number) => `track-${square}`;
export const rollPart = "roll";
export const rollBackPart = "roll-back";

/** What a rolling die's ID may not be, beside any die's: the parts of its track. */
export const trackIdRefused = /^(track|roll)(-|$)/;

const steps: Readonly<Record<Way, Square>> = {
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
  front: { x: 0, y: 1 },
  back: { x: 0, y: -1 },
};

/**
 * The die after a roll: the wheel of four faces turned a quarter the way it goes, two faces left.
 */
export function rolledTo({ top, front, right }: Standing, way: Way): Standing {
  switch (way) {
    case "right":
      return { top: acrossSum - right, front, right: top };
    case "left":
      return { top: right, front, right: acrossSum - top };
    case "front":
      return { top: acrossSum - front, front: top, right };
    case "back":
      return { top: front, front: acrossSum - top, right };
  }
}

/** The die as it stands on a square, by its number from 1. */
export const standingOn = (track: Track, square: number): Standing =>
  track.stands[square - 1] as Standing;

/** The scene's die as it stands on a square, with its ID and its caption. */
export const dieOn = (die: Die, track: Track, square: number): Die => ({
  ...die,
  shows: standingOn(track, square),
});

/** The dots of a face of a die as it stands. */
const faceDots = (stands: Standing, face: DieFace) =>
  dotsOf({ id: "", label: null, shows: stands }, face);

/** The dots a square shows once the die has left it: its lowest face there. */
export const printOn = (track: Track, square: number): number =>
  faceDots(standingOn(track, square), "bottom");

/** The squares a die in depth hides, wholly or a corner of them, from the square it stands on. */
const behind: readonly Square[] = [
  { x: 0, y: -1 },
  { x: -1, y: -1 },
  { x: -1, y: -2 },
  { x: 0, y: -2 },
];

/** Whether the die on the last square hides a print it left, which could not be read there. */
function hidesPrint(squares: readonly Square[]): boolean {
  const last = squares.at(-1) as Square;
  return behind.some(({ x, y }) => squares.some((q) => q.x === last.x + x && q.y === last.y + y));
}

/** A track read beside its one die, or undefined with every error it names. */
export function readTrack(
  value: unknown,
  errors: SceneError[],
  die: Die | undefined,
): Track | undefined {
  const path = "/track";
  const before = errors.length;
  const o = object(value, path, errors, ["ways"], ["prints", "log"]);
  if (o === undefined) return undefined;
  for (const member of ["prints", "log"].filter((m) => o[m] !== undefined && o[m] !== true)) {
    errors.push({ path: pointer(path, member), message: "true" });
  }
  const at = pointer(path, "ways");
  const read = (array(o.ways, at, errors, 1, maxRolls) ?? []).map(
    (item, i) =>
      string(item, pointer(at, i), errors, ways, "right, left, front or back") as Way | undefined,
  );
  if (errors.length > before) return undefined;
  const squares: Square[] = [{ x: 0, y: 0 }];
  for (const [i, way] of (read as Way[]).entries()) {
    const from = squares[i] as Square;
    const to = { x: from.x + steps[way].x, y: from.y + steps[way].y };
    if (squares.some((q) => q.x === to.x && q.y === to.y)) {
      errors.push({ path: pointer(at, i), message: "a square the track comes to once" });
      return undefined;
    }
    squares.push(to);
  }
  // One place to the left and two rows back, a square lies wholly behind the die that starts.
  if (squares.some((q) => q.x === -1 && q.y === -2)) {
    errors.push({ path: at, message: "no square the die hides whole at the start" });
    return undefined;
  }
  if (o.prints === true && hidesPrint(squares)) {
    errors.push({ path: at, message: "a last square from which the die hides no print" });
    return undefined;
  }
  if (die === undefined) return undefined;
  const left = Math.min(...squares.map((q) => q.x));
  const back = Math.min(...squares.map((q) => q.y));
  const stands: Standing[] = [die.shows as Standing];
  for (const way of read as Way[]) stands.push(rolledTo(stands.at(-1) as Standing, way));
  return {
    ways: read as Way[],
    squares: squares.map(({ x, y }) => ({ x: x - left, y: y - back })),
    stands,
    prints: o.prints === true,
    log: o.log === true,
  };
}

/**
 * Another way the die could stand, supposed on the next square, by the dots of two of its faces.
 */
export type DieSupposed = { readonly top: number; readonly front: number };

/** Whether a move's value supposes the die on the next square: {top, front}, and nothing more. */
export const isDieSuppose = (value: unknown): value is DieSupposed =>
  isObject(value) &&
  Object.keys(value).length === 2 &&
  Number.isSafeInteger(value.top) &&
  Number.isSafeInteger(value.front);

/** Whether two faces that meet can show these dots. */
const meet = (a: number, b: number) =>
  [a, b].every((n) => n >= 1 && n <= maxDots) && a !== b && a + b !== acrossSum;

/**
 * The die with a top and a front, its right told by the way the dots of this die turn round a
 * corner, the same however it rolls; null where no die shows the two side by side.
 */
export function turnedTo(track: Track, { top, front }: DieSupposed): Standing | null {
  if (!meet(top, front)) return null;
  // Every way a die may stand, by rolls from the first: 24, each reached in four rolls or fewer.
  const found: Standing[] = [standingOn(track, 1)];
  for (const stands of found) {
    if (stands.top === top && stands.front === front) return stands;
    for (const way of ways) {
      const next = rolledTo(stands, way);
      if (!found.some((d) => d.top === next.top && d.front === next.front)) found.push(next);
    }
  }
  return null;
}

/**
 * The die supposed on the square after the one it stands on, and its faces in sight a roll gives
 * otherwise.
 */
export interface SupposedDie {
  readonly square: number;
  readonly stands: Standing;
  readonly breaks: readonly InSight[];
}

/** The die supposed on the next square, or null where none is or no square is next. */
export function supposedDie(
  track: Track,
  square: number,
  supposed: DieSupposed,
): SupposedDie | null {
  const stands = turnedTo(track, supposed);
  if (stands === null || square >= track.squares.length) return null;
  const rolled = standingOn(track, square + 1);
  return {
    square: square + 1,
    stands,
    breaks: inSight.filter((face) => stands[face] !== rolled[face]),
  };
}

/**
 * What a goal of a track asks: a face of the die on a square, the prints added, or the square
 * itself.
 */
export type TrackGoal =
  | { readonly lands: { readonly face: DieFace; readonly square: number } }
  | { readonly prints: true };
export type SquareGoal = { readonly square: number };

/** The goal of a face on a square, as the scene writes it. */
export function readLands(value: unknown, errors: SceneError[]): TrackGoal | undefined {
  const path = "/goal/lands";
  const o = object(value, path, errors, ["face", "square"]);
  if (o === undefined) return undefined;
  const face = string(o.face, pointer(path, "face"), errors, dieFaces, "a face of the die");
  const square = readSquare(o.square, pointer(path, "square"), errors);
  return face === undefined || square === undefined
    ? undefined
    : { lands: { face: face as DieFace, square } };
}

/** A square a goal names, after the first: on the first the die is given. */
export const readSquare = (value: unknown, path: string, errors: SceneError[]) =>
  integer(value, path, errors, 2, maxRolls + 1);

/** What a goal of a square lacks in the track, or null. */
export const squareError = (square: number, path: string, track: Track): SceneError | null =>
  square <= track.squares.length ? null : { path, message: "a square of the track" };

/** What shows the number a goal of a track asks: the die on every square, or the prints. */
export interface Tracked {
  readonly thing: string;
  readonly value: number;
  readonly witness:
    | { readonly stands: readonly Standing[] }
    | { readonly stands: readonly Standing[]; readonly prints: readonly number[] };
}

/**
 * The card of the number a goal of a track asks, with the die on every square up to the last it
 * reads.
 */
export function trackedOf(
  goal: TrackGoal,
  track: Track,
  cards: readonly Card[],
  most: number,
): Tracked | SceneError {
  if ("lands" in goal) {
    const { face, square } = goal.lands;
    const lacks = squareError(square, "/goal/lands/square", track);
    if (lacks !== null) return lacks;
    const value = faceDots(standingOn(track, square), face);
    const card = cardOf(cards, value, "the dots");
    return "path" in card
      ? card
      : { thing: card.id, value, witness: { stands: track.stands.slice(0, square) } };
  }
  const prints = track.stands.map((_, i) => printOn(track, i + 1));
  const value = prints.reduce((sum, n) => sum + n, 0);
  if (value > most) return { path: "/goal", message: `a number of ${most} at most` };
  const card = cardOf(cards, value, "the prints added");
  return "path" in card
    ? card
    : { thing: card.id, value, witness: { stands: track.stands, prints } };
}
