// The rules of a beam at the mean of all: a distance written from the numbers, as the learner writes
// it, right or wrong; one or more moved from a group to the other where the total is told, or added to
// the group that is not told, or a group set at once, as a lesson's fork sets it; and the pivot put
// elsewhere, where the mean of all is asked. The beam turns by the groups, each times its true
// distance, never by what is written. A state holds a member for what its scene plays, so that one
// position is one JSON.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import {
  type Both,
  both,
  type End,
  ends,
  type Lever,
  type LeverGoal,
  type LeverStart,
  maxGroup,
  otherEnd,
  startOfLever,
  turning,
} from "./lever.js";
import type { Scene } from "./scene.js";

/** A scene of a beam. */
export type LeverScene = Scene & { readonly lever: Lever };

export const isLever = (scene: Pick<Scene, "lever">): scene is LeverScene => scene.lever !== null;

/** The distances written, null where none is; the groups; and where the pivot stands. */
export type LeverState = {
  readonly distances?: Both<number | null>;
  readonly groups?: Both;
  readonly pivot?: number;
};

/**
 * A distance written beside a group, the same number again taken back; a group grown or shrunk by
 * so many, the other by as many less where the total is told, or set to a number; the pivot put at a
 * mean.
 */
export type LeverMove =
  | { readonly distance: { readonly group: End; readonly number: number } }
  | {
      readonly shift:
        | { readonly group: End; readonly by: number }
        | { readonly group: End; readonly to: number };
    }
  | { readonly place: number };

/** What a state says, whatever its scene plays: no group where nothing says how many. */
export interface LeverStanding {
  readonly distances: Both<number | null>;
  readonly groups: Both | null;
  readonly pivot: number;
}

const NONE: Both<null> = { left: null, right: null };

const first = (l: Lever): LeverStart => startOfLever(l) as LeverStart;

/** The groups a state holds, where they are groups the scene's moves come to. */
function groupsIn(l: Lever, given: unknown): Both | undefined {
  if (!isObject(given)) return undefined;
  const { left, right } = given;
  const isCount = (n: unknown): n is number =>
    Number.isInteger(n) && (n as number) >= 0 && (n as number) <= maxGroup;
  if (!isCount(left) || !isCount(right)) return undefined;
  const fits =
    l.total === null
      ? ends.every((end) => [null, { left, right }[end]].includes(l.groups[end].count))
      : left + right === l.total;
  return fits ? { left, right } : undefined;
}

/** What a state says; from outside, what no move of the scene comes to is as the scene begins. */
export function leverStanding({ lever: l }: LeverScene, state: unknown): LeverStanding {
  const start = first(l);
  const given = isObject(state) ? state : {};
  const written = l.plays.has("distance") && isObject(given.distances) ? given.distances : NONE;
  const { pivot } = given;
  const inside =
    l.plays.has("place") &&
    Number.isInteger(pivot) &&
    (pivot as number) > l.groups.left.mean &&
    (pivot as number) < l.groups.right.mean;
  return {
    distances: both((end) => l.numbers.find((n) => n === written[end]) ?? null),
    groups: (l.plays.has("shift") ? groupsIn(l, given.groups) : undefined) ?? start.groups,
    pivot: inside ? (pivot as number) : start.mean,
  };
}

/** A state of the scene, with a member for what it plays. */
function stateOf({ plays }: Lever, { distances, groups, pivot }: LeverStanding): LeverState {
  return {
    ...(plays.has("distance") ? { distances } : {}),
    ...(plays.has("shift") && groups !== null ? { groups } : {}),
    ...(plays.has("place") ? { pivot } : {}),
  };
}

export const leverStart = (scene: LeverScene): LeverState =>
  stateOf(scene.lever, leverStanding(scene, undefined));

/** How far each group's mean lies from the pivot where a state has it. */
export const distancesAt = ({ groups }: Lever, pivot: number): Both => ({
  left: pivot - groups.left.mean,
  right: groups.right.mean - pivot,
});

/** How hard each group turns the beam at a state; null where nothing says how many there are. */
export function turnsOf(l: Lever, { groups, pivot }: LeverStanding): Both | null {
  const arms = distancesAt(l, pivot);
  return groups === null ? null : both((end) => turning(groups[end], arms[end]));
}

const refuse = (reason: string): Played<LeverState> => ({ ok: false, reason });
const isEnd = (value: unknown): value is End => value === "left" || value === "right";

function write(
  scene: LeverScene,
  now: LeverStanding,
  { group, number }: Readonly<Record<string, unknown>>,
): Played<LeverState> {
  if (!isEnd(group) || !Number.isInteger(number)) return refuse("not-a-move");
  const n = number as number;
  if (!scene.lever.numbers.includes(n)) return refuse("not-in-box");
  const written = now.distances[group] === n ? null : n;
  const distances = { ...now.distances, [group]: written };
  return { ok: true, state: stateOf(scene.lever, { ...now, distances }) };
}

function shift(
  { lever: l }: LeverScene,
  now: LeverStanding,
  { group, by, to }: Readonly<Record<string, unknown>>,
): Played<LeverState> {
  const given = by ?? to;
  if (!isEnd(group) || !Number.isSafeInteger(given) || by === 0) return refuse("not-a-move");
  if (l.groups[group].count !== null) return refuse("group-told");
  const groups = now.groups as Both;
  const size = by === undefined ? (given as number) : groups[group] + (given as number);
  const other = otherEnd(group);
  const rest = l.total === null ? groups[other] : l.total - size;
  if (size < 0 || rest < 0) return refuse("none-left");
  if (size > maxGroup) return refuse("too-many");
  const moved = both((end) => (end === group ? size : rest));
  return { ok: true, state: stateOf(l, { ...now, groups: moved }) };
}

function place({ lever: l }: LeverScene, now: LeverStanding, at: unknown): Played<LeverState> {
  if (!Number.isInteger(at)) return refuse("not-a-move");
  const pivot = at as number;
  const { left, right } = l.groups;
  if (pivot <= left.mean || pivot >= right.mean) return refuse("off-the-beam");
  return { ok: true, state: stateOf(l, { ...now, pivot }) };
}

/** The members a move's own object has: a distance's, or either form of a shift's. */
const forms: Readonly<Record<"distance" | "shift", readonly string[]>> = {
  distance: ["group,number"],
  shift: ["by,group", "group,to"],
};

/**
 * A move on a beam. It refuses what is no move, not-a-move, and one the scene does not play,
 * op-not-in-scene; a distance of no number of the scene's, not-in-box; a shift of the group that is
 * told, group-told, below none, none-left, or past the most, too-many; and a pivot not between the two
 * means, off-the-beam.
 */
export function leverPlay(scene: LeverScene, state: unknown, played: unknown): Played<LeverState> {
  const names = isObject(played) ? Object.keys(played) : [];
  const [name] = names;
  if (!isObject(played) || names.length !== 1) return refuse("not-a-move");
  const { plays } = scene.lever;
  const now = leverStanding(scene, state);
  if (name === "place") {
    return plays.has(name) ? place(scene, now, played.place) : refuse("op-not-in-scene");
  }
  // A move of another scene of the kind is a move all the same, one this scene does not play.
  if (name !== "distance" && name !== "shift") return refuse("op-not-in-scene");
  const how = played[name];
  if (!isObject(how) || !forms[name].includes(Object.keys(how).sort().join(","))) {
    return refuse("not-a-move");
  }
  if (!plays.has(name)) return refuse("op-not-in-scene");
  return name === "distance" ? write(scene, now, how) : shift(scene, now, how);
}

/** What one tap moves at most: one, and where the way is long also five or ten. */
export function stepsOf({ plays, total, groups }: Lever): readonly number[] {
  const way = plays.has("place") ? groups.right.mean - groups.left.mean : (total ?? maxGroup);
  if (way <= 12) return [1];
  return way <= 40 ? [1, 5] : [1, 10];
}

/** The groups a shift may grow: the one not told, or either where the total is told. */
const shifted = ({ groups, total }: Lever): readonly End[] =>
  ends.filter((end) => total !== null || groups[end].count === null);

/** Whether a distance written at an end is a wrong one. */
const wrong = (l: Lever, { distances }: LeverStanding, end: End): boolean =>
  distances[end] !== null && distances[end] !== l.distances[end];

/**
 * Every move a learner's tap makes from a state: a number beside each distance, the steps of the
 * panel's buttons, and those of the pivot, so that the graph holds every state the learner comes to.
 */
export function leverMoves(scene: LeverScene, state: unknown): readonly LeverMove[] {
  const { lever: l } = scene;
  const { pivot } = leverStanding(scene, state);
  const steps = [...stepsOf(l)].reverse();
  const ways = l.total === null ? [1, -1] : [1];
  return [
    ...ends.flatMap((group) =>
      l.numbers.map((number): LeverMove => ({ distance: { group, number } })),
    ),
    ...(l.plays.has("shift") ? shifted(l) : []).flatMap((group) =>
      ways.flatMap((way) => steps.map((n): LeverMove => ({ shift: { group, by: way * n } }))),
    ),
    ...(l.plays.has("place") ? [1, -1] : []).flatMap((way) =>
      steps.map((n): LeverMove => ({ place: pivot + way * n })),
    ),
  ];
}

/** Whether the groups of a state level the beam. */
export function levels(scene: LeverScene, now: LeverStanding): boolean {
  const turns = turnsOf(scene.lever, now);
  return turns !== null && turns.left === turns.right;
}

/**
 * Whether a state meets the goal: both distances written and right; or the beam level, with no wrong
 * distance beside it, by the learner's own move: a scene that plays none has no such state.
 */
export function leverMeets(scene: LeverScene, state: unknown): boolean {
  const { lever: l } = scene;
  const goal = scene.goal as LeverGoal | null;
  if (goal === null) return false;
  const now = leverStanding(scene, state);
  if ("distances" in goal) return ends.every((end) => now.distances[end] === l.distances[end]);
  const moved = l.plays.has("shift") || l.plays.has("place");
  return moved && levels(scene, now) && !ends.some((end) => wrong(l, now, end));
}

/** Every state that meets a goal of a level beam, each distance written or not; none where nothing is moved. */
function rightStates(l: Lever): readonly LeverState[] {
  if (!l.plays.has("shift") && !l.plays.has("place")) return [];
  const written = (end: End) => (l.plays.has("distance") ? [null, l.distances[end]] : [null]);
  return written("left").flatMap((left) =>
    written("right").map((right) =>
      stateOf(l, { distances: { left, right }, groups: l.counts, pivot: l.mean }),
    ),
  );
}

/** The groups a goal shows level: as they are, or the smallest where nothing says how many. */
export const shownGroups = ({ counts, ratio }: Lever): Both => counts ?? ratio;

/** The number a goal asks; none for the distances, which are written. */
export function leverValue(l: Lever, goal: LeverGoal): number | null {
  if ("distances" in goal) return null;
  if ("mean" in goal) return l.mean;
  return "group" in goal ? (l.counts as Both)[goal.group] : l.ratio[otherEnd(goal.per)];
}

/**
 * The key of a beam's goal: how many, or the mean, with the distances, the groups, and what each turns
 * the beam by, the same on both sides, and every state that meets it; or the fewest moves that write
 * the distances.
 */
export function leverAsks(scene: LeverScene): Ask<LeverState> {
  const { lever: l } = scene;
  const value = leverValue(l, scene.goal as LeverGoal);
  if (value === null) return { key: "fewest" };
  const groups = shownGroups(l);
  const right = rightStates(l);
  const witness: { readonly [member: string]: Json } = {
    distances: l.distances,
    groups,
    turns: turning(groups.left, l.distances.left),
    ...(right.length > 0 ? { right } : {}),
  };
  return { key: "value", value, witness };
}
