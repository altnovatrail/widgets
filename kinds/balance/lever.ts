// The scene of a beam at the mean of all: two groups at the ends of a beam, each at its own mean, the
// pivot at the mean of all, so that an arm is how far the group's mean lies from it; how many are in
// all, or in one of the groups, or in both where the mean of all is what is asked; and what it asks —
// how many are in a group, how many of one group there are for one of the other, the mean of all, or
// the two distances written. It stands in place of the scene's things and balances. Groups level the
// beam where a group's size times its distance is the same on both sides, whole numbers alone.
import { gcd } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";

/** The two ends of the beam: the group of the lower mean on the left. */
export const ends = ["left", "right"] as const;
export type End = (typeof ends)[number];
export const otherEnd = (end: End): End => (end === "left" ? "right" : "left");

/** The greatest mean, a percent's most, and the most in a group, or in both where the total is told. */
export const maxMean = 100;
export const maxGroup = 100;

/** The fewest in all: one in each group. */
export const minTotal = 2;

/** The most characters of a group's name, a line of its block on a phone, and of a unit. */
export const maxName = 14;
export const maxUnit = 4;

/** The fewest and the most numbers a distance is written from, one line of them on a phone. */
export const minNumbers = 2;
export const maxNumbers = 6;

/** What a scene of a beam plays. */
export const leverOperations = ["distance", "shift", "place"] as const;
export type LeverOperation = (typeof leverOperations)[number];

/** A number for each end of the beam. */
export type Both<T = number> = { readonly [end in End]: T };

/** The same worked out for either end. */
export const both = <T>(of: (end: End) => T): Both<T> => ({
  left: of("left"),
  right: of("right"),
});

/** A group: its name, its mean, and how many are in it where the scene tells it. */
export interface Group {
  readonly name: string;
  readonly mean: number;
  readonly count: number | null;
}

export interface Lever {
  readonly groups: Both<Group>;
  /** The mean of all, told or, where the scene asks it, found. */
  readonly mean: number;
  readonly meanTold: boolean;
  /** How many are in all, where the scene tells it. */
  readonly total: number | null;
  /** How far each group's mean lies from the mean of all. */
  readonly distances: Both;
  /** The groups that level the beam, in the smallest whole numbers. */
  readonly ratio: Both;
  /** The groups as they are; none where nothing says how many. */
  readonly counts: Both | null;
  /** Whether the panel tells the distances, which no move then writes. */
  readonly tells: boolean;
  readonly plays: ReadonlySet<LeverOperation>;
  /** The numbers a distance is written from, in the order shown. */
  readonly numbers: readonly number[];
  /** What is written after a mean, as "%", and after the number of a group, as "kg". */
  readonly unit: string | null;
  readonly amount: string | null;
}

/**
 * What a beam is asked: how many are in a group; how many of the other group there are for one of the
 * group named; the mean of all; or both distances, written.
 */
export type LeverGoal =
  | { readonly group: End }
  | { readonly per: End }
  | { readonly mean: true }
  | { readonly distances: true };

export const leverGoals = ["group", "per", "mean", "distances"] as const;

/** How hard a group turns the beam on its side: its size times its distance. */
export const turning = (count: number, distance: number): number => count * distance;

const isText = (value: unknown, most: number): value is string =>
  typeof value === "string" && /\S/.test(value) && [...value].length <= most;

/** A short text of the scene, in the lesson's language. */
function readText(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
): string | undefined {
  if (isText(value, most)) return value;
  errors.push({ path, message: `1 to ${most} characters, not only spaces` });
  return undefined;
}

function readGroup(value: unknown, end: End, errors: SceneError[]): Group | undefined {
  const path = `/lever/${end}`;
  const o = object(value, path, errors, ["name", "mean"], ["count"]);
  if (o === undefined) return undefined;
  const name = readText(o.name, `${path}/name`, errors, maxName);
  const mean = integer(o.mean, `${path}/mean`, errors, 0, maxMean);
  const count =
    o.count === undefined ? null : integer(o.count, `${path}/count`, errors, 1, maxGroup);
  if (name === undefined || mean === undefined || count === undefined) return undefined;
  return { name, mean, count };
}

function readPlays(value: unknown, errors: SceneError[]): ReadonlySet<LeverOperation> {
  const plays = new Set<LeverOperation>();
  if (value === undefined) return plays;
  array(value, "/lever/moves", errors, 1, leverOperations.length)?.forEach((item, i) => {
    const at = pointer("/lever/moves", i);
    const what = `one of ${leverOperations.join(", ")}`;
    const name = string(item, at, errors, leverOperations, what) as LeverOperation | undefined;
    if (name === undefined) return;
    if (plays.has(name)) errors.push({ path: at, message: "a move named twice" });
    plays.add(name);
  });
  return plays;
}

function readNumbers(value: unknown, errors: SceneError[]): number[] {
  const numbers: number[] = [];
  if (value === undefined) return numbers;
  array(value, "/lever/numbers", errors, minNumbers, maxNumbers)?.forEach((item, i) => {
    const at = pointer("/lever/numbers", i);
    const n = integer(item, at, errors, 1, maxMean);
    if (n === undefined) return;
    if (numbers.includes(n)) errors.push({ path: at, message: "a number once" });
    else numbers.push(n);
  });
  return numbers;
}

/** What is told of how many there are: in all, in each group, and the mean of all. */
interface Told {
  readonly groups: Both<Group>;
  readonly total: number | null;
  readonly mean: number | null;
}

type Balanced = Pick<Lever, "mean" | "distances" | "ratio" | "counts">;

const refused = (errors: SceneError[], path: string, message: string): undefined => {
  errors.push({ path, message });
  return undefined;
};

/** The mean of all of two groups whose sizes are told. */
function meanOf({ groups: { left, right } }: Told, errors: SceneError[]): number | undefined {
  const [l, r] = [left.count as number, right.count as number];
  const sum = l * left.mean + r * right.mean;
  return sum % (l + r) === 0
    ? sum / (l + r)
    : refused(errors, "/lever", "groups whose mean of all is a whole number");
}

/** The groups as they are, from the smallest that level the beam and what is told. */
function countsOf(told: Told, ratio: Both, errors: SceneError[]): Both | null | undefined {
  const { groups, total } = told;
  const all = ratio.left + ratio.right;
  const named = ends.filter((end) => groups[end].count !== null);
  const [end] = named;
  if (total === null && end === undefined) return null;
  const size = total ?? (groups[end as End].count as number);
  const part = total === null ? ratio[end as End] : all;
  if (size % part !== 0) {
    const path = total === null ? `/lever/${end}/count` : "/lever/total";
    return refused(errors, path, "groups that level the beam in whole numbers");
  }
  const counts = both((side) => (ratio[side] * size) / part);
  return ends.every((side) => counts[side] <= maxGroup)
    ? counts
    : refused(errors, `/lever/${end}/count`, `a group of at most ${maxGroup} beside it`);
}

/** The mean of all, the distances and the groups, or undefined with the error that says why not. */
function balanced(told: Told, errors: SceneError[]): Balanced | undefined {
  const { left, right } = told.groups;
  if (left.mean >= right.mean) {
    return refused(errors, "/lever/right/mean", "a mean above the left group's");
  }
  const mean = told.mean ?? meanOf(told, errors);
  if (mean === undefined) return undefined;
  if (mean <= left.mean || mean >= right.mean) {
    return refused(errors, "/lever/mean", "a mean of all between the two groups'");
  }
  const distances = { left: mean - left.mean, right: right.mean - mean };
  const shared = gcd(distances.left, distances.right);
  const ratio = { left: distances.right / shared, right: distances.left / shared };
  const counts = countsOf(told, ratio, errors);
  return counts === undefined ? undefined : { mean, distances, ratio, counts };
}

/** What is told too much or too little of: one of four ways to tell how many there are. */
function refusedTold({ groups, total, mean }: Told): SceneError | undefined {
  const named = ends.filter((end) => groups[end].count !== null).length;
  if (total !== null && named > 0) {
    return { path: "/lever/total", message: "how many in all, or in a group, not both" };
  }
  if (mean !== null && named === 2) {
    return { path: "/lever/mean", message: "no mean of all where both groups are told" };
  }
  return mean === null && named < 2
    ? { path: "/lever", message: 'the member "mean", or how many are in both groups' }
    : undefined;
}

/** Why what the scene plays does not stand on what it tells; undefined where it does. */
function refusedPlays(
  { total, mean }: Told,
  plays: ReadonlySet<LeverOperation>,
  counted: boolean,
  tells: boolean,
  given: boolean,
): SceneError | undefined {
  const at = "/lever/moves";
  if ((mean === null) !== plays.has("place")) {
    return { path: at, message: "place where the mean of all is not told, and only there" };
  }
  if (plays.has("shift") && (mean === null || (total === null && !counted))) {
    return { path: at, message: "shift only where how many in all, or in one group, is told" };
  }
  if (tells && mean === null) {
    return { path: "/lever/distances", message: "no distances where the mean of all is asked" };
  }
  if (plays.has("distance") && (mean === null || tells)) {
    return { path: at, message: "distance only where the mean is told and the distances are not" };
  }
  if (plays.has("distance") !== given) {
    return { path: "/lever", message: "numbers beside the move distance, and only beside it" };
  }
  return undefined;
}

/** The beam, or undefined with the errors that say why. */
export function readLever(value: unknown, errors: SceneError[]): Lever | undefined {
  const before = errors.length;
  const optional = ["mean", "total", "distances", "moves", "numbers", "unit", "amount"];
  const o = object(value, "/lever", errors, [...ends], optional);
  if (o === undefined) return undefined;
  const [left, right] = [
    readGroup(o.left, "left", errors),
    readGroup(o.right, "right", errors),
  ] as const;
  const mean = o.mean === undefined ? null : integer(o.mean, "/lever/mean", errors, 0, maxMean);
  const total =
    o.total === undefined ? null : integer(o.total, "/lever/total", errors, minTotal, maxGroup);
  if (o.distances !== undefined && typeof o.distances !== "boolean") {
    errors.push({ path: "/lever/distances", message: "true or false" });
  }
  const tells = o.distances === true;
  const plays = readPlays(o.moves, errors);
  const numbers = readNumbers(o.numbers, errors);
  const after = (name: "unit" | "amount") =>
    o[name] === undefined ? null : (readText(o[name], `/lever/${name}`, errors, maxUnit) ?? null);
  const [unit, amount] = [after("unit"), after("amount")];
  if (errors.length > before) return undefined;
  const told = { groups: { left, right }, mean, total } as Told;
  const counted = ends.some((end) => told.groups[end].count !== null);
  const why =
    refusedTold(told) ?? refusedPlays(told, plays, counted, tells, o.numbers !== undefined);
  if (why !== undefined) errors.push(why);
  const found = why === undefined ? balanced(told, errors) : undefined;
  if (found === undefined) return undefined;
  const { groups } = told;
  const meanTold = mean !== null;
  const lever = { groups, ...found, meanTold, total: told.total, tells, plays, numbers };
  if (startOfLever(lever) === undefined) {
    const at = meanTold ? "/lever/total" : "/lever";
    return refused(errors, at, "groups that are not alike: alike, they level the beam at once");
  }
  if (plays.has("distance") && !ends.every((end) => numbers.includes(found.distances[end]))) {
    return refused(errors, "/lever/numbers", "numbers that hold both distances");
  }
  return { ...lever, unit, amount };
}

/** Where a beam stands at first: its groups as the learner moves them, and its pivot. */
export interface LeverStart {
  readonly groups: Both | null;
  readonly mean: number;
}

/**
 * The groups as alike as can be and the pivot in the middle of the beam, as one who reckons the two
 * groups alike would have them; of two such the one that does not level the beam, and undefined
 * where there is no other. Beside one group told the other is empty.
 */
export function startOfLever(
  l: Pick<Lever, "groups" | "mean" | "total" | "counts" | "plays">,
): LeverStart | undefined {
  const { left, right } = l.groups;
  const halves = (sum: number) => [Math.ceil(sum / 2), Math.floor(sum / 2)];
  if (l.plays.has("place")) {
    const mean = halves(left.mean + right.mean).find((n) => n !== l.mean);
    const inside = mean !== undefined && mean > left.mean && mean < right.mean;
    return inside ? { groups: l.counts, mean } : undefined;
  }
  if (!l.plays.has("shift")) return { groups: l.counts, mean: l.mean };
  if (l.total === null) return { groups: both((end) => l.groups[end].count ?? 0), mean: l.mean };
  const total = l.total;
  const first = halves(total).find((n) => n !== l.counts?.left);
  return first === undefined
    ? undefined
    : { groups: { left: first, right: total - first }, mean: l.mean };
}

/** Why a goal does not stand on a beam that reads; undefined where it does. */
function refusedGoal(goal: LeverGoal, l: Lever): string | undefined {
  if ("distances" in goal) {
    return l.plays.has("distance") ? undefined : "the move distance, which writes them";
  }
  if ("mean" in goal) return l.meanTold ? "a mean of all that is not told" : undefined;
  if (!l.meanTold) return "a mean of all that is told";
  if ("group" in goal) {
    return l.counts === null || l.groups[goal.group].count !== null
      ? "a group whose size is not told, beside how many in all or in the other"
      : undefined;
  }
  return l.ratio[goal.per] === 1 ? undefined : "so many whole ones for one of the group named";
}

/** The goal of a scene of a beam; null where it gives none, or one that fails to read. */
export function readLeverGoal(
  value: unknown,
  errors: SceneError[],
  lever: Lever | undefined,
): LeverGoal | null {
  if (value === undefined) return null;
  const named = leverGoals.find((goal) => isObject(value) && Object.hasOwn(value, goal));
  if (named === undefined) {
    errors.push({ path: "/goal", message: `a goal ${leverGoals.join(", ")}: the beam's own` });
    return null;
  }
  const o = object(value, "/goal", errors, [named]);
  if (o === undefined) return null;
  const at = `/goal/${named}`;
  const before = errors.length;
  if (named === "group" || named === "per") string(o[named], at, errors, ends, "left or right");
  else if (o[named] !== true) errors.push({ path: at, message: "true" });
  if (errors.length > before || lever === undefined) return null;
  const goal = { [named]: o[named] } as unknown as LeverGoal;
  const why = refusedGoal(goal, lever);
  if (why === undefined) return goal;
  errors.push({ path: at, message: why });
  return null;
}
