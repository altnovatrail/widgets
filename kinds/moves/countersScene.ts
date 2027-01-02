// A scene of beads of three colours as moves reads it: the colours with their beads, how many of the
// third come for the two that go, whether the gaps between the colours and their rests stand under
// them, and at most one goal — one colour alone, any or the one named or which one it can be; so
// many beads of each; or the rests of the gaps written —; or two ways told side by side.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Color, colors } from "../line/things.js";
import { alones, type Counters, type Counts, change, type Gift, gifts } from "./counters.js";
import {
  along,
  maxTold,
  optional,
  readFlag,
  readGoal,
  readLog,
  readMoves,
  readWays,
  type Told,
} from "./reading.js";

/** How many colours there are, and the most beads in all. */
export const threeColors = 3;
export const maxBeads = 20;

/** What a tap plays on beads, and their goals. */
export const countersMoves = ["change", "rest"] as const;
export type CountersMove = (typeof countersMoves)[number];
export const countersGoals = ["alone", "beads", "rests"] as const;

/** The word of the goal `alone` that asks which colour it can be. */
export const WHICH = "which";

/** The two colours a move takes a bead of. */
export type Changed = readonly [Color, Color];

/** A rest written under a gap, by the gap's place, from 1. */
export type Rest = { readonly gap: number; readonly is: number };

/**
 * One colour alone, the one of a place or, null, any; which colour can be alone; so many beads of
 * each colour; or the rest of each gap written as it is.
 */
export type CountersGoal =
  | { readonly asks: "alone"; readonly color: number | null }
  | { readonly asks: "which"; readonly can: ReturnType<typeof alones> }
  | { readonly asks: "beads"; readonly counts: Counts }
  | { readonly asks: "rests" };

export interface CountersScene {
  readonly mode: "counters";
  readonly counters: Counters;
  /** Whether the gaps stand under the beads, and under them their rests. */
  readonly gaps: boolean;
  readonly rests: boolean;
  readonly moves: readonly CountersMove[];
  readonly ways: readonly Told<Changed, Counts>[] | null;
  readonly log: number;
  readonly goal: CountersGoal | null;
}

type Input = { readonly [member: string]: unknown };

/** The beads of a scene at first. */
export const countsAt = ({ colors: all }: Counters): Counts => all.map(({ count }) => count);

/** The place of a colour among the scene's; −1 for one it has not. */
export const placeOf = ({ colors: all }: Counters, color: unknown): number =>
  all.findIndex((one) => one.color === color);

/** A move of beads, as the scene and a widget give it: the two colours that go. */
export function readChanged(value: unknown): Changed | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1) return undefined;
  const two = value.change;
  if (!Array.isArray(two) || two.length !== 2) return undefined;
  const known = (color: unknown): color is Color => colors.some((one) => one === color);
  const [a, b]: unknown[] = two;
  return known(a) && known(b) ? [a, b] : undefined;
}

/** The beads after the two colours named go, or why they do not: no-color, one the scene has not. */
export function changeBeads(counters: Counters, counts: Counts, [a, b]: Changed): Counts | string {
  const [from, other] = [placeOf(counters, a), placeOf(counters, b)];
  return from < 0 || other < 0 ? "no-color" : change(counts, [from, other], counters.gives);
}

function readCounters(
  value: unknown,
  errors: SceneError[],
): (Pick<CountersScene, "gaps" | "rests"> & { readonly counters: Counters }) | undefined {
  const path = "/counters";
  const members = object(value, path, errors, ["colors"], ["gives", "gaps", "rests"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const at = pointer(path, "colors");
  const items = array(members.colors, at, errors, threeColors, threeColors) ?? [];
  const all: { color: Color; count: number }[] = [];
  for (const [i, item] of items.entries()) {
    const own = pointer(at, i);
    const one = object(item, own, errors, ["color", "count"]);
    if (one === undefined) continue;
    const named = `one of ${colors.join(", ")}`;
    const color = string(one.color, pointer(own, "color"), errors, colors, named);
    const count = integer(one.count, pointer(own, "count"), errors, 0, maxBeads);
    if (color === undefined || count === undefined) continue;
    if (all.some((other) => other.color === color)) {
      errors.push({ path: pointer(own, "color"), message: "a colour of its own" });
    }
    all.push({ color: color as Color, count });
  }
  const gives = integer(
    members.gives ?? 2,
    pointer(path, "gives"),
    errors,
    gifts[0],
    gifts.at(-1) as number,
  );
  const shows = readFlag(members.gaps, pointer(path, "gaps"), errors);
  const rests = readFlag(members.rests, pointer(path, "rests"), errors);
  const beads = all.reduce((sum, { count }) => sum + count, 0);
  if (errors.length > before || gives === undefined) return undefined;
  if (beads > maxBeads) errors.push({ path: at, message: `at most ${maxBeads} beads in all` });
  if (all.filter(({ count }) => count > 0).length < 2) {
    errors.push({ path: at, message: "beads of two colours or of three" });
  }
  if (rests && !shows) {
    errors.push({ path: pointer(path, "rests"), message: "rests only under the gaps" });
  }
  return errors.length > before
    ? undefined
    : { counters: { colors: all, gives: gives as Gift }, gaps: shows, rests };
}

/** Why a move told takes no beads, in words, by the code of the rules. */
const stuck: Readonly<Record<string, string>> = {
  "no-color": "colours of the scene",
  "same-color": "two colours",
  "none-left": "two colours that each have a bead",
};

function readWay(
  value: unknown,
  path: string,
  errors: SceneError[],
  counters: Counters | undefined,
): Pick<Told<Changed, Counts>, "moves" | "lines"> | undefined {
  const items = array(value, path, errors, 1, maxTold);
  if (items === undefined) return undefined;
  const moves = items.flatMap((item, i) => {
    const two = readChanged(item);
    if (two !== undefined) return [two];
    errors.push({ path: pointer(path, i), message: "a move, change with two colours" });
    return [];
  });
  if (moves.length < items.length || counters === undefined) return undefined;
  const played = along(countsAt(counters), moves, (counts, two) =>
    changeBeads(counters, counts, two),
  );
  if ("lines" in played) return { moves, lines: played.lines };
  const message = stuck[played.reason] as string;
  errors.push({ path: pointer(path, played.stuck), message });
  return undefined;
}

/** The goal `alone`: true, a colour of the scene, or `which`, where some colour can be alone. */
function readAlone(
  given: unknown,
  path: string,
  errors: SceneError[],
  counters: Counters | undefined,
): CountersGoal | undefined {
  if (given === true) return { asks: "alone", color: null };
  if (counters === undefined) return undefined;
  if (given === WHICH) {
    const can = alones(countsAt(counters), counters.gives);
    if (can.size > 0) return { asks: "which", can };
    errors.push({ path, message: "which only where some colour can be alone" });
    return undefined;
  }
  const color = placeOf(counters, given);
  if (color >= 0) return { asks: "alone", color };
  errors.push({ path, message: `true, a colour of the scene or ${WHICH}` });
  return undefined;
}

/** The goal `beads`: how many of each colour, none of one left out. */
function readBeads(
  given: unknown,
  path: string,
  errors: SceneError[],
  counters: Counters | undefined,
): CountersGoal | undefined {
  if (counters === undefined) return undefined;
  const names = counters.colors.map(({ color }) => color);
  const members = object(given, path, errors, [], names);
  if (members === undefined) return undefined;
  const counts = names.map((color) =>
    integer(members[color] ?? 0, pointer(path, color), errors, 0, maxBeads),
  );
  const read = counts.filter((n) => n !== undefined);
  return read.length < counts.length ? undefined : { asks: "beads", counts: read };
}

function readCountersGoal(
  value: unknown,
  errors: SceneError[],
  counters: Counters | undefined,
  moves: readonly CountersMove[],
): CountersGoal | undefined {
  const goal = readGoal(value, errors, countersGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  const plays = name === "rests" ? "rest" : "change";
  if (!moves.includes(plays) && given !== WHICH) {
    errors.push({ path, message: `${name} only where the scene plays ${plays}` });
    return undefined;
  }
  if (name === "alone") return readAlone(given, path, errors, counters);
  if (name === "beads") return readBeads(given, path, errors, counters);
  if (given === true) return { asks: "rests" };
  errors.push({ path, message: "true" });
  return undefined;
}

/**
 * A scene of beads. Beyond the schema it refuses a colour twice, more than twenty beads or beads of
 * one colour alone, rests to write beside changes that give one bead — the boards of both would pass
 * the kind's limit —, a move told that takes a colour with no bead, and the question which colour
 * can be alone where none can.
 */
export function readCountersScene(input: Input, errors: SceneError[]): CountersScene | undefined {
  object(input, "", errors, ["counters"], ["moves", "ways", "log", "goal"]);
  const laid = readCounters(input.counters, errors);
  const moves = readMoves(input.moves, errors, countersMoves);
  const ways = optional(input.ways, () =>
    readWays(input, errors, (value, path) => readWay(value, path, errors, laid?.counters)),
  );
  const goal = optional(input.goal, (v) =>
    readCountersGoal(v, errors, laid?.counters, moves ?? []),
  );
  const log = readLog(input.log, errors, 0);
  if (moves?.includes("rest") === true && laid !== undefined) {
    if (!laid.rests) errors.push({ path: "/moves", message: "rest only where the rests stand" });
    if (moves.includes("change") && laid.counters.gives === 1) {
      errors.push({ path: "/moves", message: "rest beside change only where two beads come" });
    }
  }
  return laid === undefined ||
    moves === undefined ||
    ways === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "counters", ...laid, moves, ways, log, goal };
}
