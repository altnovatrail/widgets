// A scene of the kind moves, a puzzle where every move is written down as a line of a log. It stands
// in one of two modes: jugs with no marks and the moves of water between them, or two movers on a
// road and the minutes they go. The reading plays every way a scene tells by the mode's rules, and
// refuses one with a move that moves no water, or a minute the road does not reach; which way is
// the shortest it leaves to the solver. A road a riddle asks a guess of lays a row of numbers to
// choose among, in place of minutes, of a log and of a goal.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength, type Picture } from "../line/things.js";
import { type Jug, type Line, linesOf, signOf, type Water } from "./jugs.js";
import {
  type Mover,
  maxMinutes,
  type Road,
  run,
  ways as sides,
  type Unit,
  units,
  type Way,
} from "./road.js";

/** The jugs of a scene, and the most litres one takes. */
export const minJugs = 2;
export const maxJugs = 3;
export const maxCapacity = 20;

/** The longest name of a jug or a mover, and the longest title of a way, in characters. */
export const maxLabel = 8;
export const maxTitle = 24;

/** The most moves a scene tells, of a way or of the goal after. */
export const maxTold = 12;

/** How many ways a scene lays side by side. */
export const twoWays = 2;

/** The lines a log keeps room for beside its first: the least, the most, and where none is named. */
export const minLog = 1;
export const maxLog = 12;
export const usualLog = 6;

/** The longest road, in its metres or kilometres, and the most of them a mover goes each minute or hour. */
export const maxLength = 10_000;
export const maxSpeed = 1000;

/** The numbers of a riddle's row: the fewest, the most, and the greatest of them. */
export const minBox = 2;
export const maxBox = 6;
export const maxNumber = 10_000;

/** The pictures of the line's set a mover may be: those that go along a road. */
export const movers = [
  ...["turtle", "snail", "hedgehog", "mouse", "horse", "elephant", "dog", "cat", "rabbit", "fox"],
  ...["girl", "boy", "bicycle", "scooter", "car", "bus", "lorry", "tractor", "bear", "frog"],
] as const satisfies readonly Picture[];
export type MoverPicture = (typeof movers)[number];

/** What a tap may play on jugs, and on a road. */
export const waterMoves = ["fill", "empty", "pour"] as const;
export type WaterMove = (typeof waterMoves)[number];
export const roadMoves = ["minute"] as const;

/** The part of the gap between two movers and its column of the log, which no mover's ID takes. */
export const GAP = "gap";

/** The goals of jugs and of a road. */
export const jugGoals = ["amount", "after"] as const;
export const roadGoals = ["meet", "apart"] as const;

/** A way told by the scene: its title, its moves, and the lines they leave, the scene's own first. */
export interface Told {
  readonly id: string;
  readonly label: string;
  readonly moves: readonly Water[];
  readonly lines: readonly Line[];
}

/** So many litres in a jug, in the one named or in any; or what a jug holds after the moves told. */
export type JugGoal =
  | { readonly asks: "amount"; readonly litres: number; readonly in: string | null }
  | {
      readonly asks: "after";
      readonly of: string;
      readonly moves: readonly Water[];
      readonly lines: readonly Line[];
    };

/** The minute the two stand at one place; or how far apart they are at a minute. */
export type RoadGoal = { readonly asks: "meet" } | { readonly asks: "apart"; readonly at: number };

export interface JugScene {
  readonly mode: "jugs";
  readonly jugs: readonly Jug[];
  /** Whether a tap to fill at and a sink to empty into stand beside the jugs. */
  readonly tap: boolean;
  readonly moves: readonly WaterMove[];
  /** Two ways side by side, each with a log of its own, in place of moves of the learner's own. */
  readonly ways: readonly Told[] | null;
  readonly log: number;
  readonly goal: JugGoal | null;
}

export interface RoadScene {
  readonly mode: "road";
  readonly road: Road<MoverPicture>;
  readonly unit: Unit;
  /**
   * The numbers a tap chooses a guess among, in the order laid, in place of the button of a minute,
   * the log and the goal.
   */
  readonly box: readonly number[] | null;
  /** Whether a tap runs a minute. */
  readonly minute: boolean;
  readonly log: number;
  readonly goal: RoadGoal | null;
}

export type Scene = JugScene | RoadScene;

/** An ID of a jug, a way or a mover. */
function readId(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: ReadonlySet<string>,
): string | undefined {
  if (typeof value !== "string" || value.length > maxIdLength || !idPattern.test(value)) {
    errors.push({ path, message: `an ID in kebab-case of 1 to ${maxIdLength} characters` });
    return undefined;
  }
  if (taken.has(value)) {
    errors.push({ path, message: "an ID of its own" });
    return undefined;
  }
  return value;
}

/** A text of 1 to `most` characters, as the schema's lengths count them. */
function readText(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > most) {
    errors.push({ path, message: `a text of 1 to ${most} characters` });
    return undefined;
  }
  return value;
}

/** What `read` makes of a member, null where the scene leaves it out. */
const optional = <T>(
  value: unknown,
  read: (value: unknown) => T | undefined,
): T | null | undefined => (value === undefined ? null : read(value));

function readJugs(value: unknown, errors: SceneError[]): readonly Jug[] | undefined {
  const items = array(value, "/jugs", errors, minJugs, maxJugs);
  if (items === undefined) return undefined;
  const before = errors.length;
  const taken = new Set<string>();
  const jugs: Jug[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/jugs", i);
    const jug = object(item, at, errors, ["id", "capacity"], ["holds", "label"]);
    if (jug === undefined) continue;
    const id = readId(jug.id, pointer(at, "id"), errors, taken);
    const capacity = integer(jug.capacity, pointer(at, "capacity"), errors, 1, maxCapacity);
    const holds = integer(jug.holds ?? 0, pointer(at, "holds"), errors, 0, capacity ?? maxCapacity);
    const label = optional(jug.label, (v) => readText(v, pointer(at, "label"), errors, maxLabel));
    if (id !== undefined) taken.add(id);
    if (id === undefined || capacity === undefined || holds === undefined || label === undefined) {
      continue;
    }
    jugs.push({ id, capacity, holds, label });
  }
  if (errors.length > before) return undefined;
  if (new Set(jugs.map((jug) => signOf(jugs, jug))).size < jugs.length) {
    errors.push({
      path: "/jugs",
      message: "jugs that differ by their litres or by the first two letters of their labels",
    });
    return undefined;
  }
  return jugs;
}

/** A move of water: one member, fill or empty with a jug, or pour from one to another. */
export function readWater(value: unknown): Water | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1) return undefined;
  if (typeof value.fill === "string") return { fill: value.fill };
  if (typeof value.empty === "string") return { empty: value.empty };
  const pour = value.pour;
  if (!isObject(pour) || Object.keys(pour).length !== 2) return undefined;
  const { from, to } = pour;
  return typeof from === "string" && typeof to === "string" ? { pour: { from, to } } : undefined;
}

/** Why a told move moves no water, in words, by the code of the rules. */
const stuck: Readonly<Record<string, string>> = {
  "no-jug": "a jug of the scene",
  "same-jug": "a move from a jug into another",
  empty: "a move out of a jug that holds some water",
  full: "a move into a jug with room",
};

/** The moves the scene tells and the lines they leave. */
function readTold(
  value: unknown,
  path: string,
  errors: SceneError[],
  jugs: readonly Jug[] | undefined,
  tap: boolean,
): Pick<Told, "moves" | "lines"> | undefined {
  const items = array(value, path, errors, 1, maxTold);
  if (items === undefined) return undefined;
  const before = errors.length;
  const moves: Water[] = [];
  for (const [i, item] of items.entries()) {
    const move = readWater(item);
    if (move === undefined) {
      errors.push({ path: pointer(path, i), message: "a move, fill, empty or pour" });
    } else if (!("pour" in move) && !tap) {
      errors.push({ path: pointer(path, i), message: "fill and empty only beside a tap" });
    } else moves.push(move);
  }
  if (errors.length > before || jugs === undefined) return undefined;
  const played = linesOf(jugs, moves);
  if ("lines" in played) return { moves, lines: played.lines };
  errors.push({
    path: pointer(path, played.stuck),
    message: stuck[played.reason] ?? "a move that moves water",
  });
  return undefined;
}

/** What a tap plays, each name once; none where left out. */
function readMoves<Name extends string>(
  value: unknown,
  errors: SceneError[],
  names: readonly Name[],
): readonly Name[] | undefined {
  if (value === undefined) return [];
  const items = array(value, "/moves", errors, 1, names.length);
  if (items === undefined) return undefined;
  const before = errors.length;
  const moves = new Set<Name>();
  for (const [i, item] of items.entries()) {
    const at = pointer("/moves", i);
    const name = string(item, at, errors, names, `one of ${names.join(", ")}`) as Name | undefined;
    if (name === undefined) continue;
    if (moves.has(name)) errors.push({ path: at, message: "a move named once" });
    moves.add(name);
  }
  return errors.length > before ? undefined : names.filter((name) => moves.has(name));
}

/** The one goal of a scene by its name, with what it is given. */
function readGoal<Name extends string>(
  value: unknown,
  errors: SceneError[],
  names: readonly Name[],
): { readonly name: Name; readonly given: unknown; readonly path: string } | undefined {
  const members = object(value, "/goal", errors, [], names);
  if (members === undefined) return undefined;
  const named = Object.keys(members);
  const name = names.find((n) => named.includes(n));
  if (name === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${names.join(" or ")}` });
    return undefined;
  }
  return { name, given: members[name], path: pointer("/goal", name) };
}

/** A jug of the scene by its ID. */
function readJug(
  value: unknown,
  path: string,
  errors: SceneError[],
  jugs: readonly Jug[] | undefined,
): string | undefined {
  const id = typeof value === "string" ? value : undefined;
  if (id !== undefined && (jugs === undefined || jugs.some((jug) => jug.id === id))) return id;
  errors.push({ path, message: "the ID of a jug of the scene" });
  return undefined;
}

function readJugGoal(
  value: unknown,
  errors: SceneError[],
  jugs: readonly Jug[] | undefined,
  tap: boolean,
): JugGoal | undefined {
  const goal = readGoal(value, errors, jugGoals);
  if (goal === undefined) return undefined;
  const { given, path } = goal;
  if (goal.name === "amount") {
    const members = object(given, path, errors, ["litres"], ["in"]);
    if (members === undefined) return undefined;
    const litres = integer(members.litres, pointer(path, "litres"), errors, 1, maxCapacity);
    const within = optional(members.in, (v) => readJug(v, pointer(path, "in"), errors, jugs));
    return litres === undefined || within === undefined
      ? undefined
      : { asks: "amount", litres, in: within };
  }
  const members = object(given, path, errors, ["moves", "of"]);
  if (members === undefined) return undefined;
  const told = readTold(members.moves, pointer(path, "moves"), errors, jugs, tap);
  const of = readJug(members.of, pointer(path, "of"), errors, jugs);
  return told === undefined || of === undefined ? undefined : { asks: "after", of, ...told };
}

function readWays(
  value: unknown,
  errors: SceneError[],
  jugs: readonly Jug[] | undefined,
  tap: boolean,
): readonly Told[] | undefined {
  const items = array(value, "/ways", errors, twoWays, twoWays);
  if (items === undefined) return undefined;
  const taken = new Set<string>();
  const ways: Told[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/ways", i);
    const way = object(item, at, errors, ["id", "label", "moves"]);
    if (way === undefined) continue;
    const id = readId(way.id, pointer(at, "id"), errors, taken);
    const label = readText(way.label, pointer(at, "label"), errors, maxTitle);
    const told = readTold(way.moves, pointer(at, "moves"), errors, jugs, tap);
    if (id !== undefined) taken.add(id);
    if (id !== undefined && label !== undefined && told !== undefined) {
      ways.push({ id, label, ...told });
    }
  }
  return ways.length < twoWays ? undefined : ways;
}

/** How many lines the log keeps room for beside its first: the scene's, or what its told moves need. */
function readLog(value: unknown, errors: SceneError[], told: number): number | undefined {
  if (value === undefined) return Math.max(usualLog, told);
  const lines = integer(value, "/log", errors, minLog, maxLog);
  if (lines !== undefined && lines < told) {
    errors.push({ path: "/log", message: "room for every move the goal tells" });
    return undefined;
  }
  return lines;
}

function readTap(value: unknown, errors: SceneError[]): boolean {
  if (value !== undefined && typeof value !== "boolean") {
    errors.push({ path: "/tap", message: "true or false" });
  }
  return value === true;
}

/** What a scene of jugs may not give together. */
function jugsApart(
  input: { readonly [member: string]: unknown },
  moves: readonly WaterMove[],
  tap: boolean,
  errors: SceneError[],
): void {
  if (!tap && moves.some((name) => name !== "pour")) {
    errors.push({ path: "/moves", message: "fill and empty only beside a tap" });
  }
  if (input.ways === undefined) return;
  for (const name of ["moves", "goal", "log"]) {
    if (input[name] !== undefined) {
      errors.push({ path: `/${name}`, message: `no ${name} beside two ways` });
    }
  }
  if (Array.isArray(input.jugs) && input.jugs.length > minJugs) {
    errors.push({ path: "/ways", message: `two ways only of ${minJugs} jugs` });
  }
}

function readJugScene(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): JugScene | undefined {
  object(input, "", errors, ["jugs"], ["tap", "moves", "ways", "log", "goal"]);
  const jugs = readJugs(input.jugs, errors);
  const tap = readTap(input.tap, errors);
  const moves = readMoves(input.moves, errors, waterMoves);
  const ways = optional(input.ways, (v) => readWays(v, errors, jugs, tap));
  const goal = optional(input.goal, (v) => readJugGoal(v, errors, jugs, tap));
  const log = readLog(input.log, errors, goal?.asks === "after" ? goal.moves.length : 0);
  if (moves !== undefined) {
    jugsApart(input, moves, tap, errors);
    if (goal?.asks === "amount" && moves.length === 0) {
      errors.push({ path: "/goal/amount", message: "amount only where the scene plays moves" });
    }
  }
  return jugs === undefined ||
    moves === undefined ||
    ways === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "jugs", jugs, tap, moves, ways, log, goal };
}

function readMover(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
  length: number,
): Mover<MoverPicture> | undefined {
  const members = object(
    value,
    path,
    errors,
    ["id", "picture", "at", "speed", "goes"],
    ["name", "waits"],
  );
  if (members === undefined) return undefined;
  const at = (name: string) => pointer(path, name);
  const id = readId(members.id, at("id"), errors, taken);
  if (id !== undefined) taken.add(id);
  const picture = string(
    members.picture,
    at("picture"),
    errors,
    movers,
    `one of ${movers.join(", ")}`,
  ) as MoverPicture | undefined;
  const goes = string(members.goes, at("goes"), errors, sides, `one of ${sides.join(", ")}`) as
    | Way
    | undefined;
  const place = integer(members.at, at("at"), errors, 0, length);
  const speed = integer(members.speed, at("speed"), errors, 1, maxSpeed);
  const waits = integer(members.waits ?? 0, at("waits"), errors, 0, maxMinutes);
  const name = optional(members.name, (v) => readText(v, at("name"), errors, maxLabel));
  return id === undefined ||
    picture === undefined ||
    goes === undefined ||
    place === undefined ||
    speed === undefined ||
    waits === undefined ||
    name === undefined
    ? undefined
    : { id, picture, name, at: place, speed, goes, waits };
}

function readRoad(
  value: unknown,
  errors: SceneError[],
): { readonly road: Road<MoverPicture>; readonly unit: Unit } | undefined {
  const members = object(value, "/road", errors, ["length", "movers"], ["unit"]);
  if (members === undefined) return undefined;
  const unit = string(
    members.unit ?? "m",
    "/road/unit",
    errors,
    units,
    `one of ${units.join(", ")}`,
  ) as Unit | undefined;
  const length = integer(members.length, "/road/length", errors, 1, maxLength);
  const items = array(members.movers, "/road/movers", errors, 2, 2) ?? [];
  const taken = new Set<string>([GAP]);
  const [a, b] = items.map((item, i) =>
    readMover(item, pointer("/road/movers", i), errors, taken, length ?? maxLength),
  );
  return length === undefined || a === undefined || b === undefined || unit === undefined
    ? undefined
    : { road: { length, movers: [a, b] }, unit };
}

/** The row of numbers of a riddle, each once, beside no move, no log and no goal. */
function readBox(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): readonly number[] | undefined {
  const items = array(input.box, "/box", errors, minBox, maxBox);
  for (const name of ["moves", "log", "goal"]) {
    if (input[name] !== undefined) {
      errors.push({ path: `/${name}`, message: `no ${name} beside a row of numbers to guess` });
    }
  }
  const before = errors.length;
  const box = new Set<number>();
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer("/box", i);
    const n = integer(item, at, errors, 0, maxNumber);
    if (n === undefined) continue;
    if (box.has(n)) errors.push({ path: at, message: "a number named once" });
    box.add(n);
  }
  return items === undefined || errors.length > before ? undefined : [...box];
}

function readRoadGoal(
  value: unknown,
  errors: SceneError[],
  road: Road | undefined,
  plays: boolean,
): RoadGoal | undefined {
  const goal = readGoal(value, errors, roadGoals);
  if (goal === undefined) return undefined;
  const { given, path } = goal;
  if (goal.name === "meet") {
    if (given !== true) errors.push({ path, message: "true" });
    else if (!plays) errors.push({ path, message: "meet only where the scene plays minute" });
    else return { asks: "meet" };
    return undefined;
  }
  const members = object(given, path, errors, ["at"]);
  if (members === undefined) return undefined;
  const at = integer(members.at, pointer(path, "at"), errors, 1, maxMinutes);
  if (at === undefined || road === undefined) return undefined;
  if (typeof run(road, 0, at) === "string") {
    errors.push({ path: pointer(path, "at"), message: "a minute the road runs to" });
    return undefined;
  }
  return { asks: "apart", at };
}

function readRoadScene(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): RoadScene | undefined {
  object(input, "", errors, ["road"], ["box", "moves", "log", "goal"]);
  const laid = readRoad(input.road, errors);
  const box = optional(input.box, () => readBox(input, errors));
  const moves = readMoves(input.moves, errors, roadMoves);
  const plays = moves !== undefined && moves.length > 0;
  const goal = optional(input.goal, (v) => readRoadGoal(v, errors, laid?.road, plays));
  const log = readLog(input.log, errors, 0);
  return laid === undefined ||
    box === undefined ||
    moves === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "road", ...laid, box, minute: plays, log, goal };
}

/**
 * A scene of moves as its schema has it, or every error it names. Beyond the schema it refuses two
 * jugs, two ways or two movers of one ID, two jugs the log could not tell apart, a jug that holds more than it takes, a move or a goal on a
 * jug the scene has not, a told move that moves no water, a log too short for the moves told, a mover
 * off the road, a goal at a minute the road does not run to and a number twice in a riddle's row.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  const [jugs, road] = [Object.hasOwn(input, "jugs"), Object.hasOwn(input, "road")];
  if (jugs === road) {
    return { ok: false, errors: [{ path: "", message: "one mode, jugs or road" }] };
  }
  const scene = jugs ? readJugScene(input, errors) : readRoadScene(input, errors);
  return scene === undefined || errors.length > 0 ? { ok: false, errors } : { ok: true, scene };
}
