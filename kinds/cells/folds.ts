// The geometry of folded paper: where each cell of the opened sheet lies once a part is laid over
// along a line, and which lines a drawn line lies along then. Paper plays its folds by it, and the
// paper that opens fold by fold works its layers out by it anew from the folds it keeps.
import type { Sheet } from "./sheet.js";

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

/** The cells that lie on the place: those a punch there goes through. */
export const under = (places: readonly number[], place: number): number[] =>
  places.flatMap((at, cell) => (at === place ? [cell] : []));
