// A scene of a boat on a river as moves reads it: the boat with its seats and its load, the riders
// by their sorts, all on the near bank at first, and at most one goal — all across, a place on the
// way, or which of the crossings told is the first the rules refuse; or two ways told side by side.
// A way may tell a crossing with nobody aboard, the mistake of a boat that comes back by itself, so
// that a fork can lay it into a log; any other crossing the rules refuse is refused as it is read.
// Two sorts who may not be left together are named by their IDs, and neither rows: one who rows
// could go over alone, and "left together" would hang on who holds the oar.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Picture, pictures } from "../line/things.js";
import {
  type Aboard,
  atStart,
  type Bank,
  type Boat,
  banks,
  cross,
  over,
  type Pair,
  type Rider,
  type Standing,
  type Vessel,
  vessels,
} from "./boat.js";
import {
  along,
  maxTold,
  optional,
  readGoal,
  readId,
  readLog,
  readMoves,
  readWays,
  type Told,
} from "./reading.js";

/** The most seats of a boat, sorts of riders and riders in all; the most kilograms of a load. */
export const maxSeats = 3;
export const maxSorts = 4;
export const maxRiders = 7;
export const maxLoad = 1000;

/** The most pairs who may not be left together: every two of the sorts beside one that rows. */
export const maxApart = ((maxSorts - 1) * (maxSorts - 2)) / 2;

/** What a tap plays on a river, and its goals. */
export const boatMoves = ["cross"] as const;
export const boatGoals = ["across", "stands", "breaks"] as const;

/**
 * All on the far bank; all standing as told; or the number of the first of the crossings told that
 * the rules refuse.
 */
export type BoatGoal =
  | { readonly asks: "across" }
  | { readonly asks: "stands"; readonly at: Standing }
  | { readonly asks: "breaks"; readonly moves: readonly Aboard[]; readonly first: number };

export interface BoatScene {
  readonly mode: "boat";
  readonly boat: Boat;
  /** Whether a tap seats riders and takes the boat over. */
  readonly cross: boolean;
  readonly ways: readonly Told<Aboard, Standing>[] | null;
  readonly log: number;
  readonly goal: BoatGoal | null;
}

type Input = { readonly [member: string]: unknown };

const pictureOf = (value: unknown, path: string, errors: SceneError[]): Picture | undefined =>
  string(value, path, errors, pictures, "a picture of the set of line") as Picture | undefined;

/** One picture, or as many as there are riders at most, dealt to them in turn. */
function readPictures(
  value: unknown,
  path: string,
  errors: SceneError[],
): readonly Picture[] | undefined {
  if (!Array.isArray(value)) {
    const one = pictureOf(value, path, errors);
    return one === undefined ? undefined : [one];
  }
  const items = array(value, path, errors, 1, maxRiders) ?? [];
  const read = items.map((item, i) => pictureOf(item, pointer(path, i), errors));
  const found = read.filter((picture) => picture !== undefined);
  return found.length < items.length || items.length === 0 ? undefined : found;
}

const readFlag = (value: unknown, path: string, errors: SceneError[]): boolean | undefined => {
  if (typeof value === "boolean") return value;
  errors.push({ path, message: "true or false" });
  return undefined;
};

function readRider(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
  loaded: boolean,
): Rider | undefined {
  const at = (name: string) => pointer(path, name);
  const members = object(
    value,
    path,
    errors,
    ["id", "picture"],
    ["count", "takes", "weighs", "rows"],
  );
  if (members === undefined) return undefined;
  const id = readId(members.id, at("id"), errors, taken);
  if (id !== undefined) taken.add(id);
  const looks = readPictures(members.picture, at("picture"), errors);
  const count = integer(members.count ?? 1, at("count"), errors, 1, maxRiders);
  const takes = integer(members.takes ?? 1, at("takes"), errors, 1, maxSeats);
  const rows = readFlag(members.rows ?? true, at("rows"), errors);
  const weighs = optional(members.weighs, (v) => integer(v, at("weighs"), errors, 1, maxLoad));
  if (weighs !== undefined && (weighs === null) === loaded) {
    errors.push({
      path: weighs === null ? path : at("weighs"),
      message: loaded ? "what it weighs, as the boat carries so much" : "no weight without carries",
    });
    return undefined;
  }
  return id === undefined ||
    looks === undefined ||
    count === undefined ||
    takes === undefined ||
    rows === undefined ||
    weighs === undefined
    ? undefined
    : { id, pictures: looks, count, takes, weighs, rows };
}

/** The pairs who may not be left together, each two sorts of the scene that do not row, once. */
function readApart(
  value: unknown,
  errors: SceneError[],
  riders: readonly Rider[],
): readonly Pair[] | undefined {
  const path = "/boat/apart";
  const items = array(value, path, errors, 1, maxApart);
  if (items === undefined) return undefined;
  const before = errors.length;
  const sortOf = (id: unknown, at: string): number => {
    const sort = riders.findIndex((rider) => rider.id === id);
    if (sort < 0) errors.push({ path: at, message: "the ID of a sort of riders" });
    else if (riders[sort]?.rows) errors.push({ path: at, message: "a sort that does not row" });
    else if (riders[sort]?.pictures.length !== 1) {
      errors.push({ path: at, message: "a sort of one picture, which the pair is drawn by" });
    }
    return sort;
  };
  const pairs: Pair[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const [a, b] = (array(item, at, errors, 2, 2) ?? []).map((id, j) => sortOf(id, pointer(at, j)));
    if (a === undefined || b === undefined) continue;
    const pair: Pair = a < b ? [a, b] : [b, a];
    if (a === b) errors.push({ path: at, message: "two sorts" });
    else if (pairs.some(([one, other]) => one === pair[0] && other === pair[1])) {
      errors.push({ path: at, message: "a pair named once" });
    }
    pairs.push(pair);
  }
  return errors.length > before ? undefined : pairs;
}

function readBoat(value: unknown, errors: SceneError[]): Boat | undefined {
  const optionals = ["carries", "apart", "look"];
  const members = object(value, "/boat", errors, ["seats", "riders"], optionals);
  if (members === undefined) return undefined;
  const before = errors.length;
  const seats = integer(members.seats, "/boat/seats", errors, 1, maxSeats);
  const carries = optional(members.carries, (v) => integer(v, "/boat/carries", errors, 1, maxLoad));
  const items = array(members.riders, "/boat/riders", errors, 1, maxSorts) ?? [];
  const taken = new Set<string>();
  const riders = items.map((item, i) =>
    readRider(item, pointer("/boat/riders", i), errors, taken, members.carries !== undefined),
  );
  const read = riders.filter((rider) => rider !== undefined);
  if (errors.length > before || seats === undefined || carries === undefined) return undefined;
  if (read.reduce((sum, { count }) => sum + count, 0) > maxRiders) {
    errors.push({ path: "/boat/riders", message: `at most ${maxRiders} riders in all` });
  }
  if (!read.some(({ rows }) => rows)) {
    errors.push({ path: "/boat/riders", message: "somebody who rows" });
  }
  const look = string(
    members.look ?? "boat",
    "/boat/look",
    errors,
    vessels,
    `one of ${vessels.join(", ")}`,
  ) as Vessel | undefined;
  const apart = members.apart === undefined ? [] : readApart(members.apart, errors, read);
  return errors.length > before || look === undefined || apart === undefined
    ? undefined
    : { seats, carries, riders: read, apart, look };
}

/** Who is aboard, as a move names them: each sort's ID with how many, none for an empty boat. */
export function readAboard(value: unknown): Aboard | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1 || !isObject(value.cross)) {
    return undefined;
  }
  const counts = Object.values(value.cross);
  const whole = (n: unknown) =>
    typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= maxRiders;
  return counts.every(whole) ? (value.cross as Aboard) : undefined;
}

/** Why the rules refuse a crossing told, in words, by their code. */
const stuck: Readonly<Record<string, string>> = {
  "no-rider": "riders of the scene",
  "not-there": "riders who stand where the boat is",
  "no-rower": "a crossing with somebody who rows",
  "too-many": "no more riders than the boat has seats for",
  "too-heavy": "no more than the boat carries",
  "left-together": "a crossing that leaves no two together who may not be",
};

/** The crossings told, each a move in form. */
function readTold(
  value: unknown,
  path: string,
  errors: SceneError[],
): readonly Aboard[] | undefined {
  const items = array(value, path, errors, 1, maxTold);
  if (items === undefined) return undefined;
  const read = items.map((item, i) => {
    const aboard = readAboard(item);
    if (aboard === undefined) {
      errors.push({ path: pointer(path, i), message: "a move, cross with how many of each sort" });
    }
    return aboard;
  });
  const told = read.filter((aboard) => aboard !== undefined);
  return told.length < items.length ? undefined : told;
}

/** The crossings of a way: those the rules take, and one with nobody aboard. */
function readWay(value: unknown, path: string, errors: SceneError[], boat: Boat | undefined) {
  const moves = readTold(value, path, errors);
  if (moves === undefined || boat === undefined) return undefined;
  const empty = (aboard: Aboard) => Object.keys(aboard).length === 0;
  const played = along(atStart(boat), moves, (at, aboard) =>
    empty(aboard) ? over(boat, at, aboard) : cross(boat, at, aboard),
  );
  if ("lines" in played) return { moves, lines: played.lines };
  errors.push({
    path: pointer(path, played.stuck),
    message: stuck[played.reason] ?? "a crossing the rules take",
  });
  return undefined;
}

function readBreaks(
  value: unknown,
  path: string,
  errors: SceneError[],
  boat: Boat | undefined,
): BoatGoal | undefined {
  const members = object(value, path, errors, ["moves"]);
  if (members === undefined) return undefined;
  const at = pointer(path, "moves");
  const moves = readTold(members.moves, at, errors);
  if (moves === undefined || boat === undefined) return undefined;
  // The boat goes on past the crossing that breaks a rule, as the story tells it, so each one after
  // is held to who stands where too: riders who are elsewhere are a slip of the scene's.
  let from = atStart(boat);
  let first: number | undefined;
  for (const [i, aboard] of moves.entries()) {
    const next = cross(boat, from, aboard);
    if (next === "no-rider" || next === "not-there") {
      errors.push({ path: pointer(at, i), message: stuck[next] as string });
      return undefined;
    }
    if (typeof next === "string") first ??= i + 1;
    from = over(boat, from, aboard);
  }
  if (first === undefined) {
    errors.push({ path: at, message: "a crossing among them that breaks a rule" });
    return undefined;
  }
  return { asks: "breaks", moves, first };
}

function readStands(
  value: unknown,
  path: string,
  errors: SceneError[],
  boat: Boat | undefined,
): BoatGoal | undefined {
  const members = object(value, path, errors, ["far", "boat"]);
  if (members === undefined) return undefined;
  const bank = string(
    members.boat,
    pointer(path, "boat"),
    errors,
    banks,
    `one of ${banks.join(", ")}`,
  ) as Bank | undefined;
  if (boat === undefined) return undefined;
  const at = pointer(path, "far");
  const far = object(
    members.far,
    at,
    errors,
    [],
    boat.riders.map(({ id }) => id),
  );
  const counts = boat.riders.map(({ id, count }) =>
    integer(
      far !== undefined && Object.hasOwn(far, id) ? far[id] : 0,
      pointer(at, id),
      errors,
      0,
      count,
    ),
  );
  const read = counts.filter((n) => n !== undefined);
  return bank === undefined || far === undefined || read.length < counts.length
    ? undefined
    : { asks: "stands", at: { far: read, boat: bank } };
}

function readBoatGoal(
  value: unknown,
  errors: SceneError[],
  boat: Boat | undefined,
  plays: boolean,
): BoatGoal | undefined {
  const goal = readGoal(value, errors, boatGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  if (plays === (name === "breaks")) {
    const message = plays
      ? "breaks only where the scene plays no moves"
      : `${name} only where the scene plays cross`;
    errors.push({ path, message });
    return undefined;
  }
  if (name === "breaks") return readBreaks(given, path, errors, boat);
  if (name === "stands") return readStands(given, path, errors, boat);
  if (given === true) return { asks: "across" };
  errors.push({ path, message: "true" });
  return undefined;
}

/**
 * A scene of a boat. Beyond the schema it refuses two sorts of one ID, more than seven riders in all,
 * two who may not be left together of whom one rows, a crossing told that the rules refuse but one of a way with nobody aboard, a goal `breaks` whose
 * crossings all pass or name riders who are elsewhere, and a place no count of the riders fits.
 */
export function readBoatScene(input: Input, errors: SceneError[]): BoatScene | undefined {
  object(input, "", errors, ["boat"], ["moves", "ways", "log", "goal"]);
  const boat = readBoat(input.boat, errors);
  const moves = readMoves(input.moves, errors, boatMoves);
  const ways = optional(input.ways, () =>
    readWays(input, errors, (value, path) => readWay(value, path, errors, boat)),
  );
  const plays = moves !== undefined && moves.length > 0;
  const goal = optional(input.goal, (v) => readBoatGoal(v, errors, boat, plays));
  const log = readLog(input.log, errors, goal?.asks === "breaks" ? goal.moves.length : 0);
  return boat === undefined ||
    moves === undefined ||
    ways === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "boat", boat, cross: plays, ways, log, goal };
}
