// The geometry of folded paper: where each cell of the opened sheet lies once a part is laid over
// along a line, and which lines a drawn line lies along then. Paper plays its folds by it, and the
// paper that opens fold by fold works its layers out by it anew from the folds it keeps. A fold along
// a slanting line of the square the paper covers is slant.ts's, played after every straight one.
import type { Sheet } from "./sheet.js";
import { foldedAslant, isSlant, type Slant, type SlantFold, type Square } from "./slant.js";

/** The whole form of the name of a line paper folds along: a line of the grid, or a slanting one. */
export const foldLinePattern = /^(d[12]|[vh]([1-9]|1[0-9]|2[0-5]))$/;

/** A fold as a state and a goal write it: its line and the part laid over. */
export interface Fold {
  readonly line: string;
  readonly lay: string;
}

/** A line of the grid: vertical between the columns k and k + 1, or horizontal between the rows. */
export interface PaperLine {
  readonly name: string;
  readonly vertical: boolean;
  readonly k: number;
}

/** The sides a fold may lay over, by the way its line goes. */
export const sides = { vertical: ["left", "right"], horizontal: ["top", "bottom"] } as const;

/** The rows and columns, from first to last and counted from 0, that the paper covers now. */
export interface Extent {
  readonly r0: number;
  readonly r1: number;
  readonly c0: number;
  readonly c1: number;
}

/** The rectangle the paper covers: the sheet keeps a cell that is no hole, so it is never empty. */
export function extentOf(sheet: Sheet, places: readonly number[]): Extent {
  const paper = places.filter((place) => place !== -1);
  const rows = paper.map((place) => Math.floor(place / sheet.cols));
  const cols = paper.map((place) => place % sheet.cols);
  return {
    r0: Math.min(...rows),
    r1: Math.max(...rows),
    c0: Math.min(...cols),
    c1: Math.max(...cols),
  };
}

/**
 * The places that a fold along the line, laying the given side over the other, gives the cells;
 * or the rules' short reason to refuse it, read in the order of the move's parts, so that the
 * reason named is one a change of that part alone may cure: the line — outside the paper, or where
 * the scene draws lines, one that no drawn line lies along now —, then the side, not the line's,
 * then the two together, a part laid over that is wider than the other. A side or a width named
 * on a line no side of which folds would send the learner to the other side, refused again.
 */
export function folded(
  sheet: Sheet,
  places: readonly number[],
  line: PaperLine,
  lay: string,
  drawn: ReadonlySet<string> | undefined,
): number[] | string {
  const e = extentOf(sheet, places);
  const [first, last] = line.vertical ? [e.c0, e.c1] : [e.r0, e.r1];
  if (line.k <= first || line.k > last) {
    return "no-line";
  }
  if (drawn !== undefined && !drawn.has(line.name)) {
    return "not-given";
  }
  const [before, after] = line.vertical ? sides.vertical : sides.horizontal;
  if (lay !== before && lay !== after) {
    return "no-side";
  }
  const near = line.k - first;
  const far = last - line.k + 1;
  if (lay === before ? near > far : far > near) {
    return "overhang";
  }
  return places.map((place) => {
    if (place === -1) {
      return place;
    }
    const [row, col] = [Math.floor(place / sheet.cols), place % sheet.cols];
    const at = line.vertical ? col : row;
    if (lay === before ? at >= line.k : at < line.k) {
      return place;
    }
    const mirrored = 2 * line.k - 1 - at;
    return line.vertical ? row * sheet.cols + mirrored : mirrored * sheet.cols + col;
  });
}

/**
 * The names of the lines the drawn lines lie along now, the paper folded as the places say. A fold
 * mirrors the part laid over, so two cells side by side across a drawn line lie side by side still,
 * across the line it lies along now, or on one place once the paper was folded along it, which
 * leaves it on the paper's edge. A pair with a hole tells nothing, and the next pair is read.
 */
export function drawnNow(
  sheet: Sheet,
  places: readonly number[],
  drawn: readonly PaperLine[],
): ReadonlySet<string> {
  const now = new Set<string>();
  for (const line of drawn) {
    for (let i = 0; i < (line.vertical ? sheet.rows : sheet.cols); i++) {
      const [a, b] = line.vertical
        ? [i * sheet.cols + line.k - 1, i * sheet.cols + line.k]
        : [(line.k - 1) * sheet.cols + i, line.k * sheet.cols + i];
      const [pa, pb] = [places[a] as number, places[b] as number];
      if (pa === -1 || pb === -1) {
        continue;
      }
      const [ra, rb] = [Math.floor(pa / sheet.cols), Math.floor(pb / sheet.cols)];
      if (pa !== pb) {
        now.add(
          ra === rb ? `v${Math.max(pa % sheet.cols, pb % sheet.cols)}` : `h${Math.max(ra, rb)}`,
        );
      }
      break;
    }
  }
  return now;
}

/** The square the paper covers, of two cells or more a side; undefined where it covers none. */
export function squareOf(sheet: Sheet, places: readonly number[]): Square | undefined {
  const { r0, r1, c0, c1 } = extentOf(sheet, places);
  return r1 - r0 === c1 - c0 && r1 > r0 ? { r0, c0, n: r1 - r0 + 1 } : undefined;
}

/** The lines a scene's paper folds along. */
export interface Lines {
  /** The sheet's straight lines, by the order of the moves. */
  readonly lines: readonly PaperLine[];
  /** The straight lines drawn on the open sheet, the only ones it folds along, where the scene gives lines. */
  readonly drawn?: readonly PaperLine[];
  /** The slanting lines the scene gives, each of the square the straight folds leave. */
  readonly slants?: readonly Slant[];
}

/**
 * The places a fold of the paper gives the cells, or the rules' short reason to refuse it. A
 * slanting fold comes once no straight line drawn is left: it leaves a triangle, along which no
 * line of the grid drawn on the open sheet lies in one piece any more.
 */
export function foldAlong(
  sheet: Sheet,
  { lines, drawn, slants }: Lines,
  places: readonly number[],
  { line: name, lay }: Fold,
): number[] | string {
  const now = drawn === undefined ? undefined : drawnNow(sheet, places, drawn);
  if (isSlant(name)) {
    const square = slants?.includes(name) === true ? squareOf(sheet, places) : undefined;
    const after =
      square === undefined ? "no-line" : foldedAslant(square, sheet.cols, places, name, lay);
    return after !== "no-line" && (now?.size ?? 0) > 0 ? "not-given" : after;
  }
  const line = lines.find((given) => given.name === name);
  return line === undefined ? "no-line" : folded(sheet, places, line, lay, now);
}

/** Every fold the paper takes, the straight lines first and the left or top part of each. */
export function foldsAlong(sheet: Sheet, on: Lines, places: readonly number[]): readonly Fold[] {
  return [
    ...on.lines.flatMap(({ name, vertical }) =>
      sides[vertical ? "vertical" : "horizontal"].map((lay): Fold => ({ line: name, lay })),
    ),
    ...(on.slants ?? []).flatMap((line) => sides.horizontal.map((lay): Fold => ({ line, lay }))),
  ].filter((fold) => typeof foldAlong(sheet, on, places, fold) !== "string");
}

/** Paper folded: where its cells lay after each fold, and its slanting folds with their square. */
export interface LaidFolds {
  /** Where each cell lies, by index, -1 for a hole: at first, then after each fold in turn. */
  readonly stages: readonly (readonly number[])[];
  readonly square?: Square;
  readonly slants: readonly SlantFold[];
}

/**
 * The paper folded by the folds given, or undefined where one is no fold any scene's paper takes.
 * Which lines the scene gives is not asked, but a straight fold after a slanting one is none.
 */
export function layFolds(sheet: Sheet, folds: readonly Fold[]): LaidFolds | undefined {
  let places: readonly number[] = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) =>
    sheet.holes.has(cell) ? -1 : cell,
  );
  const stages = [places];
  const aslant: SlantFold[] = [];
  let square: Square | undefined;
  for (const { line: name, lay } of folds) {
    let after: number[] | string = "no-line";
    if (isSlant(name)) {
      square ??= squareOf(sheet, places);
      if (square !== undefined) after = foldedAslant(square, sheet.cols, places, name, lay);
      if (typeof after !== "string") aslant.push({ line: name, lay: lay as SlantFold["lay"] });
    } else if (aslant.length === 0) {
      const line = lineNamed(name);
      if (line !== undefined) after = folded(sheet, places, line, lay, undefined);
    }
    if (typeof after === "string") return undefined;
    places = after;
    stages.push(places);
  }
  return { stages, slants: aslant, ...(square === undefined ? {} : { square }) };
}

const lineNamed = (name: string): PaperLine | undefined =>
  /^[vh][1-9]\d?$/.test(name)
    ? { name, vertical: name.startsWith("v"), k: Number(name.slice(1)) }
    : undefined;

/** The cells that lie on the place: those a punch there goes through. */
export const under = (places: readonly number[], place: number): number[] =>
  places.flatMap((at, cell) => (at === place ? [cell] : []));
