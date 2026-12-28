// The mode of percents of bars: a number as a strip, and one or two changes of it in order, each up
// or down by a percent of the strip that stands then, not of the first. The strip of now is cut into
// 2, 4, 5 or 10 equal parts, divide, each so many percent of it; so many of the parts are put on or
// taken off, shift, as the change goes, which lays the next strip, as long as what came out and
// whole again: 100 percent of its own. The scene tells the first number or the last alone. A learner
// taps an option too, choose; suppose tries a number at the "?", as a fork's option plays it, no
// tap: the panel lays what it would come to, and rings the strip its percent was taken of, where it
// is another one, or the number told that does not come out. The goal, worth, asks the number of a
// strip, of what a change is worth or of one part of the cut that makes it, worked out from the
// scene, whatever a move reaches: a state meets it where the option chosen is that number, or, with
// none chosen, where the changes up to what it asks are made.
import {
  compare,
  type Fraction,
  fraction,
  multiply,
  divide as over,
  subtract,
} from "../../cores/arith.js";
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
import { maxNumber } from "./strips.js";

/** Into how many parts a strip is cut, each a whole number of percent. */
export const intos = [2, 4, 5, 10] as const;
export type Into = (typeof intos)[number];
/** The percents a change is by: those that so many of such parts make. */
export const percents = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100] as const;
export const maxChanges = 2;

/** The longest name of the number, in characters: a phone writes it beside the number. */
export const maxNumbered = 16;

/** A change of the number: by so many percent of what it is then, up or down. */
export interface Turn {
  readonly up: boolean;
  readonly percent: number;
}

/** What the goal asks: a strip, a change or one part of its cut, by their places from 1. */
export interface PercentGoal {
  readonly of: "strip" | "change" | "part";
  readonly at: number;
}

/**
 * A scene of percents as the kind reads it, with the number of each strip, from the first on, what
 * each change is worth, and the fewest parts its cut makes it by. `told` is the place of the strip
 * whose number the statement tells, from 1, `found` those of the strips whose number a lesson has
 * found; `answer` the number the goal asks, `answering` the option whose ID it is.
 */
export interface PercentScene {
  readonly label: string | null;
  readonly changes: readonly Turn[];
  readonly numbers: readonly number[];
  readonly worth: readonly number[];
  readonly told: number;
  readonly found: readonly number[];
  readonly options: readonly Option[] | null;
  readonly divides: boolean;
  readonly suppose: boolean;
  readonly goal: PercentGoal | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** A cut of a strip, and how many of its parts are put on or taken off. */
export type Step = { readonly into: number; readonly parts: number };

/**
 * On a scene that plays divide, the cut of each strip so far with the parts moved, the last of which
 * may have none yet; the number supposed, or null; the option chosen, or null.
 */
export type PercentState = {
  readonly steps?: readonly Step[];
  readonly supposed?: { readonly asked: number } | null;
  readonly chosen?: string | null;
};

/**
 * The strip of now cut into so many parts, or whole again by the same; so many of its parts put on
 * or taken off; a number supposed at the "?"; a tap on an option.
 */
export type PercentMove =
  | { readonly divide: number }
  | { readonly shift: number }
  | { readonly suppose: { readonly asked: number } }
  | { readonly choose: string };

const refuse = (reason: string): Played<PercentState> => ({ ok: false, reason });

/** The fewest parts of a strip by which a percent is made. */
export const intoFor = (percent: number): Into =>
  intos.find((into) => (percent * into) % 100 === 0) ?? 10;

/** The most parts of a cut a change puts on, every one, or takes off, all but one. */
export const mostParts = ({ up }: Turn, into: number): number => (up ? into : into - 1);

const isCount = (value: unknown, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= most;

/** The steps a state holds, up to the first that no move reaches. */
export function stepsOf(scene: PercentScene, state: PercentState): readonly Step[] {
  const value: unknown = isObject(state) ? state.steps : undefined;
  if (!scene.divides || !Array.isArray(value)) return [];
  const steps: Step[] = [];
  for (const [k, turn] of scene.changes.entries()) {
    const step: unknown = value[k];
    if (!isObject(step) || !intos.some((into) => into === step.into)) break;
    const [into, parts] = [step.into as number, step.parts];
    if (parts !== 0 && !isCount(parts, mostParts(turn, into))) break;
    steps.push({ into, parts });
    if (parts === 0) break;
  }
  return steps;
}

/** The number a state holds supposed at the "?"; beside an option chosen, none. */
export function supposedAt(scene: PercentScene, state: PercentState): number | null {
  if (!scene.suppose || chosenIn(scene, state) !== null || !isObject(state)) return null;
  const value: unknown = state.supposed;
  return isObject(value) && isCount(value.asked, maxNumber) ? value.asked : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: PercentScene,
  steps: readonly Step[],
  chosen: string | null,
  supposed: number | null = null,
): PercentState => ({
  ...(scene.divides ? { steps: steps.map(({ into, parts }) => ({ into, parts })) } : {}),
  ...(scene.suppose ? { supposed: supposed === null ? null : { asked: supposed } } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

type Next = readonly Step[] | string;

/** The strip of now cut: the last with none of its parts moved anew, or the one laid since. */
function divided(scene: PercentScene, steps: readonly Step[], into: unknown): Next {
  if (!intos.some((one) => one === into)) return "not-a-move";
  const last = steps.at(-1);
  const cut = { into: into as number, parts: 0 };
  if (last?.parts === 0) {
    const before = steps.slice(0, -1);
    return last.into === into ? before : [...before, cut];
  }
  return steps.length < scene.changes.length ? [...steps, cut] : "all-made";
}

/** Parts of the last cut put on or taken off, as its change goes. */
function shifted(scene: PercentScene, steps: readonly Step[], count: unknown): Next {
  if (!isCount(count, Math.max(...intos))) return "not-a-move";
  const last = steps.at(-1);
  if (last === undefined) return "not-cut";
  const parts = last.parts + count;
  const turn = scene.changes[steps.length - 1] as Turn;
  return parts > mostParts(turn, last.into)
    ? "none-left"
    : [...steps.slice(0, -1), { into: last.into, parts }];
}

/** Plays a move on a scene of percents; a number supposed is let go by every other move. */
export function playPercent(
  scene: PercentScene,
  state: PercentState,
  move: PercentMove,
): Played<PercentState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const [steps, chosen] = [stepsOf(scene, state), chosenIn(scene, state)];
  if (Object.hasOwn(m, "divide") || Object.hasOwn(m, "shift")) {
    if (!scene.divides) return refuse("op-not-in-scene");
    const next = Object.hasOwn(m, "divide")
      ? divided(scene, steps, m.divide)
      : shifted(scene, steps, m.shift);
    return typeof next === "string"
      ? refuse(next)
      : { ok: true, state: stateOf(scene, next, chosen) };
  }
  if (Object.hasOwn(m, "suppose")) {
    if (!scene.suppose) return refuse("op-not-in-scene");
    const { suppose } = m;
    if (!isObject(suppose) || Object.keys(suppose).length !== 1) return refuse("not-a-move");
    // The equal part a scene of strips supposes is none of this mode's.
    if (Object.hasOwn(suppose, "unit")) return refuse("not-in-scene");
    if (!isCount(suppose.asked, maxNumber)) return refuse("not-a-move");
    return { ok: true, state: stateOf(scene, steps, null, suppose.asked) };
  }
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const done = choosing(scene, chosen, m.choose);
  if (typeof done === "string") return refuse(done);
  return { ok: true, state: stateOf(scene, steps, done.chosen) };
}

/** Each cut of the strip of now, one part moved, and each option. */
export const percentMoves = (scene: PercentScene): readonly PercentMove[] => [
  ...(scene.divides ? [...intos.map((into): PercentMove => ({ divide: into })), { shift: 1 }] : []),
  ...(scene.options ?? []).map((option): PercentMove => ({ choose: option.id })),
];

export const percentStart = (scene: PercentScene): PercentState => stateOf(scene, [], null);

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const percentGraphState = (scene: PercentScene, state: PercentState): PercentState =>
  supposedAt(scene, state) === null
    ? state
    : stateOf(scene, stepsOf(scene, state), chosenIn(scene, state));

/** Whether a step makes a change as the scene tells it, by whatever cut. */
export const makes = (turn: Turn, { into, parts }: Step): boolean =>
  (parts * 100) / into === turn.percent;

/** How many changes the goal's number waits for: each one where the last number alone is told. */
const waits = (scene: PercentScene, goal: PercentGoal): number => {
  if (goal.of !== "strip") return goal.at;
  return scene.told === 1 ? goal.at - 1 : scene.changes.length;
};

export function percentMeets(scene: PercentScene, state: PercentState): boolean {
  const { goal, changes } = scene;
  if (goal === null || supposedAt(scene, state) !== null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  const steps = stepsOf(scene, state);
  const made = (k: number) => {
    const step = steps[k];
    return step !== undefined && makes(changes[k] as Turn, step);
  };
  const count = waits(scene, goal);
  if (!scene.divides || steps.length < count) return false;
  // One part is asked of a cut, before any of its parts is moved.
  const whole = goal.of === "part" ? count - 1 : count;
  if (!Array.from({ length: whole }, (_, k) => k).every(made)) return false;
  return goal.of !== "part" || steps[whole]?.into === intoFor((changes[whole] as Turn).percent);
}

/** The goal's key, a number, and what shows it: each strip's number, and what each change is worth. */
export function percentAsk(scene: PercentScene): Ask<PercentState> {
  const { answer, numbers, worth } = scene;
  if (answer === null) return { key: "fewest" };
  return { key: "value", value: answer, witness: { numbers: [...numbers], worth: [...worth] } };
}

/**
 * What a number supposed at the "?" breaks, by the place of a strip from 1: the strip whose percent
 * it takes in place of the one that stands then, or, `told`, the strip whose number told does not
 * come out; null where it is the answer.
 */
export interface Tried {
  readonly strip: number;
  readonly why: "other-whole" | "told";
}

export function triedPercent(scene: PercentScene, supposed: number): Tried | null {
  const { goal, answer, numbers, changes, told } = scene;
  if (goal === null || supposed === answer) return null;
  // The change the number is of, and the strip its percent would be taken of.
  const k = goal.of === "strip" ? goal.at - 1 : goal.at;
  const turn = changes[k - 1];
  if (told === 1 && turn !== undefined) {
    const now = numbers[k - 1] as number;
    const moved = turn.up ? supposed - now : now - supposed;
    const share = goal.of === "strip" ? fraction(moved) : fraction(supposed);
    const whole =
      goal.of === "part"
        ? fraction(supposed * intoFor(turn.percent))
        : over(multiply(share, fraction(100)), fraction(turn.percent));
    const other = numbers.findIndex(
      (n, i) => i < k - 1 && n !== now && compare(whole, fraction(n)) === 0,
    );
    if (other !== -1) return { strip: other + 1, why: "other-whole" };
  }
  return { strip: told, why: "told" };
}

const at = "/percent";

function readChanges(value: unknown, errors: SceneError[]): Turn[] | undefined {
  const path = pointer(at, "changes");
  const items = array(value, path, errors, 1, maxChanges);
  if (items === undefined) return undefined;
  const before = errors.length;
  const changes: Turn[] = [];
  for (const [i, item] of items.entries()) {
    const own = pointer(path, i);
    const members = object(item, own, errors, [], ["up", "down"]);
    if (members === undefined) continue;
    const up = members.up !== undefined;
    if (up === (members.down !== undefined)) {
      errors.push({ path: own, message: "up or down, one of the two" });
      continue;
    }
    const percent = up ? members.up : members.down;
    const all = percents.filter((one) => up || one < 100);
    if (!all.some((one) => one === percent)) {
      const message = `one of ${all.join(", ")}`;
      errors.push({ path: pointer(own, up ? "up" : "down"), message });
      continue;
    }
    changes.push({ up, percent: percent as number });
  }
  return errors.length > before ? undefined : changes;
}

/** How many times what it was a number is after a change. */
const timesOf = ({ up, percent }: Turn): Fraction =>
  fraction(up ? 100 + percent : 100 - percent, 100);

/** The number of each strip from the one told, forward or back, in exact fractions. */
function numbersOf(changes: readonly Turn[], first: boolean, number: number): Fraction[] {
  const numbers = [fraction(number)];
  if (first) {
    for (const turn of changes) {
      numbers.push(multiply(numbers.at(-1) as Fraction, timesOf(turn)));
    }
  } else {
    for (const turn of [...changes].reverse()) {
      numbers.unshift(over(numbers[0] as Fraction, timesOf(turn)));
    }
  }
  return numbers;
}

const isWhole = ({ num, den }: Fraction): boolean => den === 1 && num >= 1 && num <= maxNumber;

type Told = Pick<PercentScene, "changes" | "told"> & { readonly number: number };

/** The numbers of a scene, or undefined with why one is no whole number. */
function worked(
  { changes, told, number }: Told,
  errors: SceneError[],
): Pick<PercentScene, "numbers" | "worth"> | undefined {
  const numbers = numbersOf(changes, told === 1, number);
  const parts = changes.map(({ percent }, i) =>
    over(numbers[i] as Fraction, fraction(intoFor(percent))),
  );
  if (![...numbers, ...parts].every(isWhole)) {
    const message = `numbers and parts of whole numbers from 1 to ${maxNumber}`;
    errors.push({ path: pointer(at, told === 1 ? "first" : "last"), message });
    return undefined;
  }
  const worth = changes.map((_, i) => {
    const [a, b] = [numbers[i] as Fraction, numbers[i + 1] as Fraction];
    return Math.abs(subtract(b, a).num);
  });
  return { numbers: numbers.map(({ num }) => num), worth };
}

function readGoal(value: unknown, changes: number, told: number, errors: SceneError[]) {
  if (value === undefined) return null;
  const path = pointer("/goal", "worth");
  const members = object(value, "/goal", errors, ["worth"]);
  const worth = members && object(members.worth, path, errors, ["of", "at"]);
  if (worth === undefined) return null;
  const words = ["strip", "change", "part"] as const;
  const of = string(worth.of, pointer(path, "of"), errors, words, "strip, change or part");
  const most = of === "strip" ? changes + 1 : changes;
  const place = integer(worth.at, pointer(path, "at"), errors, 1, most);
  if (of === "strip" && place === told) {
    errors.push({ path: pointer(path, "at"), message: "a strip whose number is not told" });
  }
  return of === undefined || place === undefined ? null : ({ of, at: place } as PercentGoal);
}

/** The strips whose numbers a lesson has found, by their places: none told or asked. */
function readFound(
  value: unknown,
  changes: number,
  told: number,
  goal: PercentGoal | null,
  errors: SceneError[],
): number[] {
  if (value === undefined) return [];
  const path = pointer(at, "found");
  const found: number[] = [];
  for (const [i, item] of (array(value, path, errors, 1, changes) ?? []).entries()) {
    const own = pointer(path, i);
    const place = integer(item, own, errors, 1, changes + 1);
    if (place === undefined) continue;
    const asked = goal?.of === "strip" && goal.at === place;
    if (place === told || asked || found.includes(place)) {
      errors.push({ path: own, message: "a strip named once, not told and not asked" });
    }
    found.push(place);
  }
  return found;
}

/** The operations: divide, by which the learner makes the changes; suppose, beside a goal. */
function readOperations(value: unknown, asks: boolean, errors: SceneError[]) {
  const path = "/operations";
  const members = value === undefined ? {} : object(value, path, errors, [], ["divide", "suppose"]);
  for (const name of ["divide", "suppose"] as const) {
    if (members?.[name] !== undefined) object(members[name], pointer(path, name), errors, []);
  }
  const suppose = members?.suppose !== undefined;
  if (suppose && !asks) {
    errors.push({ path: pointer(path, "suppose"), message: "a goal beside it" });
  }
  return { divides: members?.divide !== undefined, suppose };
}

/**
 * A scene of percents read, or every error it names: of its form, or of its numbers — one that is no
 * whole number, options none of which is the answer.
 */
export function readPercent(input: unknown): Read<PercentScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["percent"], ["operations", "goal"]);
  const may = ["label", "first", "last", "found", "options"];
  const members: Members | undefined = root && object(root.percent, at, errors, ["changes"], may);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const changes = readChanges(members.changes, errors);
  const count = changes?.length ?? maxChanges;
  const first = members.first !== undefined;
  if (first === (members.last !== undefined)) {
    errors.push({ path: at, message: "the first number or the last, one of the two" });
  }
  const told = first ? 1 : count + 1;
  const name = first ? "first" : "last";
  const number =
    members[name] === undefined
      ? undefined
      : integer(members[name], pointer(at, name), errors, 1, maxNumber);
  const label =
    members.label === undefined
      ? null
      : (readLabel(members.label, pointer(at, "label"), errors, maxNumbered) ?? null);
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const goal = readGoal(root.goal, count, told, errors);
  const found = readFound(members.found, count, told, goal, errors);
  const operations = readOperations(root.operations, goal !== null, errors);
  if (errors.length > 0 || changes === undefined || number === undefined) {
    return { ok: false, errors };
  }
  const comes = worked({ changes, told, number }, errors);
  if (comes === undefined) return { ok: false, errors };
  const { numbers, worth } = comes;
  const answers = {
    strip: ({ at: place }: PercentGoal) => numbers[place - 1] as number,
    change: ({ at: place }: PercentGoal) => worth[place - 1] as number,
    part: ({ at: place }: PercentGoal) =>
      (numbers[place - 1] as number) / intoFor((changes[place - 1] as Turn).percent),
  };
  const answer = goal === null ? null : answers[goal.of](goal);
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  if (errors.length > 0) return { ok: false, errors };
  const scene = { label, changes, numbers, worth, told, found, options, ...operations, goal };
  return { ok: true, scene: { ...scene, answer, answering } };
}
