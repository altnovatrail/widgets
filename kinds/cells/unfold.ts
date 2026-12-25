// Paper that opens fold by fold: where the scene's paper says so, the punch leaves it folded, and a
// move of its own opens the last fold not opened yet, the holes copied across its line, until the
// sheet lies open. Which fold is the last the places of the cells do not tell, so the state keeps
// the folds in their order, the places punched and how many folds are opened, and where each cell
// lies, and each hole, is worked out anew from them. Folds come first, then the punches, then the
// openings: a fold after a punch, a punch once a fold is opened and an opening before a punch are
// refused — the last is what the undo does —, and where the scene draws its lines, every one is
// folded before the first punch. So the states are few: the folds, the punches of the whole packet
// and one more state for each fold opened. On paper only shown an option of a lesson's fork may
// suppose where the holes of the open sheet are, and the state keeps them beside the paper's own.
import { isObject } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import {
  drawnNow,
  type Fold,
  foldAlong,
  foldsAlong,
  type LaidFolds,
  type Lines,
  layFolds,
  under,
} from "./folds.js";
import { cellAt, cellName, type Sheet, type State } from "./sheet.js";
import { coveredQuarters, type QuarterSide } from "./slant.js";

/** The most punches a scene's paper takes, as a statement punches. */
export const maxPunches = 4;

/** The most folds of any sheet: each takes a row or a column at least off the paper's 26 by 26. */
export const maxFolds = 50;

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
  /** Where the cells lay after each fold, and the slanting folds. */
  readonly laid: LaidFolds;
  /** The holes an option of a fork supposes on the open sheet, by index. */
  readonly supposed?: ReadonlySet<number>;
}

/** What the rules of such paper take of the scene. */
export interface UnfoldOptions extends Lines {
  /** The most punches the paper takes. */
  readonly punches: number;
}

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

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
 * The quarters of a place the paper covers with so many of its folds made, where a slanting fold
 * leaves a part of the place alone; undefined where the paper covers it whole, or not at all.
 */
export function halfAt(
  sheet: Sheet,
  { square, slants, stages }: LaidFolds,
  folds: number,
  place: number,
): readonly QuarterSide[] | undefined {
  const made = slants.slice(0, Math.max(0, folds - (stages.length - 1 - slants.length)));
  return square === undefined || made.length === 0
    ? undefined
    : coveredQuarters(square, sheet.cols, made, place);
}

/** The holes a state supposes, in reading order, each once, or undefined where they are none. */
function supposedOf(sheet: Sheet, value: unknown): ReadonlySet<number> | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const cells = value.map((name) => (typeof name === "string" ? cellAt(sheet, name) : undefined));
  const inOrder = cells.every(
    (cell, i) =>
      cell !== undefined && !sheet.holes.has(cell) && (i === 0 || cell > (cells[i - 1] as number)),
  );
  return inOrder ? new Set(cells as number[]) : undefined;
}

/**
 * The paper a state keeps by its folds, or undefined where it keeps none so, or none the rules
 * reach: a fold the paper does not take, a place punched twice, out of order or with no paper, two
 * places punched with no fold made, half a square punched, a fold opened that was not made or before
 * any punch, or holes supposed on a sheet not open. A state from outside the kind may hold one.
 */
export function keptOf(sheet: Sheet, state: State): Kept | undefined {
  const paper = state.paper;
  if (!isObject(paper)) return undefined;
  const supposes = Object.hasOwn(paper, "supposed");
  if (Object.keys(paper).length !== (supposes ? 4 : 3)) return undefined;
  const folds = foldsOf(paper.folds);
  const { punches: named, opened } = paper;
  if (folds === undefined || !Array.isArray(named) || typeof opened !== "number") return undefined;
  const laid = layFolds(sheet, folds);
  const packed = laid?.stages.at(-1);
  const punches = named.flatMap((name) => {
    const place = typeof name === "string" ? cellAt(sheet, name) : undefined;
    return place === undefined || packed?.includes(place) !== true ? [] : [place];
  });
  const inOrder = punches.every((place, i) => i === 0 || place > (punches[i - 1] as number));
  if (
    laid === undefined ||
    packed === undefined ||
    punches.some((place) => halfAt(sheet, laid, folds.length, place) !== undefined) ||
    punches.length !== named.length ||
    !inOrder ||
    !Number.isInteger(opened) ||
    opened < 0 ||
    opened > (punches.length === 0 ? 0 : folds.length) ||
    (folds.length === 0 && punches.length > 1)
  ) {
    return undefined;
  }
  const places = laid.stages[folds.length - opened] as readonly number[];
  const kept = { folds, punches, opened, packed, places, laid };
  if (!supposes) return kept;
  const supposed = supposedOf(sheet, paper.supposed);
  return supposed === undefined || !isOpen(kept) ? undefined : { ...kept, supposed };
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

/** The straight lines drawn that are left to fold along, then the slanting ones; none where the scene draws none. */
export function linesLeft(
  sheet: Sheet,
  { drawn, slants }: Lines,
  { places, folds }: Pick<Kept, "places" | "folds">,
): ReadonlySet<string> {
  const straight = drawn === undefined ? new Set<string>() : drawnNow(sheet, places, drawn);
  const aslant = (slants ?? []).filter((name) => !folds.some(({ line }) => line === name));
  return new Set([...straight, ...aslant]);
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
  return linesLeft(sheet, options, kept).size > 0 ? "fold-first" : undefined;
}

/**
 * A move of such paper: a fold, a punch at a place, so many folds opened, the last first, or the
 * open sheet laid with its holes supposed at the cells named.
 */
export type KeptMove =
  | { readonly fold: Fold }
  | { readonly punch: number | undefined }
  | { readonly unfold: number }
  | { readonly suppose: readonly unknown[] };

/** The paper laid open with holes supposed, or the reason it is not. */
function suppose(sheet: Sheet, { folds, punches }: Kept, holes: readonly unknown[]): Json | string {
  if (punches.length === 0) return "not-punched";
  const cells = holes.map((name) => (typeof name === "string" ? cellAt(sheet, name) : undefined));
  if (cells.includes(undefined)) return "no-cell";
  const supposed = [...new Set(cells as number[])].sort((a, b) => a - b);
  if (supposed.some((cell) => sheet.holes.has(cell))) return "hole";
  return {
    ...keptJson(sheet, folds, punches, folds.length),
    supposed: supposed.map((cell) => cellName(sheet, cell)),
  };
}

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
  if ("suppose" in move) {
    const laid = suppose(sheet, kept, move.suppose);
    return typeof laid === "string" ? refuse(laid) : taken(laid);
  }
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
    const after = foldAlong(sheet, options, kept.places, move.fold);
    return typeof after === "string"
      ? refuse(after)
      : taken(keptJson(sheet, [...folds, move.fold], punches));
  }
  const not = noPunch(sheet, options, kept);
  if (not !== undefined) return refuse(not);
  const place = move.punch;
  if (place === undefined) return refuse("no-cell");
  if (under(kept.places, place).length === 0) return refuse("off-paper");
  if (halfAt(sheet, kept.laid, folds.length, place) !== undefined) return refuse("half-square");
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
 * opened several at once and holes supposed are a fork's option: the search opens one fold at a
 * time, as the learner taps.
 */
export function keptMoves(sheet: Sheet, options: UnfoldOptions, state: State): readonly Json[] {
  const kept = keptOf(sheet, state);
  if (kept === undefined) return [];
  const moves: Json[] = [];
  if (kept.punches.length === 0) {
    for (const { line, lay } of foldsAlong(sheet, options, kept.places)) {
      moves.push({ fold: { line, lay } });
    }
  }
  if (noPunch(sheet, options, kept) === undefined) {
    const places = new Set(kept.places.filter((place) => place !== -1));
    for (const place of [...places].sort((a, b) => a - b)) {
      const half = halfAt(sheet, kept.laid, kept.folds.length, place) !== undefined;
      if (!half && !kept.punches.includes(place))
        moves.push({ punch: { cell: cellName(sheet, place) } });
    }
  }
  if (kept.punches.length > 0 && !isOpen(kept)) moves.push({ unfold: {} });
  return moves;
}
