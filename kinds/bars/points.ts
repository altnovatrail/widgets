// The mode of points of bars: heads of two kinds, each kind bringing points or taking some away, all
// of them of the first kind at the start, as one supposes that every throw was a hit. A learner's
// tap on a head makes it one of the other kind, swap, and a tap there gives it back, and the points
// of all the heads together change with it; heads of a third kind may stand beside them, as many as
// the statement tells, and never change. No points fall below zero on the way. A learner taps an
// option too, choose. In place of the total a scene may tell by how many the points of one of the
// two kinds pass the other's, apart. The goal, count, asks how many heads are of a kind once all of
// them make the number told, worked out from the scene, whatever a move reaches: a state meets it
// where the option chosen is that number, or, with none chosen, where so many heads are swapped as
// make it.
// Where the heads are covered no one tells which is which, and none is swapped.
import {
  array,
  integer,
  isObject,
  type Members,
  object,
  pointer,
  string,
} from "../../cores/json.js";
import type { Ask, Json, Played, Read, SceneError } from "../../cores/kind.js";
import { maxIdLength } from "../line/things.js";
import { groupPattern, type Option, readLabel, readOptions } from "./scene.js";

/** The fewest heads and the most, and the most points one brings or, below 0, takes away. */
export const minHeads = 2;
export const mostHeads = 24;
export const maxWorth = 9;
/** The greatest number the heads make together. */
export const maxPoints = mostHeads * maxWorth;

/**
 * The longest name of a kind and of what is counted, in characters: a phone writes the first on one
 * line with what a head of it brings, the second beside the points now and the total.
 */
export const maxKindLabel = 16;
export const maxCounted = 12;

/** The words the other parts of the mode begin with, which no kind of heads is named by. */
export const reservedKinds = ["option", "head", "sum", "total"] as const;

/** A kind of heads: its name, and the points one brings, below 0 those it takes away. */
export interface HeadKind {
  readonly id: string;
  readonly label: string;
  readonly worth: number;
}

/** By how many the points of the heads of one of the first two kinds pass the other's. */
export interface Apart {
  readonly of: 0 | 1;
  readonly by: number;
}

/**
 * A scene of points as the kind reads it: `free` the heads of the first two kinds, whose split the
 * learner changes or finds; `kept` the third kind, with its heads. `answer` is the number its goal
 * asks, `needed` how many heads of the second kind make the number told, `answering` the option
 * whose ID is the answer; null each with no goal, and the option with none.
 */
export interface PointsScene {
  readonly kinds: readonly [HeadKind, HeadKind];
  readonly kept: (HeadKind & { readonly count: number }) | null;
  readonly free: number;
  readonly covered: boolean;
  readonly label: string | null;
  readonly sum: boolean;
  readonly total: number | null;
  readonly apart: Apart | null;
  readonly options: readonly Option[] | null;
  readonly swap: boolean;
  readonly goal: { readonly asks: "count"; readonly of: string } | null;
  readonly needed: number | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** How many heads are swapped, on a scene that plays swap; the option chosen, or null. */
export type PointsState = {
  readonly swapped?: number;
  readonly chosen?: string | null;
};

/** Heads of the first kind made the second's, or, below 0, given back; a tap on an option. */
export type PointsMove =
  { readonly swap: { readonly count: number } } | { readonly choose: string };

const refuse = (reason: string): Played<PointsState> => ({ ok: false, reason });

/** The points of every head with so many swapped. */
export const pointsAt = ({ kinds, kept, free }: Kinds, swapped: number): number =>
  kinds[0].worth * (free - swapped) +
  kinds[1].worth * swapped +
  (kept === null ? 0 : kept.worth * kept.count);

/** The points of the heads of each of the first two kinds, with so many swapped. */
export const pointsOfKinds = ({ kinds, free }: Kinds, swapped: number): [number, number] => [
  kinds[0].worth * (free - swapped),
  kinds[1].worth * swapped,
];

/** The most heads that may be swapped before the points fall below zero. */
export function mostSwapped(scene: Kinds): number {
  let most = 0;
  while (most < scene.free && pointsAt(scene, most + 1) >= 0) most += 1;
  return most;
}

/** How many heads a state holds swapped; what no move reaches counts as none. */
export function swappedOf(scene: PointsScene, state: PointsState): number {
  const value: unknown = isObject(state) ? state.swapped : undefined;
  return scene.swap &&
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= mostSwapped(scene)
    ? value
    : 0;
}

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function pointsChosen(scene: PointsScene, state: PointsState): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (scene: PointsScene, swapped: number, chosen: string | null): PointsState => ({
  ...(scene.swap ? { swapped } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

function swap(scene: PointsScene, state: PointsState, value: unknown): Played<PointsState> {
  if (!scene.swap) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 1) return refuse("not-a-move");
  const { count } = value;
  if (
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count === 0 ||
    Math.abs(count) > mostHeads
  ) {
    return refuse("not-a-move");
  }
  const next = swappedOf(scene, state) + count;
  if (next < 0) return refuse("none-swapped");
  if (next > scene.free) return refuse("no-heads");
  if (next > mostSwapped(scene)) return refuse("below-zero");
  return { ok: true, state: stateOf(scene, next, pointsChosen(scene, state)) };
}

/** Plays a move on a scene of points. */
export function playPoints(
  scene: PointsScene,
  state: PointsState,
  move: PointsMove,
): Played<PointsState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "swap")) return swap(scene, state, m.swap);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const id = m.choose;
  if (scene.options === null) return refuse("op-not-in-scene");
  if (typeof id !== "string") return refuse("not-a-move");
  if (!scene.options.some((option) => option.id === id)) return refuse("no-option");
  const chosen = pointsChosen(scene, state) === id ? null : id;
  return { ok: true, state: stateOf(scene, swappedOf(scene, state), chosen) };
}

/** One head swapped, one given back, and each option. */
export const pointsMoves = (scene: PointsScene): readonly PointsMove[] => [
  ...(scene.swap ? [{ swap: { count: 1 } }, { swap: { count: -1 } }] : []),
  ...(scene.options ?? []).map((option): PointsMove => ({ choose: option.id })),
];

export const pointsStart = (scene: PointsScene): PointsState => stateOf(scene, 0, null);

export function pointsMeet(scene: PointsScene, state: PointsState): boolean {
  if (scene.goal === null) return false;
  const chosen = pointsChosen(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  return scene.swap && swappedOf(scene, state) === scene.needed;
}

/** The points with every head of the first kind, how far off they are, and what one swap changes. */
function supposing(scene: PointsScene) {
  const { total, apart, kinds } = scene;
  const [first, second] = kinds;
  if (apart === null) {
    const supposed = pointsAt(scene, 0);
    const off = Math.abs((total ?? 0) - supposed);
    return { supposed, off, swap: Math.abs(second.worth - first.worth) };
  }
  // Apart, a swap takes from the points of one kind and adds to the other's.
  const [supposed] = pointsOfKinds(scene, 0);
  const off = supposed + (apart.of === 0 ? -apart.by : apart.by);
  return { supposed, off, swap: first.worth + second.worth };
}

/**
 * The goal's key, a number, and what shows it: the points with every head of the first kind, how far
 * they are from the number told, what one swap changes, and so many heads of each kind.
 */
export function pointsAsk(scene: PointsScene): Ask<PointsState> {
  const { answer, needed, kinds, kept, free } = scene;
  if (answer === null || needed === null) return { key: "fewest" };
  const witness: { readonly [member: string]: Json } = {
    ...supposing(scene),
    heads: {
      [kinds[0].id]: free - needed,
      [kinds[1].id]: needed,
      ...(kept === null ? {} : { [kept.id]: kept.count }),
    },
  };
  return { key: "value", value: answer, witness };
}

const at = "/points";

/** The kinds of a scene and how many heads are of the first two. */
type Kinds = Pick<PointsScene, "kinds" | "kept" | "free">;

/** A kind's own members, those before it told apart by their IDs. */
function readKind(
  members: Members,
  path: string,
  errors: SceneError[],
  others: readonly HeadKind[],
): HeadKind {
  const { id } = members;
  if (
    typeof id !== "string" ||
    id.length > maxIdLength ||
    !groupPattern.test(id) ||
    (reservedKinds as readonly string[]).includes(id)
  ) {
    errors.push({
      path: pointer(path, "id"),
      message: `a kind's ID: 1 to ${maxIdLength} small letters and digits from a letter, and no word of a part`,
    });
  } else if (others.some((other) => other.id === id)) {
    errors.push({ path: pointer(path, "id"), message: "a kind's ID of its own" });
  }
  const label = readLabel(members.label, pointer(path, "label"), errors, maxKindLabel);
  const worth = integer(members.worth, pointer(path, "worth"), errors, -maxWorth, maxWorth);
  return { id: id as string, label: label ?? "", worth: worth ?? 0 };
}

const kindMembers = ["id", "label", "worth"];

/** The two kinds whose heads change into each other, and the third with a number of its own. */
function readKinds(points: Members, heads: number, errors: SceneError[]): Kinds | undefined {
  const path = pointer(at, "kinds");
  const before = errors.length;
  const kinds: HeadKind[] = [];
  for (const [i, item] of (array(points.kinds, path, errors, 2, 2) ?? []).entries()) {
    const members = object(item, pointer(path, i), errors, kindMembers);
    if (members !== undefined) kinds.push(readKind(members, pointer(path, i), errors, kinds));
  }
  let kept: PointsScene["kept"] = null;
  if (points.kept !== undefined) {
    const own = pointer(at, "kept");
    const members = object(points.kept, own, errors, [...kindMembers, "count"]);
    if (members !== undefined) {
      const most = mostHeads - minHeads;
      const count = integer(members.count, pointer(own, "count"), errors, 1, most) ?? 0;
      if (count > heads - minHeads) {
        const message = `${minHeads} heads at least of the first two kinds`;
        errors.push({ path: pointer(own, "count"), message });
      }
      kept = { ...readKind(members, own, errors, kinds), count };
    }
  }
  if (errors.length > before) return undefined;
  const [first, second] = kinds as [HeadKind, HeadKind];
  if (first.worth === second.worth) {
    errors.push({ path, message: "two kinds of heads that bring different points" });
    return undefined;
  }
  const read: Kinds = { kinds: [first, second], kept, free: heads - (kept?.count ?? 0) };
  if (pointsAt(read, 0) < 0) {
    errors.push({ path, message: "no points below zero with every head of the first kind" });
    return undefined;
  }
  return read;
}

/** The number a scene tells: the total of all the heads, or by how many one kind's points pass. */
type Told = Pick<PointsScene, "total" | "apart">;

/** How many heads of the second kind make the number told, one at least of each kind; or undefined. */
export function neededFor(read: Kinds, { total, apart }: Told): number | undefined {
  for (let swapped = 1; swapped < read.free; swapped++) {
    if (apart === null) {
      if (pointsAt(read, swapped) === total) return swapped;
      continue;
    }
    const points = pointsOfKinds(read, swapped);
    if (points[apart.of] - points[apart.of === 0 ? 1 : 0] === apart.by) return swapped;
  }
  return undefined;
}

/** The fact told in place of the total: whose points pass the other's, and by how many. */
function readApart(
  value: unknown,
  read: Kinds | undefined,
  total: unknown,
  errors: SceneError[],
): Apart | null {
  if (value === undefined) return null;
  const path = pointer(at, "apart");
  if (total !== undefined) errors.push({ path, message: "the total or this, not both" });
  const members = object(value, path, errors, ["of", "by"]);
  if (members === undefined || read === undefined) return null;
  const ids = read.kinds.map(({ id }) => id);
  const of = string(members.of, pointer(path, "of"), errors, ids, "one of the first two kinds");
  const by = integer(members.by, pointer(path, "by"), errors, 1, maxPoints);
  if (read.kinds.some(({ worth }) => worth < 0)) {
    errors.push({ path, message: "two kinds of which neither takes points away" });
  }
  return of === undefined || by === undefined ? null : { of: of === ids[0] ? 0 : 1, by };
}

const flag = (value: unknown, path: string, errors: SceneError[]): boolean => {
  if (value !== undefined && typeof value !== "boolean") {
    errors.push({ path, message: "true or false" });
  }
  return value === true;
};

function readSwap(value: unknown, covered: boolean, errors: SceneError[]): boolean {
  if (value === undefined) return false;
  const path = "/operations";
  const members = object(value, path, errors, [], ["swap"]);
  if (members?.swap === undefined) return false;
  object(members.swap, pointer(path, "swap"), errors, []);
  if (covered) errors.push({ path: pointer(path, "swap"), message: "heads that are not covered" });
  return true;
}

/** The kind the goal counts, of the two whose number no one tells. */
function readGoal(
  value: unknown,
  read: Kinds | undefined,
  errors: SceneError[],
): PointsScene["goal"] {
  if (value === undefined) return null;
  const path = pointer("/goal", "count");
  const members = object(value, "/goal", errors, ["count"]);
  const count = members && object(members.count, path, errors, ["of"]);
  if (count === undefined || read === undefined) return null;
  const ids = read.kinds.map(({ id }) => id);
  const of = string(count.of, pointer(path, "of"), errors, ids, "one of the first two kinds");
  return of === undefined ? null : { asks: "count", of };
}

/**
 * A scene of points read, or every error it names: of its form, or of its numbers — points below
 * zero, a total, or points of one kind past the other's, that heads of both kinds do not make,
 * options none of which is the answer.
 */
export function readPoints(input: unknown): Read<PointsScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["points"], ["operations", "goal"]);
  const members =
    root &&
    object(
      root.points,
      at,
      errors,
      ["heads", "kinds"],
      ["kept", "covered", "label", "sum", "total", "apart", "options"],
    );
  if (root === undefined || members === undefined) return { ok: false, errors };
  const heads = integer(members.heads, pointer(at, "heads"), errors, minHeads, mostHeads);
  const read = readKinds(members, heads ?? mostHeads, errors);
  const covered = flag(members.covered, pointer(at, "covered"), errors);
  const sum = flag(members.sum, pointer(at, "sum"), errors);
  if (sum && covered) {
    errors.push({ path: pointer(at, "sum"), message: "heads that are not covered" });
  }
  const label =
    members.label === undefined
      ? null
      : (readLabel(members.label, pointer(at, "label"), errors, maxCounted) ?? null);
  const total =
    members.total === undefined
      ? null
      : (integer(members.total, pointer(at, "total"), errors, 1, maxPoints) ?? null);
  const apart = readApart(members.apart, read, members.total, errors);
  if (members.apart !== undefined && members.label !== undefined) {
    errors.push({
      path: pointer(at, "label"),
      message: "a name of what is counted in all, not apart",
    });
  }
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const swap = readSwap(root.operations, covered, errors);
  const goal = readGoal(root.goal, read, errors);
  if (root.goal !== undefined && members.total === undefined && members.apart === undefined) {
    errors.push({ path: at, message: 'the member "total" beside a goal' });
  }
  const told = total !== null || apart !== null;
  const needed =
    goal === null || !told || read === undefined ? null : neededFor(read, { total, apart });
  if (needed === undefined) {
    const message = "a number that heads of both kinds make, one of each at least";
    errors.push({ path: pointer(at, apart === null ? "total" : "apart"), message });
  }
  if (errors.length > 0 || read === undefined) return { ok: false, errors };
  const answer =
    goal === null || needed == null
      ? null
      : goal.of === read.kinds[1].id
        ? needed
        : read.free - needed;
  const answering =
    answer === null ? null : (options?.find((o) => o.id === String(answer))?.id ?? null);
  if (answer !== null && options !== null && answering === null) {
    const message = "an option whose ID is the answer in figures";
    return { ok: false, errors: [{ path: pointer(at, "options"), message }] };
  }
  const scene: PointsScene = {
    ...read,
    covered,
    label,
    sum,
    total,
    apart,
    options,
    swap,
    goal,
    needed: needed ?? null,
    answer,
    answering,
  };
  return { ok: true, scene };
}
