// A scene of the kind moves, a puzzle where every move is written down as a line of a log. It
// stands in one of nine modes: jugs with no marks and the moves of water between them; two movers
// on a road and the minutes they go; riders and a boat that takes them over a river, boatScene.ts;
// things turned over so many at a move, thingsScene.ts; a train that passes a bridge, a post or
// another train, trainScene.ts; numbers on a board, boardScene.ts; beads of three colours,
// countersScene.ts; a usual day and today, daysScene.ts; or a river with its stream, streamScene.ts. The reading plays every way a
// scene tells by the mode's rules, and refuses one with a move that moves no water, or a minute the
// road does not reach; which way is the shortest it leaves to the solver. A road or a train a
// riddle asks a guess of lays a row of numbers to choose among, in place of its button, of a log
// and of a goal.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type BoardScene, readBoardScene } from "./boardScene.js";
import { type BoatScene, readBoatScene } from "./boatScene.js";
import { type CountersScene, readCountersScene } from "./countersScene.js";
import { type DaysScene, readDaysScene } from "./daysScene.js";
import {
  type Jug,
  type Line,
  linesOf,
  litresFrom,
  type Plays,
  signOf,
  type Water,
} from "./jugs.js";
import { type MoverPicture, maxLabel, movers } from "./movers.js";
import {
  maxTold,
  optional,
  readAmong,
  readBox,
  readFlag,
  readGoal,
  readId,
  readLetters,
  readLog,
  readMoves,
  readText,
  readWays,
  type Told,
} from "./reading.js";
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
import { readStreamScene, type StreamScene } from "./streamScene.js";
import { readThingsScene, type ThingsScene } from "./thingsScene.js";
import { readTrainScene, type TrainScene } from "./trainScene.js";

export type { BoardGoal, BoardScene } from "./boardScene.js";
export type { BoatGoal, BoatScene } from "./boatScene.js";
export type { CountersGoal, CountersScene } from "./countersScene.js";
export type { DaysGoal, DaysScene } from "./daysScene.js";
export { type MoverPicture, maxLabel, movers } from "./movers.js";
export type { StreamGoal, StreamScene } from "./streamScene.js";
export type { ThingsGoal, ThingsScene } from "./thingsScene.js";
export type { TrainGoal, TrainScene } from "./trainScene.js";

/** The jugs of a scene, and the most litres one takes. */
export const minJugs = 2;
export const maxJugs = 3;
export const maxCapacity = 20;

/**
 * The longest road, in its metres or kilometres, and the most of them a mover goes each minute or
 * hour.
 */
export const maxLength = 10_000;
export const maxSpeed = 1000;

/** The last hour of a day a road may be told from. */
export const lastHour = 23;

/** What a tap may play on jugs, and on a road. */
export const waterMoves = ["fill", "empty", "pour"] as const;
export type WaterMove = (typeof waterMoves)[number];
export const roadMoves = ["minute"] as const;

/** The part of the gap between two movers and its column of the log, which no mover's ID takes. */
export const GAP = "gap";

/** The goals of jugs and of a road. */
export const jugGoals = ["amount", "after", "comes", "never"] as const;
export const roadGoals = ["meet", "apart"] as const;

/**
 * So many litres in a jug, in the one named or in any; what a jug holds after the moves told; or
 * which of some numbers of litres can stand in a jug, or never can.
 */
export type JugGoal =
  | { readonly asks: "amount"; readonly litres: number; readonly in: string | null }
  | {
      readonly asks: "after";
      readonly of: string;
      readonly moves: readonly Water[];
      readonly lines: readonly Line[];
    }
  | {
      readonly asks: "comes" | "never";
      readonly among: readonly number[];
      /** The one of them that answers. */
      readonly number: number;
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
  readonly ways: readonly Told<Water, Line>[] | null;
  readonly log: number;
  readonly goal: JugGoal | null;
}

export interface RoadScene {
  readonly mode: "road";
  readonly road: Road<MoverPicture>;
  readonly unit: Unit;
  /** The hour of the day the road is told from, so that the log writes times; null for none. */
  readonly clock: number | null;
  /** Whether the log draws the gap beside its number, and what the last minute did to it is said. */
  readonly gap: boolean;
  /** The letters a task names the road's two ends by, the left one's first; none, or two. */
  readonly letters: readonly string[];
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

export type Scene =
  | JugScene
  | RoadScene
  | BoatScene
  | ThingsScene
  | TrainScene
  | BoardScene
  | CountersScene
  | DaysScene
  | StreamScene;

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
): Pick<Told<Water, Line>, "moves" | "lines"> | undefined {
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
  played: Plays,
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
  if (goal.name !== "after") {
    const members = object(given, path, errors, ["among"]);
    if (members === undefined) return undefined;
    const can = jugs && litresFrom(jugs, played);
    const range = [1, maxCapacity] as const;
    const does = "be in a jug";
    const found = readAmong(goal.name, members.among, path, errors, range, can, does);
    return found && { asks: goal.name, ...found };
  }
  const members = object(given, path, errors, ["moves", "of"]);
  if (members === undefined) return undefined;
  const told = readTold(members.moves, pointer(path, "moves"), errors, jugs, played.tap);
  const of = readJug(members.of, pointer(path, "of"), errors, jugs);
  return told === undefined || of === undefined ? undefined : { asks: "after", of, ...told };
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
  const tap = readFlag(input.tap, "/tap", errors);
  const moves = readMoves(input.moves, errors, waterMoves);
  const ways = optional(input.ways, () =>
    readWays(input, errors, (value, path) => readTold(value, path, errors, jugs, tap)),
  );
  const goal = optional(input.goal, (v) =>
    readJugGoal(v, errors, jugs, { tap, moves: moves ?? [] }),
  );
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
): Pick<RoadScene, "road" | "unit" | "clock" | "gap" | "letters"> | undefined {
  const members = object(
    value,
    "/road",
    errors,
    ["length", "movers"],
    ["unit", "clock", "gap", "letters"],
  );
  if (members === undefined) return undefined;
  const unit = string(
    members.unit ?? "m",
    "/road/unit",
    errors,
    units,
    `one of ${units.join(", ")}`,
  ) as Unit | undefined;
  const clock = optional(members.clock, (v) => integer(v, "/road/clock", errors, 0, lastHour));
  const gap = readFlag(members.gap, "/road/gap", errors);
  const letters = optional(members.letters, (v) => readLetters(v, "/road/letters", errors, 2));
  const length = integer(members.length, "/road/length", errors, 1, maxLength);
  const items = array(members.movers, "/road/movers", errors, 2, 2) ?? [];
  const taken = new Set<string>([GAP]);
  const [a, b] = items.map((item, i) =>
    readMover(item, pointer("/road/movers", i), errors, taken, length ?? maxLength),
  );
  return length === undefined ||
    a === undefined ||
    b === undefined ||
    unit === undefined ||
    clock === undefined ||
    letters === undefined
    ? undefined
    : { road: { length, movers: [a, b] }, unit, clock, gap, letters: letters ?? [] };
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

/** The modes, each by the member of the scene that says it. */
export const modes = [
  ...["jugs", "road", "boat", "things", "train", "board"],
  ...["counters", "days", "stream"],
] as const satisfies readonly Scene["mode"][];

const readers: Readonly<
  Record<
    (typeof modes)[number],
    (input: { readonly [member: string]: unknown }, errors: SceneError[]) => Scene | undefined
  >
> = {
  jugs: readJugScene,
  road: readRoadScene,
  boat: readBoatScene,
  things: readThingsScene,
  train: readTrainScene,
  board: readBoardScene,
  counters: readCountersScene,
  days: readDaysScene,
  stream: readStreamScene,
};

/**
 * A scene of moves as its schema has it, or every error it names. Beyond the schema it refuses two
 * jugs, two ways or two movers of one ID, two jugs the log could not tell apart, a jug that holds
 * more than it takes, a move or a goal on a jug the scene has not, a told move that moves no water,
 * a log too short for the moves told, a mover off the road, a goal at a minute the road does not
 * run to, a number twice in a riddle's row, and numbers of litres among which none or more than one
 * answers. What it refuses of every other mode is said where that mode is read.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  const [mode, ...more] = modes.filter((name) => Object.hasOwn(input, name));
  if (mode === undefined || more.length > 0) {
    return { ok: false, errors: [{ path: "", message: `one mode, ${modes.join(" or ")}` }] };
  }
  const scene = readers[mode](input, errors);
  return scene === undefined || errors.length > 0 ? { ok: false, errors } : { ok: true, scene };
}
