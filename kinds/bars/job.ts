// The mode of a job of bars: one strip, the whole job, with no number on it, and two or three who do
// it, each with the time it needs alone; one of them may undo, as a drain empties a tank, and some
// may start late. A learner cuts the strip into so many parts, slice, among the numbers the scene
// offers, and plays the job by the hour, on or back, hour: each hour colours what each does in it,
// and none passes while one of them does no whole number of parts in an hour. A learner taps an
// option too, choose; suppose tries a number of hours at the "?", as a fork's option plays it, no
// tap: the strip is filled for so long, past its end or short of it. The goals are worked out from
// the scene, whatever a move reaches: together asks after how many hours the job is done, met by the
// hours played, and rate how many parts of a cut one does in an hour, or all, met by that cut; a
// state with an option chosen meets either where that is the number.
import { lcm } from "../../cores/arith.js";
import {
  array,
  integer,
  isObject,
  type Members,
  object,
  pointer,
  string,
} from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { type Option, readLabel, readOptions } from "./scene.js";
import { maxNumber, type StripColor, stripColors } from "./strips.js";

/** How many do the job, the time one needs alone, and the most the job takes them together. */
export const minWorkers = 2;
export const maxWorkers = 3;
export const minAlone = 2;
export const maxAlone = 24;
export const maxTogether = 24;
/** The most parts a strip is cut into, 8 CSS px each on a phone, and how many cuts it offers. */
export const maxInto = 36;
export const minCuts = 2;
export const maxCuts = 6;

/** The longest name of one who does the job, in characters: a phone writes its time beside it. */
export const maxWorkerLabel = 16;

/** What the time is counted in. */
export const timeUnits = ["hour", "minute", "day"] as const;
export type TimeUnit = (typeof timeUnits)[number];

/** One who does the job: the time alone, whether it undoes, how much later it starts, its colour. */
export interface Worker {
  readonly label: string;
  readonly alone: number;
  readonly drains: boolean;
  readonly late: number;
  readonly color: StripColor | null;
}

/** What the goal asks: the time together, or the parts of a cut one does in an hour, null for all. */
export type JobGoal =
  | { readonly of: "together" }
  | { readonly of: "rate"; readonly worker: number | null; readonly into: number };

/**
 * A scene of a job as the kind reads it: `into` the parts the strip is cut into already, or null,
 * `cuts` the numbers the learner cuts it by, or null; `fewest` the fewest parts of which each does a
 * whole number in an hour, `time` after how long the job is done. `answer` is the number the goal
 * asks, `answering` the option whose ID it is.
 */
export interface JobScene {
  readonly label: string | null;
  readonly unit: TimeUnit;
  readonly workers: readonly Worker[];
  readonly into: number | null;
  readonly cuts: readonly number[] | null;
  readonly hours: boolean;
  readonly suppose: boolean;
  readonly options: readonly Option[] | null;
  readonly fewest: number;
  readonly time: number;
  readonly goal: JobGoal | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** The cut the learner made, or null; the hours played; one supposed; the option chosen. */
export type JobState = {
  readonly cut?: number | null;
  readonly hours?: number;
  readonly supposed?: { readonly asked: number } | null;
  readonly chosen?: string | null;
};

/**
 * The strip cut into so many parts, or whole again by the same; hours on, or back below 0; a number
 * of hours supposed; a tap on an option.
 */
export type JobMove =
  | { readonly slice: number }
  | { readonly hour: number }
  | { readonly suppose: { readonly asked: number } }
  | { readonly choose: string };

const refuse = (reason: string): Played<JobState> => ({ ok: false, reason });

const isWhole = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value);

/** Whether everyone does a whole number of parts of a cut in an hour. */
export const serves = ({ fewest }: Pick<JobScene, "fewest">, into: number): boolean =>
  into % fewest === 0;

/** The cut the strip stands in: the scene's own, or the learner's; null for none. */
export function cutOf(scene: JobScene, state: JobState): number | null {
  const value: unknown = isObject(state) ? state.cut : undefined;
  return scene.into ?? scene.cuts?.find((into) => into === value) ?? null;
}

/** The hours a state holds played; what no move reaches counts as none. */
export function hoursOf(scene: JobScene, state: JobState): number {
  const [value, cut]: [unknown, number | null] = [
    isObject(state) ? state.hours : undefined,
    cutOf(scene, state),
  ];
  const reached = scene.hours && cut !== null && serves(scene, cut);
  return reached && isWhole(value) && value >= 0 && value <= scene.time ? value : 0;
}

/** The hours a state holds supposed at the "?"; beside an option chosen, none. */
export function hoursSupposed(scene: JobScene, state: JobState): number | null {
  if (!scene.suppose || chosenIn(scene, state) !== null || !isObject(state)) return null;
  const value: unknown = state.supposed;
  const asked: unknown = isObject(value) ? value.asked : undefined;
  return isWhole(asked) && asked >= 1 && asked <= maxNumber ? asked : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: JobScene,
  cut: number | null,
  hours: number,
  chosen: string | null,
  supposed: number | null = null,
): JobState => ({
  ...(scene.cuts === null ? {} : { cut }),
  ...(scene.hours ? { hours } : {}),
  ...(scene.suppose ? { supposed: supposed === null ? null : { asked: supposed } } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

/** Hours on, or back; or why none pass. */
function passed(scene: JobScene, state: JobState, count: unknown): number | string {
  if (!isWhole(count) || count === 0 || Math.abs(count) > maxTogether) return "not-a-move";
  const cut = cutOf(scene, state);
  if (cut === null) return "not-cut";
  const partly = scene.workers.findIndex(({ alone }) => cut % alone !== 0);
  if (partly !== -1) return `not-whole-${partly + 1}`;
  const hours = hoursOf(scene, state) + count;
  if (hours < 0) return "not-begun";
  return hours > scene.time ? "all-done" : hours;
}

function supposing(scene: JobScene, state: JobState, value: unknown): Played<JobState> {
  if (!scene.suppose) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 1) return refuse("not-a-move");
  // The equal part a scene of strips supposes is none of this mode's.
  if (Object.hasOwn(value, "unit")) return refuse("not-in-scene");
  const { asked } = value;
  if (!isWhole(asked) || asked < 1 || asked > maxNumber) return refuse("not-a-move");
  const now = stateOf(scene, cutOf(scene, state), hoursOf(scene, state), null, asked);
  return { ok: true, state: now };
}

/** Plays a move on a scene of a job; a number supposed is let go by every other move. */
export function playJob(scene: JobScene, state: JobState, move: JobMove): Played<JobState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const [cut, hours] = [cutOf(scene, state), hoursOf(scene, state)];
  const chosen = chosenIn(scene, state);
  if (Object.hasOwn(m, "slice")) {
    if (scene.cuts === null) return refuse("op-not-in-scene");
    if (!isWhole(m.slice)) return refuse("not-a-move");
    if (!scene.cuts.includes(m.slice)) return refuse("no-cut");
    // The hours are counted in the parts of the cut that went.
    return { ok: true, state: stateOf(scene, cut === m.slice ? null : m.slice, 0, chosen) };
  }
  if (Object.hasOwn(m, "hour")) {
    if (!scene.hours) return refuse("op-not-in-scene");
    const next = passed(scene, state, m.hour);
    if (typeof next === "string") return refuse(next);
    return { ok: true, state: stateOf(scene, cut, next, chosen) };
  }
  if (Object.hasOwn(m, "suppose")) return supposing(scene, state, m.suppose);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const done = choosing(scene, chosen, m.choose);
  if (typeof done === "string") return refuse(done);
  return { ok: true, state: stateOf(scene, cut, hours, done.chosen) };
}

/** Each cut, an hour on and one back, and each option. */
export const jobMoves = (scene: JobScene): readonly JobMove[] => [
  ...(scene.cuts ?? []).map((into): JobMove => ({ slice: into })),
  ...(scene.hours ? [{ hour: 1 }, { hour: -1 }] : []),
  ...(scene.options ?? []).map((option): JobMove => ({ choose: option.id })),
];

export const jobStart = (scene: JobScene): JobState => stateOf(scene, null, 0, null);

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const jobGraphState = (scene: JobScene, state: JobState): JobState =>
  hoursSupposed(scene, state) === null
    ? state
    : stateOf(scene, cutOf(scene, state), hoursOf(scene, state), chosenIn(scene, state));

export function jobMeets(scene: JobScene, state: JobState): boolean {
  const { goal } = scene;
  if (goal === null || hoursSupposed(scene, state) !== null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  if (goal.of === "rate") return scene.cuts !== null && cutOf(scene, state) === goal.into;
  return scene.hours && hoursOf(scene, state) === scene.time;
}

/** The goal's key, a number, and what shows it: the fewest parts, each one's in an hour, the time. */
export function jobAsk(scene: JobScene): Ask<JobState> {
  const { answer, fewest, workers, time } = scene;
  if (answer === null) return { key: "fewest" };
  const each = workers.map(({ alone }) => fewest / alone);
  return { key: "value", value: answer, witness: { into: fewest, each, time } };
}

/** A part done: by whom, by its place from 0, and in which hour, from 1. */
export interface Done {
  readonly worker: number;
  readonly hour: number;
}

/**
 * The parts done after so many hours, in the order they lie, and how many of the last hour's were
 * undone: in an hour those who do add their parts one after another, then one who undoes takes the
 * last away. Counted no further than `most` parts.
 */
export function doneAfter(
  { workers }: Pick<JobScene, "workers">,
  into: number,
  hours: number,
  most: number,
): { readonly done: readonly Done[]; readonly undone: number } {
  const done: Done[] = [];
  let undone = 0;
  for (let hour = 1; hour <= hours && done.length < most; hour++) {
    undone = 0;
    for (const [worker, { alone, drains, late }] of workers.entries()) {
      if (hour <= late) continue;
      if (drains) undone += into / alone;
      else for (let n = 0; n < into / alone; n++) done.push({ worker, hour });
    }
    done.length = Math.max(0, done.length - undone);
  }
  return { done, undone };
}

const at = "/job";

/** The colour one who does the job is named by, or null for none told. */
function readColor(value: unknown, path: string, errors: SceneError[]): StripColor | null {
  const color = stripColors.find((one) => one === value) ?? null;
  if (value !== undefined && color === null) {
    errors.push({ path, message: `one of ${stripColors.join(", ")}` });
  }
  return color;
}

/** Whether each of those who do the job has a colour of its own, or none has one. */
function ownColors(workers: readonly Worker[]): boolean {
  const colors = workers.flatMap(({ color }) => (color === null ? [] : [color]));
  const doing = workers.filter(({ drains }) => !drains).length;
  return colors.length === 0 || new Set(colors).size === doing;
}

function readWorkers(value: unknown, errors: SceneError[]): Worker[] | undefined {
  const path = pointer(at, "workers");
  const before = errors.length;
  const workers: Worker[] = [];
  for (const [i, item] of (array(value, path, errors, minWorkers, maxWorkers) ?? []).entries()) {
    const own = pointer(path, i);
    const members = object(item, own, errors, ["label", "alone"], ["drains", "late", "color"]);
    if (members === undefined) continue;
    const label = readLabel(members.label, pointer(own, "label"), errors, maxWorkerLabel);
    const alone = integer(members.alone, pointer(own, "alone"), errors, minAlone, maxAlone);
    const late =
      members.late === undefined
        ? 0
        : integer(members.late, pointer(own, "late"), errors, 1, maxTogether - 1);
    if (members.drains !== undefined && members.drains !== true) {
      errors.push({ path: pointer(own, "drains"), message: "true, or no such member" });
    }
    const drains = members.drains === true;
    const color = readColor(members.color, pointer(own, "color"), errors);
    // What is undone is drawn dashed, in no colour.
    if (drains && color !== null) {
      errors.push({ path: pointer(own, "color"), message: "no colour of one who undoes the job" });
    }
    if (label === undefined || alone === undefined || late === undefined) continue;
    workers.push({ label, alone, drains, late, color });
  }
  if (errors.length > before) return undefined;
  if (workers.filter(({ drains }) => drains).length > 1) {
    errors.push({ path, message: "one at most who undoes the job" });
    return undefined;
  }
  // One named by its colour beside one that is not would be read as of no colour.
  if (!ownColors(workers)) {
    errors.push({ path, message: "a colour of its own for each who does the job, or for none" });
    return undefined;
  }
  // The time counts from the first who starts.
  if (workers.every(({ late }) => late > 0)) {
    errors.push({ path, message: "one at least who starts at once" });
    return undefined;
  }
  return workers;
}

/** The fewest parts and the time the job takes, or undefined with why it never comes out. */
function worked(
  workers: readonly Worker[],
  errors: SceneError[],
): Pick<JobScene, "fewest" | "time"> | undefined {
  const path = pointer(at, "workers");
  const fewest = workers.reduce((all, { alone }) => lcm(all, alone), 1);
  if (fewest > maxInto) {
    const message = `times that go into one number of parts, ${maxInto} at most`;
    errors.push({ path, message });
    return undefined;
  }
  let filled = 0;
  for (let hour = 1; hour <= maxTogether; hour++) {
    for (const { alone, drains, late } of workers) {
      if (hour > late) filled += ((drains ? -1 : 1) * fewest) / alone;
    }
    if (filled < 0 || filled > fewest) break;
    if (filled < fewest) continue;
    if (workers.some(({ late }) => late >= hour)) {
      errors.push({ path, message: "everyone at work before the job is done" });
      return undefined;
    }
    return { fewest, time: hour };
  }
  const message = `a job done after a whole time, 1 to ${maxTogether}, and never below nothing`;
  errors.push({ path, message });
  return undefined;
}

type Cuts = Pick<JobScene, "into" | "cuts" | "hours" | "suppose">;

/** The numbers the operation slice cuts by, or null. */
function readCuts(value: unknown, errors: SceneError[]): number[] | null {
  if (value === undefined) return null;
  const path = pointer("/operations", "slice");
  const members = object(value, path, errors, ["into"]);
  if (members === undefined) return null;
  const own = pointer(path, "into");
  const cuts: number[] = [];
  for (const [i, item] of (array(members.into, own, errors, minCuts, maxCuts) ?? []).entries()) {
    const into = integer(item, pointer(own, i), errors, 2, maxInto);
    if (into === undefined) continue;
    if (cuts.some((other) => other >= into)) {
      errors.push({ path: pointer(own, i), message: "numbers of parts from the least up" });
    }
    cuts.push(into);
  }
  return cuts;
}

function readOperations(
  root: Members,
  members: Members,
  goal: JobGoal | null,
  errors: SceneError[],
): Cuts {
  const path = "/operations";
  const given =
    root.operations === undefined
      ? {}
      : object(root.operations, path, errors, [], ["slice", "hour", "suppose"]);
  for (const name of ["hour", "suppose"] as const) {
    if (given?.[name] !== undefined) object(given[name], pointer(path, name), errors, []);
  }
  const into =
    members.into === undefined
      ? null
      : (integer(members.into, pointer(at, "into"), errors, 2, maxInto) ?? null);
  const cuts = readCuts(given?.slice, errors);
  if (into !== null && cuts !== null) {
    errors.push({ path: pointer(at, "into"), message: "no cut of the scene's beside slice" });
  }
  const [hours, suppose] = [given?.hour !== undefined, given?.suppose !== undefined];
  if (hours && members.into === undefined && given?.slice === undefined) {
    errors.push({ path: pointer(path, "hour"), message: "a cut beside it, slice or into" });
  }
  if (suppose && goal?.of !== "together") {
    errors.push({ path: pointer(path, "suppose"), message: "the goal together beside it" });
  }
  return { into, cuts, hours, suppose };
}

function readGoal(value: unknown, workers: number, errors: SceneError[]): JobGoal | null {
  if (value === undefined) return null;
  const members = object(value, "/goal", errors, [], ["together", "rate"]);
  if (members === undefined) return null;
  const { together, rate } = members;
  if ((together === undefined) === (rate === undefined)) {
    errors.push({ path: "/goal", message: "one goal, together or rate" });
    return null;
  }
  if (rate === undefined) {
    object(together, pointer("/goal", "together"), errors, []);
    return { of: "together" };
  }
  const path = pointer("/goal", "rate");
  const asked = object(rate, path, errors, ["into"], ["worker"]);
  if (asked === undefined) return null;
  const into = integer(asked.into, pointer(path, "into"), errors, 2, maxInto);
  const worker =
    asked.worker === undefined
      ? null
      : integer(asked.worker, pointer(path, "worker"), errors, 1, workers);
  return into === undefined || worker === undefined ? null : { of: "rate", worker, into };
}

/** The cuts of a scene held to what they are for: each does whole parts of the one that serves. */
function checkCuts(
  { into, cuts }: Cuts,
  goal: JobGoal | null,
  fewest: number,
  errors: SceneError[],
): void {
  const whole = `a multiple of ${fewest}, of whose parts everyone does a whole number in an hour`;
  if (into !== null && !serves({ fewest }, into)) {
    errors.push({ path: pointer(at, "into"), message: whole });
  }
  if (cuts !== null && !cuts.some((one) => serves({ fewest }, one))) {
    errors.push({ path: "/operations/slice/into", message: `one at least that is ${whole}` });
  }
  if (goal?.of !== "rate") return;
  if (!serves({ fewest }, goal.into)) {
    errors.push({ path: "/goal/rate/into", message: whole });
  } else if ((into !== null && into !== goal.into) || cuts?.includes(goal.into) === false) {
    errors.push({ path: "/goal/rate/into", message: "a cut the scene has" });
  }
}

/** The number a goal asks: of all 1 or more, since the last hour, everyone at work, ends the job. */
function answerOf(goal: JobGoal, workers: readonly Worker[], time: number): number {
  if (goal.of === "together") return time;
  const parts = workers.map(({ alone, drains }) => ((drains ? -1 : 1) * goal.into) / alone);
  return goal.worker === null
    ? parts.reduce((sum, n) => sum + n, 0)
    : Math.abs(parts[goal.worker - 1] as number);
}

/**
 * A scene of a job read, or every error it names: of its form, or of its numbers — times that go
 * into no small number of parts, a job done at no whole hour, a cut of which someone does no whole
 * number in an hour, options none of which is the answer.
 */
export function readJob(input: unknown): Read<JobScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["job"], ["operations", "goal"]);
  const may = ["label", "unit", "into", "options"];
  const members: Members | undefined = root && object(root.job, at, errors, ["workers"], may);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const label =
    members.label === undefined
      ? null
      : (readLabel(members.label, pointer(at, "label"), errors) ?? null);
  const units = `one of ${timeUnits.join(", ")}`;
  const unit =
    members.unit === undefined
      ? "hour"
      : string(members.unit, pointer(at, "unit"), errors, timeUnits, units);
  const workers = readWorkers(members.workers, errors);
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const goal = readGoal(root.goal, workers?.length ?? maxWorkers, errors);
  const operations = readOperations(root, members, goal, errors);
  if (errors.length > 0 || workers === undefined || unit === undefined) {
    return { ok: false, errors };
  }
  const comes = worked(workers, errors);
  if (comes === undefined) return { ok: false, errors };
  checkCuts(operations, goal, comes.fewest, errors);
  if (errors.length > 0) return { ok: false, errors };
  const answer = goal === null ? null : answerOf(goal, workers, comes.time);
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  if (errors.length > 0) return { ok: false, errors };
  const scene = { label, unit: unit as TimeUnit, workers, ...operations, options, ...comes, goal };
  return { ok: true, scene: { ...scene, answer, answering } };
}
