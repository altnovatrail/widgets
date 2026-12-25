// A scene of things turned over as moves reads it: a row of things alike, which of them stand up at
// first and how many are turned at a move, and at most one goal — so many standing up, or which of
// the numbers told is the one that can come, or the one that never can; or two ways told side by
// side, each laid whole into a log of its own.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import {
  along,
  maxTold,
  optional,
  readGoal,
  readLog,
  readMoves,
  readWays,
  type Told,
} from "./reading.js";
import { type Look, looks, reached, type Things, type Turned, turnOver } from "./things.js";

/** How many things stand in a row: the fewest, the most, and the most beside two ways' logs. */
export const minThings = 2;
export const maxThings = 12;
export const maxOnWays = 8;

/** The numbers among which one is asked for: the fewest and the most. */
export const minAmong = 2;
export const maxAmong = 6;

/** What a tap plays on things turned over, and their goals. */
export const thingsMoves = ["turn"] as const;
export const thingsGoals = ["up", "comes", "never"] as const;

/**
 * So many standing up; or which of some numbers can stand up, or which never can, after exactly so
 * many moves or, where `after` is null, after any number of them.
 */
export type ThingsGoal =
  | { readonly asks: "up"; readonly count: number }
  | {
      readonly asks: "comes" | "never";
      readonly among: readonly number[];
      readonly after: number | null;
      /** The one of them that answers. */
      readonly number: number;
    };

export interface ThingsScene {
  readonly mode: "things";
  readonly things: Things;
  /** Whether a tap turns things over. */
  readonly turn: boolean;
  readonly ways: readonly Told<Turned, number>[] | null;
  readonly log: number;
  readonly goal: ThingsGoal | null;
}

type Input = { readonly [member: string]: unknown };

/** Whole numbers, each once, in the order given. */
function readNumbers(
  value: unknown,
  path: string,
  errors: SceneError[],
  size: readonly [number, number],
  range: readonly [number, number],
): readonly number[] | undefined {
  const items = array(value, path, errors, ...size);
  if (items === undefined) return undefined;
  const before = errors.length;
  const numbers = new Set<number>();
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const n = integer(item, at, errors, ...range);
    if (n === undefined) continue;
    if (numbers.has(n)) errors.push({ path: at, message: "a number named once" });
    numbers.add(n);
  }
  return errors.length > before ? undefined : [...numbers];
}

function readThings(value: unknown, errors: SceneError[]): Things | undefined {
  const members = object(value, "/things", errors, ["look", "count", "turn"], ["up"]);
  if (members === undefined) return undefined;
  const at = (name: string) => pointer("/things", name);
  const look = string(members.look, at("look"), errors, looks, `one of ${looks.join(", ")}`) as
    | Look
    | undefined;
  const count = integer(members.count, at("count"), errors, minThings, maxThings);
  const most = count ?? maxThings;
  const turn = integer(members.turn, at("turn"), errors, 1, most);
  const up = readNumbers(members.up ?? [], at("up"), errors, [0, maxThings], [1, most]);
  return look === undefined || count === undefined || turn === undefined || up === undefined
    ? undefined
    : { look, count, turn, up: [...up].sort((a, b) => a - b) };
}

/** A move of things, as the scene and a widget give it: how many of those up and not up it turns. */
export function readTurned(value: unknown): Turned | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1) return undefined;
  const { turn } = value;
  if (!isObject(turn) || Object.keys(turn).length !== 2) return undefined;
  const { up, down } = turn;
  const whole = (n: unknown): n is number =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= maxThings;
  return whole(up) && whole(down) ? { up, down } : undefined;
}

/** Why the rules refuse a move told, in words, by their code. */
const stuck: Readonly<Record<string, string>> = {
  "not-so-many": "a move that turns exactly as many as the scene says",
  "not-there": "no more turned over than stand so",
};

/** The moves of a way, each of which the rules take. */
function readWay(value: unknown, path: string, errors: SceneError[], things: Things | undefined) {
  const items = array(value, path, errors, 1, maxTold);
  if (items === undefined) return undefined;
  const moves: Turned[] = [];
  for (const [i, item] of items.entries()) {
    const move = readTurned(item);
    if (move === undefined) {
      errors.push({ path: pointer(path, i), message: "a move, turn with how many up and down" });
    } else moves.push(move);
  }
  if (moves.length < items.length || things === undefined) return undefined;
  const played = along(things.up.length, moves, (up, move) => turnOver(things, up, move));
  if ("lines" in played) return { moves, lines: played.lines };
  errors.push({
    path: pointer(path, played.stuck),
    message: stuck[played.reason] ?? "a move the rules take",
  });
  return undefined;
}

/** One number among some, the only one that can stand up, or the only one that never can. */
function readAmong(
  asks: "comes" | "never",
  value: unknown,
  path: string,
  errors: SceneError[],
  things: Things | undefined,
): ThingsGoal | undefined {
  const members = object(value, path, errors, ["among"], ["after"]);
  if (members === undefined) return undefined;
  const at = pointer(path, "among");
  const range = [0, things?.count ?? maxThings] as const;
  const among = readNumbers(members.among, at, errors, [minAmong, maxAmong], range);
  const after = optional(members.after, (v) =>
    integer(v, pointer(path, "after"), errors, 1, maxTold),
  );
  if (among === undefined || after === undefined || things === undefined) return undefined;
  const can = reached(things, after);
  const [number, ...more] = among.filter((n) => can.has(n) === (asks === "comes"));
  if (number === undefined || more.length > 0) {
    const what = asks === "comes" ? "that can stand up" : "that never can stand up";
    errors.push({ path: at, message: `exactly one number ${what}` });
    return undefined;
  }
  return { asks, among, after, number };
}

function readThingsGoal(
  value: unknown,
  errors: SceneError[],
  things: Things | undefined,
  plays: boolean,
): ThingsGoal | undefined {
  const goal = readGoal(value, errors, thingsGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  if (name !== "up") return readAmong(name, given, path, errors, things);
  if (!plays) {
    errors.push({ path, message: "up only where the scene plays turn" });
    return undefined;
  }
  const count = integer(given, path, errors, 0, things?.count ?? maxThings);
  return count === undefined ? undefined : { asks: "up", count };
}

/**
 * A scene of things turned over. Beyond the schema it refuses a place, a number or more things
 * turned at a move than stand in the row, a move told that the rules refuse, and numbers among
 * which none or more than one answers.
 */
export function readThingsScene(input: Input, errors: SceneError[]): ThingsScene | undefined {
  object(input, "", errors, ["things"], ["moves", "ways", "log", "goal"]);
  const things = readThings(input.things, errors);
  const moves = readMoves(input.moves, errors, thingsMoves);
  const ways = optional(input.ways, () =>
    readWays(input, errors, (value, path) => readWay(value, path, errors, things)),
  );
  if (input.ways !== undefined && things !== undefined && things.count > maxOnWays) {
    errors.push({ path: "/things/count", message: `at most ${maxOnWays} things beside two ways` });
  }
  const plays = moves !== undefined && moves.length > 0;
  const goal = optional(input.goal, (v) => readThingsGoal(v, errors, things, plays));
  const log = readLog(input.log, errors, 0);
  return things === undefined ||
    moves === undefined ||
    ways === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "things", things, turn: plays, ways, log, goal };
}
