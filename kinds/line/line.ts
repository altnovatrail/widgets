// The line of the kind line: places in a row, numbered from the scene's first number on, each a
// spacing from the next, and the posts that stand on places; open, or closed into a ring, whose
// last place is next to its first, as bushes round a flowerbed or a fence round a garden. A place
// is named by its number, as a statement names a floor, a page or a post, so a scene, a move and a
// task's predicate use the numbers the statement uses; the length between two places is their
// count of gaps times the spacing, in the statement's own unit — metres, steps, minutes. The things
// the places hold and the row of options are the line's too, read by things.ts, and so are the clues that
// place names on them, read by clues.ts, the story that changes their queue, read by story.ts, and
// the gears that stand on them, read by gears.ts; and how the line looks, which no rule reads, by
// look.ts, a long row laid in lines, by lines.ts, what a ring alone has, by ring.ts, what each cut
// or gap takes, by each.ts, what several gaps come to at once, by braces.ts, that its row goes on
// past the last place, by onward.ts, that its cards are joined in pairs, with signs or none, by
// pairs.ts, that the steps between them are written, by steps.ts, the lists of
// numbers its places are, by lists.ts, the rows alike it is one of, by rows.ts, and that a learner
// hops over its gaps, by hops.ts.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type Braces, readBraces } from "./braces.js";
import { type Clue, type Frame, readClues } from "./clues.js";
import { type Each, readEach } from "./each.js";
import { mostSquares, sideOf } from "./figure.js";
import { type Gears, readGears } from "./gears.js";
import { hopsTaken } from "./hops.js";
import { type Lines, readLines } from "./lines.js";
import { type List, readLists } from "./lists.js";
import { type LineLook, lookMembers, maxBodyPlaces, readLineLook } from "./look.js";
import { onwardTaken } from "./onward.js";
import { pairsTaken, readSigns } from "./pairs.js";
import { noRing, type Ring, readRing, ringMembers } from "./ring.js";
import { maxRows } from "./rows.js";
import { readSteps, type Steps } from "./steps.js";
import { type Change, readStory } from "./story.js";
import { readThings, type Thing, type Things } from "./things.js";

/** The most places a line holds: the numbers from 0 to 100 among them. */
export const maxPlaces = 101;

/** The greatest number of a place, the last place's too. */
export const maxNumber = 10_000;

/** The greatest spacing between two neighbouring places. */
export const maxSpacing = 10_000;

export interface Line extends Things, LineLook, Ring {
  /** The count of places. */
  readonly places: number;
  /** The number of the first place; each next place has the next number. */
  readonly first: number;
  /** The length from a place to the next, in the statement's unit. */
  readonly spacing: number;
  /** Whether the line is drawn upright, its first place at the bottom: floors, stairs, a well. */
  readonly vertical: boolean;
  /** Whether the line is closed into a ring, its last place next to its first. */
  readonly closed: boolean;
  /**
   * The ring's sides, each by its count of gaps, where it is drawn as a figure with corners — a
   * square flowerbed, a garden's fence —, the first place a corner and each next corner a side on;
   * null for a round ring and for an open line. It changes no rule.
   */
  readonly sides: readonly number[] | null;
  /** The places a post stands on at the scene's start, by their numbers, in ascending order. */
  readonly posts: readonly number[];
  /** The clues that place the names of a queue on the line, in the scene's order; none where left out. */
  readonly clues: readonly Clue[];
  /** The changes of the queue the statement tells, in its order; none where left out. */
  readonly story: readonly Change[];
  /** The gears on the places, a gear on each, where the line has them; null where left out. */
  readonly gears: Gears | null;
  /** How a long row of things is laid in lines; null where it is laid in one. */
  readonly lines: Lines | null;
  /** What each cut or each gap takes, which the counter total counts; null where left out. */
  readonly each: Each | null;
  /** What runs of several gaps come to at once, each under a brace; null where left out. */
  readonly braces: Braces | null;
  /** Whether each square of a figure on a place is a part of its own. */
  readonly squares: boolean;
  /** Whether the statement's row goes on past the last place, where no goal tells it. */
  readonly goesOn: boolean;
  /** Whether the row's cards are joined in pairs, so that the room of the arcs over it is kept. */
  readonly pairs: boolean;
  /** Whether those cards stand with signs, + and − in turn, the first with none. */
  readonly signs: boolean;
  /** The steps written between the row's cards, by how many the scene gives; null where left out. */
  readonly steps: Steps | null;
  /** The lists of numbers the places are, as many of them each; null where the line has none. */
  readonly lists: readonly List[] | null;
  /** How many rows alike the statement has, of which this is one; 1 where left out. */
  readonly rows: number;
  /** Whether a learner hops over its gaps, each framed from place to place with the hop's room. */
  readonly hops: boolean;
}

/** A state of the kind: the posts under "posts", and a member for each operation that keeps one. */
export type State = { readonly [member: string]: Json };

/** The number of the line's last place. */
export function lastPlace(line: Line): number {
  return line.first + line.places - 1;
}

/**
 * The number of the place a count of places on from a place, back where the count is negative: on
 * a ring counted round it, by the core of exact arithmetic; on an open line the plain sum, which
 * may fall off the line.
 */
export function placeOn(line: Line, place: number, by: number): number {
  if (!line.closed) {
    return place + by;
  }
  return line.first + divideWithRemainder(place - line.first + by, line.places).remainder;
}

/** Whether a value is the number of a place of the line. */
export function isPlace(line: Line, value: unknown): value is number {
  return (
    Number.isInteger(value) &&
    (value as number) >= line.first &&
    (value as number) <= lastPlace(line)
  );
}

/** A place of the line, by its number, or undefined with its error added. */
export function readPlace(
  line: Line,
  value: unknown,
  path: string,
  errors: SceneError[],
): number | undefined {
  if (!isPlace(line, value)) {
    errors.push({
      path,
      message: `a place of the line, a whole number from ${line.first} to ${lastPlace(line)}`,
    });
    return undefined;
  }
  return value;
}

/** A boolean, or undefined with its error added. */
export function readBoolean(
  value: unknown,
  path: string,
  errors: SceneError[],
): boolean | undefined {
  if (typeof value !== "boolean") {
    errors.push({ path, message: "true or false" });
    return undefined;
  }
  return value;
}

/**
 * Places of the line by their numbers, none twice, in ascending order, or undefined with their
 * errors added.
 */
export function readPlaces(
  line: Line,
  value: unknown,
  path: string,
  errors: SceneError[],
): number[] | undefined {
  const before = errors.length;
  const places: number[] = [];
  array(value, path, errors)?.forEach((item, i) => {
    const at = pointer(path, i);
    const place = readPlace(line, item, at, errors);
    if (place !== undefined && places.includes(place)) {
      errors.push({ path: at, message: "a place named twice" });
    } else if (place !== undefined) {
      places.push(place);
    }
  });
  return errors.length > before || !Array.isArray(value) ? undefined : places.sort((a, b) => a - b);
}

/** The sides of a ring by their counts of gaps, or undefined with their errors added. */
function readSides(
  value: unknown,
  places: number,
  path: string,
  errors: SceneError[],
): number[] | undefined {
  const before = errors.length;
  const sides: number[] = [];
  array(value, path, errors, 3, maxPlaces)?.forEach((item, i) => {
    const side = integer(item, pointer(path, i), errors, 1, maxPlaces - 1);
    if (side !== undefined) sides.push(side);
  });
  if (errors.length > before) {
    return undefined;
  }
  if (sides.reduce((sum, side) => sum + side, 0) !== places) {
    errors.push({ path, message: `the sides' gaps together are the ring's places, ${places}` });
    return undefined;
  }
  return sides;
}

/** The line of a scene, or undefined with its errors added. */
export function readLine(value: unknown, path: string, errors: SceneError[]): Line | undefined {
  const before = errors.length;
  const o = object(
    value,
    path,
    errors,
    ["places"],
    [
      ...["first", "spacing", "vertical", "closed", "sides", "posts", "things", "holds", "box"],
      ...[
        "room",
        "notebook",
        "clues",
        "story",
        "gears",
        "lines",
        "each",
        "braces",
        "squares",
        "goes_on",
        "pairs",
        "signs",
        "steps",
        "lists",
        "rows",
        "hops",
        ...lookMembers,
        ...ringMembers,
      ],
    ],
  );
  if (o === undefined) {
    return undefined;
  }
  const places = integer(o.places, pointer(path, "places"), errors, 2, maxPlaces);
  const first =
    o.first === undefined ? 0 : integer(o.first, pointer(path, "first"), errors, 0, maxNumber);
  const spacing =
    o.spacing === undefined
      ? 1
      : integer(o.spacing, pointer(path, "spacing"), errors, 1, maxSpacing);
  const vertical =
    o.vertical === undefined ? false : readBoolean(o.vertical, pointer(path, "vertical"), errors);
  const closed =
    o.closed === undefined ? false : readBoolean(o.closed, pointer(path, "closed"), errors);
  if (closed === true && vertical === true) {
    errors.push({ path: pointer(path, "vertical"), message: "a ring is never drawn upright" });
  }
  let sides: number[] | null | undefined = null;
  if (o.sides !== undefined && closed === false) {
    errors.push({ path: pointer(path, "sides"), message: "sides only of a ring, a closed line" });
  } else if (o.sides !== undefined && closed === true && places !== undefined) {
    sides = readSides(o.sides, places, pointer(path, "sides"), errors);
  }
  if (
    places === undefined ||
    first === undefined ||
    spacing === undefined ||
    vertical === undefined ||
    closed === undefined ||
    sides === undefined
  ) {
    return undefined;
  }
  if (first + places - 1 > maxNumber) {
    errors.push({ path, message: `the last place's number is at most ${maxNumber}` });
    return undefined;
  }
  const things = readThings(o, { places, closed, most: maxPlaces }, path, errors);
  const look = readLineLook(o, path, errors);
  const each = o.each === undefined ? null : readEach(o.each, pointer(path, "each"), errors);
  if (things === undefined || look === undefined || each === undefined) {
    return undefined;
  }
  const bare: Frame = { places, first, closed, sides, ...things };
  const story =
    o.story === undefined ? [] : readStory(o.story, bare, pointer(path, "story"), errors);
  const frame: Frame = { ...bare, story: story ?? [] };
  // A story refused leaves the names that join unknown: the clues, which count the names hidden,
  // are not read, so that their errors are their own.
  const clues =
    o.clues === undefined || story === undefined
      ? []
      : readClues(o.clues, frame, pointer(path, "clues"), errors);
  const line: Line = {
    places,
    first,
    spacing,
    vertical,
    closed,
    sides,
    posts: [],
    clues: [],
    story: [],
    gears: null,
    lines: null,
    each,
    braces: null,
    squares: false,
    goesOn: false,
    pairs: false,
    signs: false,
    steps: null,
    lists: null,
    rows: 1,
    hops: false,
    ...things,
    ...look,
    ...noRing,
  };
  const ring = readRing(o, line, path, errors);
  const posts =
    o.posts === undefined ? [] : readPlaces(line, o.posts, pointer(path, "posts"), errors);
  const gears =
    o.gears === undefined ? null : readGears(o.gears, line, pointer(path, "gears"), errors);
  const lines =
    o.lines === undefined ? null : readLines(o.lines, line, pointer(path, "lines"), errors);
  const braces = o.braces === undefined ? null : readBraces(o, line, path, errors);
  const squares =
    o.squares === undefined ? false : readBoolean(o.squares, pointer(path, "squares"), errors);
  if (squares === true) {
    squaresTaken({ ...line, posts: posts ?? [] }, o, pointer(path, "squares"), errors);
  }
  const goesOn =
    o.goes_on === undefined ? false : readBoolean(o.goes_on, pointer(path, "goes_on"), errors);
  if (goesOn === true) onwardTaken(o, pointer(path, "goes_on"), errors);
  const pairs =
    o.pairs === undefined ? false : readBoolean(o.pairs, pointer(path, "pairs"), errors);
  const signs = readSigns(o, pointer(path, "signs"), errors);
  if (pairs === true) pairsTaken(o, line, signs === true, pointer(path, "pairs"), errors);
  const steps = o.steps === undefined ? null : readSteps(o, line, pointer(path, "steps"), errors);
  const lists = o.lists === undefined ? null : readLists(o, places, path, errors);
  const rows =
    o.rows === undefined ? 1 : integer(o.rows, pointer(path, "rows"), errors, 2, maxRows);
  const hops = o.hops === undefined ? false : readBoolean(o.hops, pointer(path, "hops"), errors);
  if (hops === true) hopsTaken(o, pointer(path, "hops"), errors);
  if (look.numbers === "back" && (closed || gears != null)) {
    errors.push({
      path: pointer(path, "numbers"),
      message: "numbers from the back of an open line with no gears",
    });
  }
  if (look.endWords) {
    endsBare({ ...line, posts: posts ?? [] }, o, pointer(path, "end_words"), errors);
  }
  if (look.body !== null) {
    bareBody({ ...line, posts: posts ?? [] }, o, pointer(path, "body"), errors);
  }
  if (lines != null) {
    alone({ ...line, posts: posts ?? [], gears: gears ?? null }, o, pointer(path, "lines"), errors);
  }
  return posts === undefined ||
    clues === undefined ||
    story === undefined ||
    gears === undefined ||
    lines === undefined ||
    ring === undefined ||
    braces === undefined ||
    squares === undefined ||
    goesOn === undefined ||
    pairs === undefined ||
    signs === undefined ||
    steps === undefined ||
    lists === undefined ||
    rows === undefined ||
    hops === undefined ||
    errors.length > before
    ? undefined
    : {
        ...line,
        posts,
        clues,
        story,
        gears,
        lines,
        braces,
        squares,
        goesOn,
        pairs,
        signs,
        steps,
        lists,
        rows,
        hops,
        ...ring,
      };
}

/** The members of a line beside which no square of a figure is a part. */
export const besideSquares = [
  ...["posts", "clues", "story", "gears", "lines", "notebook", "room"],
] as const;

/**
 * Adds the error of squares made parts where a row lays none a finger takes: it is no open row of
 * things lying flat, holds no figure, has more places or a figure of more cells than a phone's
 * sheet has room for, or lays names, letters or posts with them.
 */
function squaresTaken(
  line: Line,
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): void {
  const things = [...line.things.values()];
  const held = (line.holds ?? []).flatMap((id) => {
    const thing = line.things.get(id ?? "");
    return thing !== undefined && "figure" in thing ? [thing] : [];
  });
  const row = !line.closed && !line.vertical && besideSquares.every((m) => o[m] === undefined);
  const bare = !things.some((thing) => "name" in thing || thing.letter !== undefined);
  const most = mostSquares(line.places);
  const small = things.every((thing) => !("figure" in thing) || sideOf(thing) <= most);
  if (row && bare && held.length > 0 && small) return;
  errors.push({
    path,
    message: `squares as parts only of figures on an open row lying flat, of at most ${mostSquares(2)} cells along a side on 2 places, ${mostSquares(3)} on 3, ${mostSquares(4)} on 4 or 5, with no names or letters and none of ${besideSquares.join(", ")}`,
  });
}

/**
 * Adds the error of a row laid in lines that has what the lines do not lay: posts, gears, clues or
 * a story of names, a name under a thing, a notebook's letters, or room past its places.
 */
function alone(
  line: Line,
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): void {
  const has = [
    line.posts.length > 0,
    line.gears !== null,
    o.clues !== undefined || o.story !== undefined,
    [...line.things.values()].some((thing) => "name" in thing || thing.letter !== undefined),
    line.notebook || line.room > line.places,
  ];
  if (has.some(Boolean)) {
    errors.push({
      path,
      message:
        "lines only of a row of things with no posts, gears, clues, story, names, letters, notebook or room past its places",
    });
  }
}

/** The members of a line that lay something a log or a pole has no room for, or a number on it. */
export const besideBody = [
  ...["holds", "room", "notebook", "clues", "story", "gears", "lines"],
  ...["unit", "post", "numbers"],
] as const;

/** Adds the error of a line drawn as a log or a pole that is no open line lying bare. */
function bareBody(
  line: Line,
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): void {
  const laid = besideBody.some((member) => o[member] !== undefined);
  const bare = !line.closed && !line.vertical && line.posts.length === 0 && !laid;
  if (bare && line.places <= maxBodyPlaces) return;
  errors.push({
    path,
    message: `a log or a pole only of an open line of at most ${maxBodyPlaces} places, not upright, with no posts and none of ${besideBody.join(", ")}`,
  });
}

/**
 * Adds the error of a row whose ends are named by words where it has no two ends to name — a ring —,
 * is not laid as a row of things side by side, changes its last by a story, grows past it, or gives a named thing
 * on an end place, or leaves an end place open to one.
 */
function endsBare(
  line: Line,
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): void {
  const hasName = (thing: Thing) => "name" in thing && thing.name !== undefined;
  const queue = [...line.things.values()].some(hasName);
  const named = [line.holds?.[0], line.holds?.at(-1)].some((held) => {
    const thing = line.things.get(held ?? "");
    return thing === undefined ? queue : hasName(thing);
  });
  const other = [o.gears, o.story, o.lines].some((member) => member !== undefined);
  const grows = line.room > line.places;
  const row = !line.closed && !line.vertical && line.holds !== null && line.posts.length === 0;
  if (row && !other && !named && !grows) return;
  errors.push({
    path,
    message:
      "words under the ends only of an open row of things, not upright, with no posts, gears, story, lines or room past its places, no name on its end places or open to them",
  });
}

/**
 * The numbers of a state's member, a list of places, each once, in ascending order. A list that is
 * no array, an item that is no place of the line and a place named again count as none, and the
 * order the list gives is not read: a state reported from outside the kind may hold any of them,
 * and no rule counts it.
 */
export function placesOf(line: Line, state: State, member: string): readonly number[] {
  const value = state[member];
  if (!Array.isArray(value)) {
    return [];
  }
  const places = new Set(value.filter((item): item is number => isPlace(line, item)));
  return [...places].sort((a, b) => a - b);
}

/** The places with one more, in ascending order: a new array, the old one left as it was. */
export function withPlace(places: readonly number[], place: number): number[] {
  return [...places, place].sort((a, b) => a - b);
}

/** The move's member "at", a place of the line, or undefined where the move holds no such place. */
export function moveAt(line: Line, move: Json): number | undefined {
  if (!isObject(move)) {
    return undefined;
  }
  const keys = Object.keys(move);
  return keys.length === 1 && keys[0] === "at" && isPlace(line, move.at) ? move.at : undefined;
}

/**
 * What a move of the learner's own leaves of a supposition: none, so that the panel shows what the
 * move laid. A scene that supposes nothing keeps no member for it.
 */
export const unsupposed = (state: State): { readonly supposed?: null } =>
  state.supposed === undefined ? {} : { supposed: null };
