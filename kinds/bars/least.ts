// The mode of the least there can be of bars: two or three strips of whole units to one scale, the
// first at least so many, each next one more than so many times the one before, and how many there are
// in all. A learner makes a strip a unit longer or shorter, lengthen; lay lays every strip at once, as
// a fork's option does, no tap. The strips begin at exactly so many times, which is not more yet, so
// the least of each is the learner's to find. A tap on an option chooses it. The goal, bound, asks
// the least a strip or all of them can be, what is left to place once all stand at their least, how
// long a strip is once everything is placed, or the most it can be, worked out from the scene by every
// way to place the total, whatever a move reaches.
import { array, integer, type Members, object, pointer } from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import { isWhole, readAs, readAsks, readPlays, rightStates, soleMove } from "./asking.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { type Option, readLabel, readOptions } from "./scene.js";

/** How many strips a scene lays, and how many units they have in all. */
export const minLines = 2;
export const maxLines = 3;
export const minTotal = 3;
export const maxTotal = 50;
/** The most a first strip has at least, and the most times a strip is more than the one before. */
export const maxFrom = 20;
export const minTimes = 2;
export const maxTimes = 9;
/** How many units past the total the strips may be laid: a longer first asks for that much more. */
export const SLACK = 6;
/** The longest name of a strip, in characters: a phone writes it beside two buttons. */
export const maxLineLabel = 12;
/** The most states the strips and the options may have: the kind's own limit. */
export const maxLaid = 5_000;

/** What the goal asks: the least, what is left to place, a strip's length, the most it can be. */
export const boundAsks = ["least", "left", "row", "most"] as const;
export type BoundAsk = (typeof boundAsks)[number];

/** A strip: at least so many, or more than so many times the one before. */
export interface Line {
  readonly label: string;
  /** Of the first, the least it is; of a next one, how many times the one before it passes. */
  readonly n: number;
}

/**
 * A scene of the least there can be as the kind reads it: `begins` the strips at exactly so many
 * times, `least` each at its least. The goal's `row` is a strip by its place from 1. `answer` is the
 * number the goal asks, `answering` the option whose ID it is, `placed` every way to place the total
 * that answers a goal of it.
 */
export interface LeastScene {
  readonly lines: readonly Line[];
  readonly total: number;
  readonly begins: readonly number[];
  readonly least: readonly number[];
  readonly lengthens: boolean;
  readonly options: readonly Option[] | null;
  readonly goal: { readonly of: BoundAsk; readonly row: number | null } | null;
  readonly answer: number | null;
  readonly answering: string | null;
  readonly placed: readonly (readonly number[])[];
}

/** How long each strip is; the option chosen. */
export type LeastState = {
  readonly lengths?: readonly number[];
  readonly chosen?: string | null;
};

/** A strip so many units longer, or, below 0, shorter; every strip laid; a tap on an option. */
export type LeastMove =
  | { readonly lengthen: { readonly row: number; readonly count: number } }
  | { readonly lay: readonly number[] }
  | { readonly choose: string };

const refuse = (reason: string): Played<LeastState> => ({ ok: false, reason });

export const sumOf = (lengths: readonly number[]): number => lengths.reduce((sum, n) => sum + n, 0);

/** The least a strip can be by its place from 0, as the one before it stands. */
export const leastBeside = (
  { lines }: Pick<LeastScene, "lines">,
  lengths: readonly number[],
  i: number,
): number => {
  const { n } = lines[i] as Line;
  return i === 0 ? n : n * (lengths[i - 1] as number) + 1;
};

/** The shortest a strip is ever laid: a unit under where it begins. */
const floorOf = ({ begins }: Pick<LeastScene, "begins">): number[] =>
  begins.map((n) => Math.max(1, n - 1));

/** Why the strips are not laid so long, or null. */
function outside(scene: LeastScene, lengths: readonly number[]): string | null {
  const floor = floorOf(scene);
  if (lengths.some((length, i) => length < (floor[i] as number))) return "too-few";
  return sumOf(lengths) > scene.total + SLACK ? "no-room" : null;
}

/** How long a state holds the strips; what no move reaches counts as the start. */
export function lengthsOf(scene: LeastScene, state: unknown): readonly number[] {
  const value: unknown = (state as LeastState | null)?.lengths;
  const laid =
    scene.lengthens &&
    Array.isArray(value) &&
    value.length === scene.lines.length &&
    value.every(isWhole);
  return laid && outside(scene, value) === null ? value : scene.begins;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: LeastScene,
  lengths: readonly number[],
  chosen: string | null,
): LeastState => ({
  ...(scene.lengthens ? { lengths: [...lengths] } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

/** A list of whole numbers, or null. */
const wholeList = (value: unknown): readonly number[] | null =>
  Array.isArray(value) && value.every(isWhole) ? value : null;

/** The strips once one is made longer or shorter, or null for what names none. */
function lengthened(lengths: readonly number[], value: unknown): readonly number[] | null {
  const members = object(value, "", [], ["row", "count"]);
  const { row, count } = members ?? {};
  if (!isWhole(row) || !isWhole(count) || Object.keys(value as object).length !== 2) return null;
  if (count === 0 || Math.abs(count) > maxTotal || row < 1 || row > lengths.length) return null;
  return lengths.map((length, i) => (i === row - 1 ? length + count : length));
}

/** Plays a move on the least there can be. */
export function playLeast(
  scene: LeastScene,
  state: LeastState,
  move: LeastMove,
): Played<LeastState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const [lengths, chosen] = [lengthsOf(scene, state), chosenIn(scene, state)];
  if (name === "choose") {
    const done = choosing(scene, chosen, value);
    return typeof done === "string"
      ? refuse(done)
      : { ok: true, state: stateOf(scene, lengths, done.chosen) };
  }
  if (name !== "lengthen" && name !== "lay") return refuse("not-a-move");
  if (!scene.lengthens) return refuse("op-not-in-scene");
  const laid = name === "lengthen" ? lengthened(lengths, value) : wholeList(value);
  if (laid === null || laid.length !== scene.lines.length) return refuse("not-a-move");
  const why = outside(scene, laid);
  return why === null ? { ok: true, state: stateOf(scene, laid, chosen) } : refuse(why);
}

/** Each strip a unit longer, each a unit shorter, and each option. */
export const leastMoves = (scene: LeastScene): readonly LeastMove[] => [
  ...(scene.lengthens
    ? scene.lines.flatMap((_, i): LeastMove[] => [
        { lengthen: { row: i + 1, count: 1 } },
        { lengthen: { row: i + 1, count: -1 } },
      ])
    : []),
  ...(scene.options ?? []).map((option): LeastMove => ({ choose: option.id })),
];

export const leastStart = (scene: LeastScene): LeastState => stateOf(scene, scene.begins, null);

const same = (a: readonly number[], b: readonly number[]): boolean => a.every((n, i) => n === b[i]);

/** The ways the strips may lie that meet the goal. */
function rightLengths({ goal, least, placed }: LeastScene): readonly (readonly number[])[] {
  if (goal === null) return [];
  if (goal.of === "row" || goal.of === "most") return placed;
  // Of the least of one strip alone the others say nothing, so its option alone answers it.
  return goal.row === null ? [least] : [];
}

export function leastMeets(scene: LeastScene, state: LeastState): boolean {
  if (scene.goal === null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  const lengths = lengthsOf(scene, state);
  return scene.lengthens && rightLengths(scene).some((right) => same(right, lengths));
}

/** The goal's key, a number, and what shows it: each strip's least, them together, what is left. */
export function leastAsk(scene: LeastScene): Ask<LeastState> {
  const { answer, least, total, lengthens } = scene;
  if (answer === null) return { key: "fewest" };
  const together = sumOf(least);
  const right = lengthens ? rightLengths(scene).map((one) => stateOf(scene, one, null)) : [];
  const witness = { least: [...least], together, left: total - together, ...rightStates(right) };
  return { key: "value", value: answer, witness };
}

/** Every way to place the total so that each strip is as long as its rule asks. */
export function placings(scene: Pick<LeastScene, "lines" | "total">): number[][] {
  const { lines, total } = scene;
  const ways = (laid: readonly number[], left: number): number[][] => {
    const i = laid.length;
    const from = leastBeside(scene, laid, i);
    if (i === lines.length - 1) return left >= from ? [[...laid, left]] : [];
    const out: number[][] = [];
    for (let n = from; n < left; n++) out.push(...ways([...laid, n], left - n));
    return out;
  };
  return ways([], total);
}

const at = "/least";

function readLines(value: unknown, errors: SceneError[]): Line[] | undefined {
  const path = pointer(at, "rows");
  const before = errors.length;
  const lines: Line[] = [];
  for (const [i, item] of (array(value, path, errors, minLines, maxLines) ?? []).entries()) {
    const own = pointer(path, i);
    const name = i === 0 ? "from" : "times";
    const members = object(item, own, errors, ["label", name]);
    if (members === undefined) continue;
    const label = readLabel(members.label, pointer(own, "label"), errors, maxLineLabel);
    const [fewest, most] = i === 0 ? [1, maxFrom] : [minTimes, maxTimes];
    const n = integer(members[name], pointer(own, name), errors, fewest, most);
    if (label !== undefined && n !== undefined) lines.push({ label, n });
  }
  return errors.length > before ? undefined : lines;
}

/** The strips as they begin, each exactly so many times the one before. */
function beginsOf(lines: readonly Line[]): number[] {
  const out: number[] = [];
  for (const { n } of lines) out.push(n * (out.at(-1) ?? 1));
  return out;
}

/** How many ways the strips may be laid: the units past the shortest shared among them, or left. */
function laidWays(floor: readonly number[], most: number): number {
  const free = most - sumOf(floor);
  // A figurate number, whole at every step.
  return floor.reduce((ways, _, i) => (ways * (free + i + 1)) / (i + 1), 1);
}

function readGoal(
  value: unknown,
  rows: number,
  errors: SceneError[],
): LeastScene["goal"] | undefined {
  const asks = readAsks(value, "bound", boundAsks, errors, ["row"]);
  if (asks === null) return null;
  const { of, members } = asks;
  const path = "/goal/bound";
  if (members.row === undefined) {
    if (of === "row" || of === "most")
      errors.push({ path, message: 'the member "row" is missing' });
    return { of, row: null };
  }
  if (of === "left") errors.push({ path: `${path}/row`, message: "no row of what is left" });
  const row = integer(members.row, `${path}/row`, errors, 1, rows);
  return row === undefined ? undefined : { of, row };
}

/** The number a goal asks, with the ways to place the total that answer it. */
function answerOf(
  goal: NonNullable<LeastScene["goal"]>,
  scene: Pick<LeastScene, "lines" | "total" | "least">,
  errors: SceneError[],
): Pick<LeastScene, "answer" | "placed"> {
  const { least, total } = scene;
  const at = (goal.row ?? 1) - 1;
  if (goal.of === "least") {
    return { answer: goal.row === null ? sumOf(least) : (least[at] as number), placed: [] };
  }
  if (goal.of === "left") {
    const left = total - sumOf(least);
    if (left === 0) errors.push({ path: "/least/total", message: "more than the least in all" });
    return { answer: left, placed: [] };
  }
  const placed = placings(scene);
  const long = placed.map((lengths) => lengths[at] as number);
  const answer = Math.max(...long);
  if (goal.of === "row" && long.some((n) => n !== answer)) {
    const message = "a total that leaves the strip asked one length";
    errors.push({ path: "/least/total", message });
  }
  return { answer, placed: placed.filter((lengths) => lengths[at] === answer) };
}

/**
 * A scene of the least there can be read, or every error it names: of its form, or of its numbers — a
 * total short of the least of every strip, one that leaves the strip asked more than one length,
 * strips that may be laid in too many ways, options none of which is the answer.
 */
export function readLeast(input: unknown): Read<LeastScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["least"], ["operations", "goal"]);
  const members: Members | undefined =
    root && object(root.least, at, errors, ["rows", "total"], ["options"]);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const lines = readLines(members.rows, errors);
  const total = integer(members.total, pointer(at, "total"), errors, minTotal, maxTotal);
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const goal = readGoal(root.goal, lines?.length ?? maxLines, errors);
  const plays = readPlays(root.operations, ["lengthen"], errors);
  if (lines === undefined || total === undefined || goal === undefined)
    return { ok: false, errors };
  const begins = beginsOf(lines);
  const least: number[] = [];
  for (const i of lines.keys()) least.push(leastBeside({ lines }, least, i));
  if (sumOf(least) > total) {
    const message = `room for the least of every strip, ${sumOf(least)} in all`;
    errors.push({ path: pointer(at, "total"), message });
    return { ok: false, errors };
  }
  const lengthens = plays.lengthen !== undefined;
  const ways = laidWays(floorOf({ begins }), total + SLACK) * ((options?.length ?? 0) + 1);
  if (lengthens && ways > maxLaid) {
    const message = `strips that may be laid in ${maxLaid} ways at most, the options counted`;
    errors.push({ path: "/operations/lengthen", message });
  }
  const asked =
    goal === null ? { answer: null, placed: [] } : answerOf(goal, { lines, total, least }, errors);
  const answering = answeringOf(options, asked.answer, pointer(at, "options"), errors);
  const scene = { lines, total, begins, least, lengthens, options, goal, ...asked, answering };
  return readAs(scene, errors);
}
