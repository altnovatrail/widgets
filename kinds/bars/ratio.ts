// The mode of a ratio of bars: two amounts as strips of equal parts, "before" and "after" a change,
// each row of its own ratio, 2 : 3, then 5 : 6. One thing stays through the change: one of the two,
// both together, or how many more one is than the other. The parts of one row need not be as large
// as those of the other: a learner cuts every part of a row in as many, split, until what stays has
// as many parts in both rows; then every part is one size, the change is so many of them, and its
// number, told, gives one part. A learner taps an option too, choose. The goal, amount, asks the
// number of one part, or of one of the two, of both together or of the gap, before or after, worked
// out from the scene, whatever a move reaches: a state meets it where the option chosen is that
// number, or, with none chosen, where every part is one size — the size the goal asks, where it
// asks one part.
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
import { maxIdLength } from "../line/things.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { groupPattern, type Option, readLabel, readOptions } from "./scene.js";
import { maxNumber, type StripColor, stripColors } from "./strips.js";

/** The most parts one of the two has in a row, and into how many each part of a row is cut at most. */
export const maxRatio = 10;
export const maxSplit = 5;
/**
 * The most parts of a line a cut may make, 5.8 CSS px each on a phone's panel, which still tells its
 * lines apart; and the most at the cut the scene comes to, 12 px each, which a child counts.
 */
export const maxCells = 50;
export const maxCounted = 24;

/** The longest name of one of the two, in characters: a phone writes both beside each other. */
export const maxSideLabel = 14;

/** The words the other parts of the mode, its rows and what may stay go by, no kind's ID. */
export const reservedSides = [
  ...["option", "before", "after", "split", "change", "asked"],
  ...["both", "gap", "part"],
] as const;

export const rows = ["before", "after"] as const;
export type Row = (typeof rows)[number];

/** Two numbers, one of each of the two. */
export type Pair = readonly [number, number];

/** One of the two amounts, by its name and the colour of its strips, where the scene gives one. */
export interface Side {
  readonly id: string;
  readonly label: string;
  readonly color: StripColor | null;
}

/** What stays the same through the change: one of the two by its place, both together, or the gap. */
export type Stays = 0 | 1 | "both" | "gap";

/** What the goal asks: one part, or an amount of a row. */
export type RatioGoal =
  { readonly of: "part" } | { readonly of: 0 | 1 | "both" | "gap"; readonly at: Row };

/**
 * A scene of a ratio as the kind reads it: the parts of each row as its ratio says them; `split` the
 * fewest parts each is cut into that make every part one size, `cells` the parts then, `moved` by
 * how many of them the first of the two that changes grows, below 0 where it shrinks, `part` the
 * number of one. `answer` is the number the goal asks, `answering` the option whose ID it is.
 */
export interface RatioScene {
  readonly sides: readonly [Side, Side];
  readonly before: Pair;
  readonly after: Pair;
  readonly stays: Stays;
  readonly change: number;
  readonly options: readonly Option[] | null;
  readonly cuts: boolean;
  readonly goal: RatioGoal | null;
  readonly split: Readonly<Record<Row, number>>;
  readonly cells: Readonly<Record<Row, Pair>>;
  readonly moved: number;
  readonly part: number;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** Into how many each part of a row is cut, on a scene that plays split; the option, or null. */
export type RatioState = {
  readonly split?: { readonly before: number; readonly after: number };
  readonly chosen?: string | null;
};

/** Every part of a row cut into as many, 1 for none; a tap on an option. */
export type RatioMove =
  { readonly split: { readonly row: Row; readonly into: number } } | { readonly choose: string };

const refuse = (reason: string): Played<RatioState> => ({ ok: false, reason });

/** How many parts of a row what stays has. */
const staying = (parts: Pair, stays: Stays): number => {
  if (stays === "both") return parts[0] + parts[1];
  return stays === "gap" ? Math.abs(parts[0] - parts[1]) : parts[stays];
};

/** The parts of a row's longest line: both together where they stay, laid end to end. */
export const lineOf = (scene: Pick<RatioScene, "stays">, parts: Pair): number =>
  scene.stays === "both" ? parts[0] + parts[1] : Math.max(...parts);

/** Into how many a row's parts may be cut, so that a phone still tells the parts apart. */
export const splitsOf = (scene: Pick<RatioScene, "stays" | Row>, row: Row): number[] =>
  Array.from({ length: maxSplit }, (_, i) => i + 1).filter(
    (into) => lineOf(scene, scene[row]) * into <= maxCells,
  );

/** The cut of each row a state holds; what no move reaches counts as none. */
export function splitIn(scene: RatioScene, state: RatioState): Readonly<Record<Row, number>> {
  const value: unknown = isObject(state) ? state.split : undefined;
  const of = (row: Row): number => {
    const into: unknown = isObject(value) ? value[row] : undefined;
    return scene.cuts && typeof into === "number" && splitsOf(scene, row).includes(into) ? into : 1;
  };
  return { before: of("before"), after: of("after") };
}

/** The parts of a row at a cut. */
export const cellsAt = (scene: RatioScene, row: Row, into: number): Pair => [
  scene[row][0] * into,
  scene[row][1] * into,
];

/** Whether every part is one size at a cut of the rows: what stays has as many in both. */
export const isEven = (scene: RatioScene, split: Readonly<Record<Row, number>>): boolean =>
  staying(scene.before, scene.stays) * split.before ===
  staying(scene.after, scene.stays) * split.after;

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: RatioScene,
  split: Readonly<Record<Row, number>>,
  chosen: string | null,
): RatioState => ({
  ...(scene.cuts ? { split: { before: split.before, after: split.after } } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

function split(scene: RatioScene, state: RatioState, value: unknown): Played<RatioState> {
  if (!scene.cuts) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 2) return refuse("not-a-move");
  const { into } = value;
  const row = rows.find((one) => one === value.row);
  if (
    row === undefined ||
    typeof into !== "number" ||
    !Number.isInteger(into) ||
    into < 1 ||
    into > maxSplit
  ) {
    return refuse("not-a-move");
  }
  if (!splitsOf(scene, row).includes(into)) return refuse("too-thin");
  const now = splitIn(scene, state);
  if (now[row] === into) return refuse("cut-so");
  return { ok: true, state: stateOf(scene, { ...now, [row]: into }, chosenIn(scene, state)) };
}

/** Plays a move on a scene of a ratio. */
export function playRatio(
  scene: RatioScene,
  state: RatioState,
  move: RatioMove,
): Played<RatioState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "split")) return split(scene, state, m.split);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const done = choosing(scene, chosenIn(scene, state), m.choose);
  if (typeof done === "string") return refuse(done);
  return { ok: true, state: stateOf(scene, splitIn(scene, state), done.chosen) };
}

/** Each cut of each row, and each option. */
export const ratioMoves = (scene: RatioScene): readonly RatioMove[] => [
  ...(scene.cuts
    ? rows.flatMap((row) =>
        splitsOf(scene, row).map((into): RatioMove => ({ split: { row, into } })),
      )
    : []),
  ...(scene.options ?? []).map((option): RatioMove => ({ choose: option.id })),
];

export const ratioStart = (scene: RatioScene): RatioState =>
  stateOf(scene, { before: 1, after: 1 }, null);

export function ratioMeets(scene: RatioScene, state: RatioState): boolean {
  if (scene.goal === null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  const now = splitIn(scene, state);
  if (!scene.cuts || !isEven(scene, now)) return false;
  return scene.goal.of !== "part" || now.before === scene.split.before;
}

/**
 * The goal's key, a number, and what shows it: the parts of each row once every part is one size,
 * how many of them the change is, and the number of one.
 */
export function ratioAsk(scene: RatioScene): Ask<RatioState> {
  const { answer, cells, moved, part } = scene;
  if (answer === null) return { key: "fewest" };
  const witness = {
    before: [...cells.before],
    after: [...cells.after],
    moved: Math.abs(moved),
    part,
  };
  return { key: "value", value: answer, witness };
}

const at = "/ratio";

function readSide(
  value: unknown,
  path: string,
  errors: SceneError[],
  others: readonly Side[],
): Side | undefined {
  const members = object(value, path, errors, ["id", "label"], ["color"]);
  if (members === undefined) return undefined;
  const { id } = members;
  if (
    typeof id !== "string" ||
    id.length > maxIdLength ||
    !groupPattern.test(id) ||
    (reservedSides as readonly string[]).includes(id)
  ) {
    errors.push({
      path: pointer(path, "id"),
      message: `an ID of one of the two: 1 to ${maxIdLength} small letters and digits from a letter, and no word of the mode`,
    });
  } else if (others.some((other) => other.id === id)) {
    errors.push({ path: pointer(path, "id"), message: "an ID of its own" });
  }
  const label = readLabel(members.label, pointer(path, "label"), errors, maxSideLabel);
  const color = stripColors.find((one) => one === members.color) ?? null;
  if (members.color !== undefined && color === null) {
    errors.push({ path: pointer(path, "color"), message: `one of ${stripColors.join(", ")}` });
  }
  return { id: id as string, label: label ?? "", color };
}

function readSides(value: unknown, errors: SceneError[]): RatioScene["sides"] | undefined {
  const path = pointer(at, "kinds");
  const before = errors.length;
  const sides: Side[] = [];
  for (const [i, item] of (array(value, path, errors, 2, 2) ?? []).entries()) {
    const side = readSide(item, pointer(path, i), errors, sides);
    if (side !== undefined) sides.push(side);
  }
  const [first, second] = sides;
  if (errors.length > before || first === undefined || second === undefined) return undefined;
  // One named by its colour beside one that is not would be read as of no colour.
  if (
    first.color === second.color
      ? first.color !== null
      : null === first.color || null === second.color
  ) {
    errors.push({ path, message: "a colour of its own for each of the two, or for neither" });
    return undefined;
  }
  return [first, second];
}

function readPair(value: unknown, path: string, errors: SceneError[]): Pair | undefined {
  const [first, second] = (array(value, path, errors, 2, 2) ?? []).map((n, i) =>
    integer(n, pointer(path, i), errors, 1, maxRatio),
  );
  return first === undefined || second === undefined ? undefined : [first, second];
}

type Told = Pick<RatioScene, "sides" | "stays" | "change" | Row>;
type Worked = Pick<RatioScene, "split" | "cells" | "moved" | "part">;

/** Whether the first of the two changes: the second alone where the first stays. */
const changing = (stays: Stays): 0 | 1 => (stays === 0 ? 1 : 0);

/** What the two ratios and the change come to, or undefined with why they come to nothing. */
function worked(told: Told, errors: SceneError[]): Worked | undefined {
  const { before, after, stays, change } = told;
  const [then, now] = [staying(before, stays), staying(after, stays)];
  if (
    stays === "gap" &&
    (then === 0 || now === 0 || before[0] > before[1] !== after[0] > after[1])
  ) {
    errors.push({ path: pointer(at, "stays"), message: "a gap the same way in both rows" });
    return undefined;
  }
  const whole = lcm(then, now);
  const split = { before: whole / then, after: whole / now };
  if (Math.max(split.before, split.after) > maxSplit) {
    const message = `ratios that come to one size of part by a cut into 1 to ${maxSplit}`;
    errors.push({ path: at, message });
    return undefined;
  }
  const cells = {
    before: before.map((n) => n * split.before) as unknown as Pair,
    after: after.map((n) => n * split.after) as unknown as Pair,
  };
  if (Math.max(lineOf(told, cells.before), lineOf(told, cells.after)) > maxCounted) {
    errors.push({ path: at, message: `at most ${maxCounted} parts of one size in a line` });
    return undefined;
  }
  const one = changing(stays);
  const moved = cells.after[one] - cells.before[one];
  if (moved === 0) {
    errors.push({ path: pointer(at, "after"), message: "a ratio the change makes another" });
    return undefined;
  }
  const part = change / Math.abs(moved);
  if (!Number.isInteger(part)) {
    errors.push({ path: pointer(at, "change"), message: "a whole number of things in a part" });
    return undefined;
  }
  if (Math.max(...rows.map((row) => cells[row][0] + cells[row][1])) * part > maxNumber) {
    errors.push({ path: pointer(at, "change"), message: `amounts to ${maxNumber}` });
    return undefined;
  }
  return { split, cells, moved, part };
}

/** The place of one of the two by its ID, or the word itself. */
const named = (sides: RatioScene["sides"], word: string): 0 | 1 | "both" | "gap" => {
  if (word === "both" || word === "gap") return word;
  return sides[0].id === word ? 0 : 1;
};

function readGoal(
  value: unknown,
  sides: RatioScene["sides"] | undefined,
  errors: SceneError[],
): RatioGoal | null {
  if (value === undefined) return null;
  const path = pointer("/goal", "amount");
  const members = object(value, "/goal", errors, ["amount"]);
  const amount = members && object(members.amount, path, errors, ["of"], ["at"]);
  if (amount === undefined || sides === undefined) return null;
  const all = [...sides.map(({ id }) => id), "both", "gap", "part"];
  const of = string(amount.of, pointer(path, "of"), errors, all, `one of ${all.join(", ")}`);
  if (of === undefined) return null;
  if (of === "part") {
    if (amount.at !== undefined) {
      errors.push({ path: pointer(path, "at"), message: "no row beside one part" });
    }
    return { of };
  }
  const row = string(amount.at, pointer(path, "at"), errors, rows, "before or after");
  return row === undefined ? null : { of: named(sides, of), at: row as Row };
}

/** The number of an amount of a row, or of one part. */
export function amountOf({ cells, part }: Worked, goal: RatioGoal): number {
  return goal.of === "part" ? part : staying(cells[goal.at], goal.of) * part;
}

/**
 * A scene of a ratio read, or every error it names: of its form, or of its numbers — two ratios that
 * come to one size of part by no small cut, a change that is no whole number in a part, options none
 * of which is the answer.
 */
export function readRatio(input: unknown): Read<RatioScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["ratio"], ["operations", "goal"]);
  const must = ["kinds", "before", "after", "stays", "change"];
  const members: Members | undefined = root && object(root.ratio, at, errors, must, ["options"]);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const sides = readSides(members.kinds, errors);
  const before = readPair(members.before, pointer(at, "before"), errors);
  const after = readPair(members.after, pointer(at, "after"), errors);
  const change = integer(members.change, pointer(at, "change"), errors, 1, maxNumber);
  const words = [...(sides ?? []).map(({ id }) => id), "both", "gap"];
  const stays =
    sides &&
    string(members.stays, pointer(at, "stays"), errors, words, `one of ${words.join(", ")}`);
  const options =
    members.options === undefined
      ? null
      : readOptions(members.options, errors, pointer(at, "options"));
  const operations =
    root.operations === undefined
      ? {}
      : object(root.operations, "/operations", errors, [], ["split"]);
  if (operations?.split !== undefined) object(operations.split, "/operations/split", errors, []);
  const goal = readGoal(root.goal, sides, errors);
  if (
    errors.length > 0 ||
    sides === undefined ||
    before === undefined ||
    after === undefined ||
    change === undefined ||
    stays === undefined ||
    options === undefined
  ) {
    return { ok: false, errors };
  }
  const told: Told = { sides, before, after, change, stays: named(sides, stays) };
  const comes = worked(told, errors);
  if (comes === undefined) return { ok: false, errors };
  const answer = goal === null ? null : amountOf(comes, goal);
  if (answer === 0) {
    errors.push({ path: "/goal/amount", message: "an amount of 1 or more" });
    return { ok: false, errors };
  }
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  if (errors.length > 0) return { ok: false, errors };
  const cuts = operations?.split !== undefined;
  if (cuts && comes.split.before === 1 && comes.split.after === 1) {
    // With nothing to cut, the start would meet a goal the learner has not touched.
    const message = "a cut only where the parts of the rows are not one size yet";
    return { ok: false, errors: [{ path: "/operations/split", message }] };
  }
  return { ok: true, scene: { ...told, ...comes, options, cuts, goal, answer, answering } };
}
