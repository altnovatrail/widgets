// A scene of the kind games on places: a row, a ring or a board of squares, those covered already,
// who moves now, what the scene plays and its goal. The reading works the game out where the goal
// needs it, and refuses a scene whose question has no answer, or not the one it asks for.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Turn, turns } from "./game.js";
import {
  type By,
  beside,
  bys,
  countOf,
  firstOf,
  free,
  type Ground,
  type Places,
  partnerOf,
  sureSquares,
} from "./places.js";

/** The squares of a row: the most a phone's panel holds in one line, each a finger's size. */
export const minRow = 3;
export const maxRow = 11;

/** The squares of a ring. */
export const minRing = 4;
export const maxRing = 12;

/** The rows and the columns of a board, and its squares in all, within the core's limit of work. */
export const minSide = 2;
export const maxRows = 4;
export const maxColumns = 5;
export const maxSquares = 16;

/** What a scene of places plays: the learner's covers, and a square lit with its partner. */
export const placesOperations = ["cover", "partner"] as const;
export type PlacesOperation = (typeof placesOperations)[number];

export const placesGoals = ["first", "sure", "win", "partner"] as const;

/**
 * The goals: the one square whose cover is sure to win, or any of several; the game won; the
 * partner of a square.
 */
export type PlacesGoal =
  | { readonly asks: "first" | "sure"; readonly squares: readonly number[] }
  | { readonly asks: "win" }
  | { readonly asks: "partner"; readonly of: number; readonly by: By; readonly to: number };

export interface PlacesScene {
  readonly mode: "places";
  readonly ground: Ground;
  readonly plays: ReadonlySet<PlacesOperation>;
  readonly goal: PlacesGoal | null;
}

const forms = ["row", "ring", "board"] as const;

function readPlaces(value: unknown, errors: SceneError[]): Places | undefined {
  const members = object(value, "/places", errors, [], forms);
  if (members === undefined) return undefined;
  const named = forms.filter((form) => members[form] !== undefined);
  const [form] = named;
  if (form === undefined || named.length > 1) {
    errors.push({ path: "/places", message: `one form, ${forms.join(", ")}` });
    return undefined;
  }
  const path = `/places/${form}`;
  if (form !== "board") {
    const [least, most] = form === "row" ? [minRow, maxRow] : [minRing, maxRing];
    const count = integer(members[form], path, errors, least, most);
    return count === undefined ? undefined : { of: form, count };
  }
  const board = object(members.board, path, errors, ["rows", "columns"]);
  if (board === undefined) return undefined;
  const rows = integer(board.rows, `${path}/rows`, errors, minSide, maxRows);
  const columns = integer(board.columns, `${path}/columns`, errors, minSide, maxColumns);
  if (rows === undefined || columns === undefined) return undefined;
  if (rows * columns > maxSquares) {
    errors.push({ path, message: `at most ${maxSquares} squares` });
    return undefined;
  }
  return { of: "board", rows, columns };
}

function readCovered(
  value: unknown,
  places: Places,
  errors: SceneError[],
): readonly number[] | undefined {
  if (value === undefined) return [];
  const items = array(value, "/covered", errors, 1, maxSquares);
  const before = errors.length;
  const covered: number[] = [];
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer("/covered", i);
    const n = integer(item, at, errors, 1, countOf(places));
    if (n === undefined) continue;
    if (covered.includes(n)) errors.push({ path: at, message: "a square named once" });
    else if (covered.some((c) => beside(places, c, n))) {
      errors.push({ path: at, message: "a square beside no covered one" });
    }
    covered.push(n);
  }
  if (items === undefined || errors.length > before) return undefined;
  if (free(places, covered).length === 0) {
    errors.push({ path: "/covered", message: "a square left free" });
    return undefined;
  }
  return covered;
}

function readPlays(value: unknown, errors: SceneError[]): ReadonlySet<PlacesOperation> | undefined {
  if (value === undefined) return new Set();
  const items = array(value, "/moves", errors, 1, placesOperations.length);
  const before = errors.length;
  const plays = new Set<PlacesOperation>();
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer("/moves", i);
    const what = `one of ${placesOperations.join(", ")}`;
    const name = string(item, at, errors, placesOperations, what);
    if (name === undefined) continue;
    if (plays.has(name as PlacesOperation)) {
      errors.push({ path: at, message: "a move named once" });
    }
    plays.add(name as PlacesOperation);
  }
  return items === undefined || errors.length > before ? undefined : plays;
}

function readPartner(
  value: unknown,
  { places }: Ground,
  errors: SceneError[],
): PlacesGoal | undefined {
  const path = "/goal/partner";
  const members = object(value, path, errors, ["of", "by"]);
  if (members === undefined) return undefined;
  const of = integer(members.of, `${path}/of`, errors, 1, countOf(places));
  const by = string(members.by, `${path}/by`, errors, bys, `one of ${bys.join(", ")}`) as
    | By
    | undefined;
  if (of === undefined || by === undefined) return undefined;
  const to = partnerOf(places, of, by);
  if (to !== null) return { asks: "partner", of, by, to };
  errors.push({ path, message: "a square with a partner by that, on these places" });
  return undefined;
}

function readSure(
  name: "first" | "sure",
  ground: Ground,
  errors: SceneError[],
): PlacesGoal | undefined {
  const path = `/goal/${name}`;
  if (ground.starts === "other") {
    errors.push({ path, message: `${name} only where the learner moves` });
    return undefined;
  }
  const squares = sureSquares(ground, firstOf(ground));
  if (squares.length === 1 || (name === "sure" && squares.length > 1)) {
    return { asks: name, squares };
  }
  errors.push({
    path,
    message:
      name === "first"
        ? "a game with one square alone that is sure to win"
        : "a game with a square that is sure to win",
  });
  return undefined;
}

function readGoal(
  value: unknown,
  ground: Ground,
  plays: ReadonlySet<PlacesOperation>,
  errors: SceneError[],
): PlacesGoal | undefined {
  const members = object(value, "/goal", errors, [], placesGoals);
  if (members === undefined) return undefined;
  const named = placesGoals.filter((goal) => members[goal] !== undefined);
  const [name] = named;
  if (name === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${placesGoals.join(" or ")}` });
    return undefined;
  }
  const path = `/goal/${name}`;
  const needs = name === "partner" ? "partner" : "cover";
  if (!plays.has(needs)) {
    errors.push({ path, message: `${name} only where the scene plays ${needs}` });
    return undefined;
  }
  if (name === "partner") {
    if (!plays.has("cover")) return readPartner(members.partner, ground, errors);
    errors.push({ path, message: "partner without cover: a tap would cover the square" });
    return undefined;
  }
  if (members[name] !== true) {
    errors.push({ path, message: "true" });
    return undefined;
  }
  return name === "win" ? { asks: "win" } : readSure(name, ground, errors);
}

/**
 * A scene of places as the schema has it, or every error it names. Beyond the schema it refuses a
 * square past the places, a covered square beside another, places with none free, a board of more
 * squares than the limit, the one square sure to win asked where none is or several are, and the
 * partner of a square that has none.
 */
export function readPlacesScene(input: unknown): Read<PlacesScene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  object(input, "", errors, ["places"], ["covered", "starts", "moves", "goal"]);
  const places = readPlaces(input.places, errors);
  const covered = places === undefined ? [] : readCovered(input.covered, places, errors);
  const starts = string(
    input.starts ?? "child",
    "/starts",
    errors,
    turns,
    `one of ${turns.join(", ")}`,
  ) as Turn | undefined;
  const plays = readPlays(input.moves, errors);
  if (
    errors.length > 0 ||
    places === undefined ||
    covered === undefined ||
    starts === undefined ||
    plays === undefined
  ) {
    return { ok: false, errors };
  }
  const ground: Ground = { places, covered, starts };
  const goal = input.goal === undefined ? null : readGoal(input.goal, ground, plays, errors);
  if (goal === undefined) return { ok: false, errors };
  return { ok: true, scene: { mode: "places", ground, plays, goal } };
}
