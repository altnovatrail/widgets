// Paper that opens fold by fold: where the scene's paper says so, the punch leaves it folded, and a
// move of its own opens the last fold not opened yet, the holes copied across its line, until the
// sheet lies open. Which fold is the last the places of the cells do not tell, so the state keeps
// the folds in their order, the places punched and how many folds are opened, and where each cell
// lies, and each hole, is worked out anew from them. Folds come first, then the punches, then the
// openings: a fold after a punch, a punch once a fold is opened and an opening before a punch are
// refused — the last is what the undo does —, and where the scene draws its lines, every one is
// folded before the first punch. So the states are few: the folds, the punches of the whole packet
// and one more state for each fold opened.
import { isObject } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import { drawnNow, folded, type PaperLine, sides, under } from "./folds.js";
import { cellAt, cellName, type Sheet, type State } from "./sheet.js";

/** The most punches a scene's paper takes, as a statement punches. */
export const maxPunches = 4;

/** The most folds of any sheet: each takes a row or a column at least off the paper's 26 by 26. */
export const maxFolds = 50;

/** A fold as a state and a goal write it: its line and the part laid over. */
export interface Fold {
  readonly line: string;
  readonly lay: string;
}

/** Paper a state keeps by its folds, with where its cells lie. */
export interface Kept {
  readonly folds: readonly Fold[];
  /** The places punched, by index, in reading order. */
  readonly punches: readonly number[];
  /** How many folds are opened, the last first. */
  readonly opened: number;
  /** Where each cell of the sheet lay when every fold was made, by index, -1 for a hole. */
  readonly packed: readonly number[];
  /** Where each cell lies now, with the folds opened so far. */
  readonly places: readonly number[];
}

/** What the rules of such paper take of the scene. */
export interface UnfoldOptions {
  /** The sheet's lines, by the order of the moves. */
  readonly lines: readonly PaperLine[];
  readonly drawn?: readonly PaperLine[];
  /** The most punches the paper takes. */
  readonly punches: number;
}

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** Each cell on its own place, -1 for a hole. */
const flat = (sheet: Sheet): number[] =>
  Array.from({ length: sheet.rows * sheet.cols }, (_, cell) => (sheet.holes.has(cell) ? -1 : cell));

const lineNamed = (name: string): PaperLine | undefined => {
  const k = Number(name.slice(1));
  return /^[vh][1-9]\d?$/.test(name) ? { name, vertical: name.startsWith("v"), k } : undefined;
};

/** Where the cells lie after the folds, or undefined where one is no fold the paper takes. */
function placesAfter(sheet: Sheet, folds: readonly Fold[]): number[] | undefined {
  let places = flat(sheet);
  for (const { line: name, lay } of folds) {
    const line = lineNamed(name);
    const after = line === undefined ? "no-line" : folded(sheet, places, line, lay, undefined);
    if (typeof after === "string") return undefined;
    places = after;
  }
  return places;
}

/** The folds a state writes, or undefined where one is not a line and a part. */
function foldsOf(value: unknown): Fold[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const folds = value.flatMap((item): Fold[] =>
    isObject(item) &&
    Object.keys(item).length === 2 &&
    typeof item.line === "string" &&
    typeof item.lay === "string"
      ? [{ line: item.line, lay: item.lay }]
      : [],
  );
  return folds.length === value.length ? folds : undefined;
}

/**
 * The paper a state keeps by its folds, or undefined where it keeps none so, or none the rules
 * reach: a fold the paper does not take, a place punched twice, out of order or with no paper, two
 * places punched with no fold made, or a fold opened that was not made or before any punch. A state from outside the kind may hold one.
 */
export function keptOf(sheet: Sheet, state: State): Kept | undefined {
  const paper = state.paper;
  if (!isObject(paper) || Object.keys(paper).length !== 3) return undefined;
  const folds = foldsOf(paper.folds);
  const { punches: named, opened } = paper;
  if (folds === undefined || !Array.isArray(named) || typeof opened !== "number") return undefined;
  const packed = placesAfter(sheet, folds);
  const punches = named.flatMap((name) => {
    const place = typeof name === "string" ? cellAt(sheet, name) : undefined;
    return place === undefined || packed?.includes(place) !== true ? [] : [place];
  });
  const inOrder = punches.every((place, i) => i === 0 || place > (punches[i - 1] as number));
  if (
    packed === undefined ||
    punches.length !== named.length ||
    !inOrder ||
    !Number.isInteger(opened) ||
    opened < 0 ||
    opened > (punches.length === 0 ? 0 : folds.length) ||
    (folds.length === 0 && punches.length > 1)
  ) {
    return undefined;
  }
  const places = opened === 0 ? packed : placesAfter(sheet, folds.slice(0, folds.length - opened));
  return places === undefined ? undefined : { folds, punches, opened, packed, places };
}

/** Whether the paper is punched and every fold of it opened. */
export const isOpen = (kept: Kept): boolean =>
  kept.punches.length > 0 && kept.opened === kept.folds.length;

/**
 * The places that show a hole as the paper lies now, each with the place its punch went through.
 * The cells that lie on one place now lay on one place when the punch came, so a hole there goes
 * through every layer.
 */
export function holesNow(kept: Kept): ReadonlyMap<number, number> {
  const holes = new Map<number, number>();
  kept.packed.forEach((place, cell) => {
    if (kept.punches.includes(place)) holes.set(kept.places[cell] as number, place);
  });
  return new Map([...holes].sort(([a], [b]) => a - b));
}

const keptJson = (sheet: Sheet, folds: readonly Fold[], punches: readonly number[], opened = 0) =>
  ({
    folds: folds.map(({ line, lay }) => ({ line, lay })),
    punches: punches.map((place) => cellName(sheet, place)),
    opened,
  }) satisfies Json;

/** How many moves laid such paper: its folds, its punches and the folds opened. */
export const keptSteps = ({ folds, punches, opened }: Kept): number =>
  folds.length + punches.length + opened;

/** The paper such a scene starts with: open, neither folded nor punched. */
export const keptStart: Json = { folds: [], punches: [], opened: 0 };

/** Why the paper takes no punch now, wherever it lands; undefined where it takes one. */
function noPunch(sheet: Sheet, options: UnfoldOptions, kept: Kept): string | undefined {
  // A sheet punched with no fold made lies open, and takes no punch more, as any open sheet.
  if (isOpen(kept)) return "opened";
  if (kept.opened > 0 || kept.punches.length >= options.punches) return "no-more-punches";
  const left = options.drawn === undefined ? 0 : drawnNow(sheet, kept.places, options.drawn).size;
  return left > 0 ? "fold-first" : undefined;
}

/** A move of such paper: a fold, a punch at a place, or so many folds opened, the last first. */
export type KeptMove =
  { readonly fold: Fold } | { readonly punch: number | undefined } | { readonly unfold: number };

/** A move of paper that opens fold by fold, or the rules' short reason to refuse it. */
export function playKept(
  sheet: Sheet,
  options: UnfoldOptions,
  state: State,
  move: KeptMove,
): Played<State> {
  const kept = keptOf(sheet, state);
  if (kept === undefined) return refuse("no-paper");
  const { folds, punches, opened } = kept;
  const taken = (paper: Json): Played<State> => ({ ok: true, state: { ...state, paper } });
  if ("unfold" in move) {
    if (punches.length === 0) return refuse("not-punched");
    if (isOpen(kept)) return refuse("unfolded");
    const after = opened + move.unfold;
    return after > folds.length
      ? refuse("too-many-folds")
      : taken(keptJson(sheet, folds, punches, after));
  }
  if ("fold" in move) {
    if (punches.length > 0) return refuse(isOpen(kept) ? "opened" : "no-more-folds");
    const line = options.lines.find(({ name }) => name === move.fold.line);
    const drawn =
      options.drawn === undefined ? undefined : drawnNow(sheet, kept.places, options.drawn);
    const after =
      line === undefined ? "no-line" : folded(sheet, kept.places, line, move.fold.lay, drawn);
    return typeof after === "string"
      ? refuse(after)
      : taken(keptJson(sheet, [...folds, move.fold], punches));
  }
  const not = noPunch(sheet, options, kept);
  if (not !== undefined) return refuse(not);
  const place = move.punch;
  if (place === undefined) return refuse("no-cell");
  if (under(kept.places, place).length === 0) return refuse("off-paper");
  if (punches.includes(place)) return refuse("punched-there");
  return taken(
    keptJson(
      sheet,
      folds,
      [...punches, place].sort((a, b) => a - b),
    ),
  );
}

/**
 * Every move such paper takes from a state, in a fixed order, as a move of paper writes it. Folds
 * opened several at once are a fork's option: the search opens one at a time, as the learner taps.
 */
export function keptMoves(sheet: Sheet, options: UnfoldOptions, state: State): readonly Json[] {
  const kept = keptOf(sheet, state);
  if (kept === undefined) return [];
  const moves: Json[] = [];
  if (kept.punches.length === 0) {
    const drawn =
      options.drawn === undefined ? undefined : drawnNow(sheet, kept.places, options.drawn);
    for (const line of options.lines) {
      for (const lay of line.vertical ? sides.vertical : sides.horizontal) {
        if (typeof folded(sheet, kept.places, line, lay, drawn) !== "string") {
          moves.push({ fold: { line: line.name, lay } });
        }
      }
    }
  }
  if (noPunch(sheet, options, kept) === undefined) {
    const places = new Set(kept.places.filter((place) => place !== -1));
    for (const place of [...places].sort((a, b) => a - b)) {
      if (!kept.punches.includes(place)) moves.push({ punch: { cell: cellName(sheet, place) } });
    }
  }
  if (kept.punches.length > 0 && !isOpen(kept)) moves.push({ unfold: {} });
  return moves;
}
