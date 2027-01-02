// The mode of a point moved of bars: two strips to one scale, a number as one share and the number
// its point moved makes as ten such shares, or, two places on, as one and ninety-nine more. What is
// told is the gap between the two, or both together. A learner paints the shares the told number
// covers, mark — of the gap from the end of the long strip back to the share touched, of both from
// the short strip on to it —, and writes a number on every share, write; a tap on an option chooses
// it; suppose tries a number at the "?", as a fork's option plays it, no tap. Every number of the
// scene, of a move, of a state and of the key is whole, of tenths or hundredths as the scene says: a
// decimal is only how the widget writes one. The goal, shifted, asks how many shares the told number
// covers, one share or the long strip, worked out from the scene, whatever a move reaches.
import { array, integer, type Members, object, pointer } from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import {
  asideOf,
  askedIn,
  isWhole,
  readAs,
  readAsks,
  readPlays,
  readRising,
  rightStates,
  soleMove,
  supposing,
} from "./asking.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { maxOptions, minOptions, type Option, readLabel } from "./scene.js";
import { maxNumber } from "./strips.js";

/** The longest name of a strip, in characters: a phone writes the strip's number beside it. */
export const maxTenfoldLabel = 20;
/** How many numbers a scene offers to write. */
export const minWritten = 2;
export const maxWritten = 6;

/** What is told: by how much the long strip passes the short one, or what both make together. */
export const tenfoldTells = ["gap", "both"] as const;
export type TenfoldTells = (typeof tenfoldTells)[number];

/** What the goal asks: the shares the told number covers, one share, or the long strip. */
export const shiftedAsks = ["shares", "one", "ten"] as const;
export type ShiftedAsk = (typeof shiftedAsks)[number];

/** How many digits after the point a scene's numbers have: they count tenths, or hundredths. */
export type Places = 1 | 2;

/**
 * A scene of a point moved as the kind reads it: `times` how many shares the long strip is, 10 or
 * 100; `bites` the pieces it is drawn in, from its left end, by their shares; `covers` how many
 * shares the told number covers, `one` the number of a share. `answer` is the number the goal asks,
 * `answering` the option of it.
 */
export interface TenfoldScene {
  readonly names: readonly [string, string];
  readonly places: Places;
  readonly times: 10 | 100;
  readonly bites: readonly number[];
  readonly tells: TenfoldTells;
  readonly told: number;
  readonly covers: number;
  readonly one: number;
  readonly marks: boolean;
  readonly numbers: readonly number[] | null;
  readonly suppose: boolean;
  /** Each by its number in figures, which is its label where a count is asked. */
  readonly options: readonly Option[] | null;
  readonly goal: ShiftedAsk | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** The shares painted; the number written on each; one supposed; the option chosen. */
export type TenfoldState = {
  readonly marked?: number;
  readonly written?: number | null;
  readonly supposed?: { readonly asked: number } | null;
  readonly chosen?: string | null;
};

/**
 * So many shares painted, or none by the same number; a number written on every share, or let go by
 * the same; one supposed; a tap on an option.
 */
export type TenfoldMove =
  | { readonly mark: number }
  | { readonly write: number }
  | { readonly suppose: { readonly asked: number } }
  | { readonly choose: string };

const refuse = (reason: string): Played<TenfoldState> => ({ ok: false, reason });

/**
 * How many shares are painted once each piece is touched, in the order they are painted: of a gap the
 * long strip's pieces from its end, of both the short strip and then the long one's from its start.
 */
export function marksOf({
  bites,
  tells,
}: Pick<TenfoldScene, "bites" | "tells">): readonly number[] {
  const order = tells === "gap" ? [...bites].reverse() : [1, ...bites];
  let sum = 0;
  return order.map((shares) => {
    sum += shares;
    return sum;
  });
}

/** How many shares a state holds painted; what no touch paints counts as none. */
export function markedOf(scene: TenfoldScene, state: unknown): number {
  const value: unknown = (state as TenfoldState | null)?.marked;
  return scene.marks && isWhole(value) && marksOf(scene).includes(value) ? value : 0;
}

/** The number a state holds written on every share, or null, as under one supposed in its place. */
export function writtenOf(scene: TenfoldScene, state: unknown): number | null {
  if (askedIn(scene, state) !== null) return null;
  const value: unknown = (state as TenfoldState | null)?.written;
  return scene.numbers?.find((n) => n === value) ?? null;
}

export const shiftSupposed = (scene: TenfoldScene, state: unknown): number | null =>
  askedIn(scene, state);

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: TenfoldScene,
  marked: number,
  written: number | null,
  chosen: string | null,
  supposed: number | null = null,
): TenfoldState => ({
  ...(scene.marks ? { marked } : {}),
  ...(scene.numbers === null ? {} : { written }),
  ...asideOf(scene, chosen, supposed),
});

/** Plays a move on a point moved; a number supposed is let go by every other move. */
export function playTenfold(
  scene: TenfoldScene,
  state: TenfoldState,
  move: TenfoldMove,
): Played<TenfoldState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const [marked, written] = [markedOf(scene, state), writtenOf(scene, state)];
  const chosen = chosenIn(scene, state);
  switch (name) {
    case "mark":
      if (!scene.marks) return refuse("op-not-in-scene");
      if (!isWhole(value) || value < 1) return refuse("not-a-move");
      if (!marksOf(scene).includes(value)) return refuse("no-share");
      return { ok: true, state: stateOf(scene, marked === value ? 0 : value, written, chosen) };
    case "write":
      if (scene.numbers === null) return refuse("op-not-in-scene");
      if (!isWhole(value)) return refuse("not-a-move");
      if (!scene.numbers.includes(value)) return refuse("no-number");
      return {
        ok: true,
        state: stateOf(scene, marked, written === value ? null : value, chosen),
      };
    case "suppose": {
      const asked = supposing(scene, value);
      return typeof asked === "string"
        ? refuse(asked)
        : { ok: true, state: stateOf(scene, marked, null, null, asked) };
    }
    case "choose": {
      const done = choosing(scene, chosen, value);
      return typeof done === "string"
        ? refuse(done)
        : { ok: true, state: stateOf(scene, marked, written, done.chosen) };
    }
    default:
      return refuse("not-a-move");
  }
}

/** Each run of shares a touch paints, each number to write, and each option. */
export const tenfoldMoves = (scene: TenfoldScene): readonly TenfoldMove[] => [
  ...(scene.marks ? marksOf(scene).map((mark): TenfoldMove => ({ mark })) : []),
  ...(scene.numbers ?? []).map((write): TenfoldMove => ({ write })),
  ...(scene.options ?? []).map((option): TenfoldMove => ({ choose: option.id })),
];

export const tenfoldStart = (scene: TenfoldScene): TenfoldState => stateOf(scene, 0, null, null);

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const tenfoldGraphState = (scene: TenfoldScene, state: TenfoldState): TenfoldState =>
  shiftSupposed(scene, state) === null
    ? state
    : stateOf(scene, markedOf(scene, state), writtenOf(scene, state), chosenIn(scene, state));

export function tenfoldMeets(scene: TenfoldScene, state: TenfoldState): boolean {
  if (scene.goal === null || shiftSupposed(scene, state) !== null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  return scene.goal === "shares"
    ? markedOf(scene, state) === scene.covers
    : writtenOf(scene, state) === scene.one;
}

/** The states that meet the goal with no option chosen: whatever else the learner did stands by. */
function rightOf(scene: TenfoldScene): TenfoldState[] {
  const marks = scene.marks ? [0, ...marksOf(scene)] : [0];
  const written = [null, ...(scene.numbers ?? [])];
  return marks
    .flatMap((marked) => written.map((n) => stateOf(scene, marked, n, null)))
    .filter((state) => tenfoldMeets(scene, state));
}

/** The goal's key, a whole number of the scene's tenths or hundredths, or of shares; what shows it. */
export function tenfoldAsk(scene: TenfoldScene): Ask<TenfoldState> {
  const { answer, covers, one, times } = scene;
  if (answer === null) return { key: "fewest" };
  const witness = { shares: covers, one, ten: one * times, ...rightStates(rightOf(scene)) };
  return { key: "value", value: answer, witness };
}

const at = "/tenfold";

function readNames(value: unknown, errors: SceneError[]): [string, string] | undefined {
  const path = pointer(at, "names");
  const [one, ten] = (array(value, path, errors, 2, 2) ?? []).map((name, i) =>
    readLabel(name, pointer(path, i), errors, maxTenfoldLabel),
  );
  return one === undefined || ten === undefined ? undefined : [one, ten];
}

/** The options, each a number alone: the widget writes it, so none is written in another language. */
function readNumbers(value: unknown, errors: SceneError[]): Option[] | null {
  if (value === undefined) return null;
  const path = pointer(at, "options");
  const options: Option[] = [];
  for (const [i, item] of (array(value, path, errors, minOptions, maxOptions) ?? []).entries()) {
    const own = pointer(path, i);
    const members = object(item, own, errors, ["id"]);
    if (members === undefined) continue;
    const { id } = members;
    const n = typeof id === "string" && /^[1-9]\d{0,4}$/.test(id) ? Number(id) : 0;
    if (n < 1 || n > maxNumber) {
      const message = `a whole number from 1 to ${maxNumber} in figures, with no point`;
      errors.push({ path: pointer(own, "id"), message });
    } else if (options.some((other) => other.id === id)) {
      errors.push({ path: pointer(own, "id"), message: "an option's ID of its own" });
    } else {
      options.push({ id: String(n), label: String(n) });
    }
  }
  return options;
}

/** What is told, one of the two, or undefined. */
function readTold(
  members: Members,
  errors: SceneError[],
): { readonly tells: TenfoldTells; readonly told: number } | undefined {
  const given = tenfoldTells.filter((name) => members[name] !== undefined);
  const [tells] = given;
  if (tells === undefined || given.length > 1) {
    errors.push({ path: at, message: "one number told, gap or both" });
    return undefined;
  }
  const told = integer(members[tells], pointer(at, tells), errors, 1, maxNumber);
  return told === undefined ? undefined : { tells, told };
}

/** How many shares the told number covers and what one is, or undefined with why it is none. */
function worked(
  { tells, told }: { readonly tells: TenfoldTells; readonly told: number },
  times: number,
  errors: SceneError[],
): Pick<TenfoldScene, "covers" | "one"> | undefined {
  const covers = tells === "gap" ? times - 1 : times + 1;
  const one = told / covers;
  if (!Number.isInteger(one) || one * times > maxNumber) {
    const message = `${covers} times a whole number, which ${times} times is ${maxNumber} at most`;
    errors.push({ path: pointer(at, tells), message });
    return undefined;
  }
  return { covers, one };
}

/**
 * A scene of a point moved read, or every error it names: of its form, or of its numbers — a told
 * number that is no whole number of shares, options none of which is the answer, numbers to write
 * none of which is a share.
 */
export function readTenfold(input: unknown): Read<TenfoldScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["tenfold"], ["operations", "goal"]);
  const may = ["by", ...tenfoldTells, "options"];
  const members = root && object(root.tenfold, at, errors, ["names", "places"], may);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const names = readNames(members.names, errors);
  const places = integer(members.places, pointer(at, "places"), errors, 1, 2);
  const by = members.by === undefined ? 1 : integer(members.by, pointer(at, "by"), errors, 1, 2);
  const told = readTold(members, errors);
  const options = readNumbers(members.options, errors);
  const goal = readAsks(root.goal, "shifted", shiftedAsks, errors)?.of ?? null;
  const plays = readPlays(root.operations, ["mark", "suppose"], errors, ["write"]);
  const [marks, suppose] = [plays.mark !== undefined, plays.suppose !== undefined];
  let numbers: number[] | null = null;
  const own = "/operations/write";
  if (plays.write !== undefined) {
    const write = object(plays.write, own, errors, ["numbers"]);
    const bounds = [minWritten, maxWritten] as const;
    if (write !== undefined) {
      numbers = readRising(write.numbers, pointer(own, "numbers"), errors, bounds);
    }
  }
  if (suppose && goal !== "one" && goal !== "ten") {
    const message = "a goal that asks one share or the long strip beside it";
    errors.push({ path: "/operations/suppose", message });
  }
  if (names === undefined || places === undefined || by === undefined || told === undefined) {
    return { ok: false, errors };
  }
  const times = by === 1 ? 10 : 100;
  const comes = worked(told, times, errors);
  if (comes === undefined) return { ok: false, errors };
  const { covers, one } = comes;
  if (numbers !== null && !numbers.includes(one)) {
    errors.push({ path: pointer(own, "numbers"), message: "the number of a share among them" });
  }
  const answers = { shares: covers, one, ten: one * times };
  const answer = goal === null ? null : answers[goal];
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  const bites = by === 1 ? Array.from({ length: 10 }, () => 1) : [1, 99];
  const scene = { names, places: places as Places, times, bites, ...told, ...comes } as const;
  const played = { marks, numbers, suppose, options, goal, answer, answering };
  return readAs({ ...scene, ...played }, errors);
}
