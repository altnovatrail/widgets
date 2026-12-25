// The slanting lines of paper that opens fold by fold, as the flat panel shows them, worked out with
// no DOM: each line of the scene once the paper can be folded along it, the fold along it while it is
// closed, an edge of the triangle, and the crease it leaves on the paper opened, on every layer that
// was folded there, since no line of the grid shows the learner where a slanting fold was.

import { foldAlong, squareOf } from "../../kinds/cells/folds.js";
import type { Scene } from "../../kinds/cells/kind.js";
import type { PaperOptions } from "../../kinds/cells/paper.js";
import type { State } from "../../kinds/cells/sheet.js";
import { type At, onSlant, type Slant, slantEnds } from "../../kinds/cells/slant.js";
import { type Kept, keptOf } from "../../kinds/cells/unfold.js";
import type { Box, Point } from "../frame.js";

/** The crease of a cell folded in itself: its place now, and whether it falls to the right. */
interface CellCrease {
  readonly place: number;
  readonly falls: boolean;
}

/** A slanting line of the paper as it lies now. */
export interface Crease {
  readonly line: Slant;
  /** Whether the paper is to be folded along it, is folded, or was folded and is opened there. */
  readonly lies: "ready" | "closed" | "opened";
  /** Its upper end and its lower, in cells from the sheet's top left corner. */
  readonly ends: readonly [At, At];
  /** Whether the paper lies on half of it alone, folded along the other line. */
  readonly halved: boolean;
  /** On paper opened there, the creases of the cells it ran through, on each layer. */
  readonly cells: readonly CellCrease[];
}

/** The creases a fold opened leaves, each place once: a straight fold opened since turns them over. */
function creased(cols: number, kept: Kept, at: number, line: Slant): readonly CellCrease[] {
  const { laid, folds, opened, places } = kept;
  const { square, stages, slants } = laid;
  const before = stages[at];
  if (square === undefined || before === undefined) return [];
  const found = new Map<string, CellCrease>();
  before.forEach((place, cell) => {
    if (place === -1 || !onSlant(square, cols, line, place)) return;
    let falls = line === "d1";
    for (let i = folds.length - opened + 1; i <= folds.length - slants.length; i++) {
      if (stages[i]?.[cell] !== stages[i - 1]?.[cell]) falls = !falls;
    }
    const now = { place: places[cell] as number, falls };
    found.set(`${now.place} ${falls}`, now);
  });
  return [...found.values()];
}

/** The slanting lines the paper shows at a state, d1 first; none where the scene gives none. */
export function creasesOf(scene: Scene, state: State): readonly Crease[] {
  const { sheet } = scene;
  const options = scene.operations.find(({ op }) => op.name === "paper")?.options as
    | PaperOptions
    | undefined;
  const kept = options?.slants === undefined ? undefined : keptOf(sheet, state);
  if (options?.slants === undefined || kept === undefined) return [];
  const { folds, opened, places, laid } = kept;
  const square = laid.square ?? squareOf(sheet, places);
  if (square === undefined) return [];
  const left = folds.length - opened;
  const closed = laid.slants.filter(({ line }) => folds.findIndex((f) => f.line === line) < left);
  return options.slants.flatMap((line): Crease[] => {
    const at = folds.findIndex((fold) => fold.line === line);
    const other = closed.find((fold) => fold.line !== line);
    const shape = { line, ends: slantEnds(square, line, other), halved: other !== undefined };
    if (at === -1) {
      const taken = foldAlong(sheet, options, places, { line, lay: "top" });
      return typeof taken === "string" ? [] : [{ ...shape, lies: "ready", cells: [] }];
    }
    return at < left
      ? [{ ...shape, lies: "closed", cells: [] }]
      : [{ ...shape, lies: "opened", cells: creased(sheet.cols, kept, at, line) }];
  });
}

/** A point of the sheet on the panel, its cells laid. */
const placed = (cells: readonly Box[], [x, y]: At): Point => {
  const first = cells[0] ?? { x: 0, y: 0, width: 0, height: 0 };
  return { x: first.x + x * first.width, y: first.y + y * first.width };
};

/** The rectangle two points are corners of. */
const boxOf = (a: Point, b: Point): Box => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
});

/** A line from its upper end to its lower, as a path writes it. */
export const creasePath = ({ ends }: Crease, cells: readonly Box[]): string => {
  const [a, b] = [placed(cells, ends[0]), placed(cells, ends[1])];
  return `M${a.x} ${a.y}L${b.x} ${b.y}`;
};

/** The creases a fold opened leaves, as one path. */
export const openedPath = ({ cells: marks }: Crease, cells: readonly Box[]): string =>
  marks
    .flatMap(({ place, falls }) => {
      const box = cells[place];
      if (box === undefined) return [];
      const [from, to] = falls ? [box.x, box.x + box.width] : [box.x + box.width, box.x];
      return [`M${from} ${box.y}L${to} ${box.y + box.height}`];
    })
    .join("");

/**
 * The box of a line's part: the half of the line the paper lies on, or, of a whole line, its upper
 * half, since two whole lines cross in the middle and one box would hold them both.
 */
export function creaseBox({ ends, halved }: Crease, cells: readonly Box[]): Box {
  const [from, to] = [placed(cells, ends[0]), placed(cells, ends[1])];
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  return boxOf(from, halved ? to : middle);
}

/** The band along a line that takes a tap, as wide across as given: a rectangle on its corner, and its box. */
export function creaseBand(
  { ends }: Crease,
  cells: readonly Box[],
  wide: number,
): { readonly box: Box; readonly shape: readonly Point[] } {
  const [a, b] = [placed(cells, ends[0]), placed(cells, ends[1])];
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [dx, dy] = [((a.y - b.y) / long) * (wide / 2), ((b.x - a.x) / long) * (wide / 2)];
  const shape = [
    { x: a.x + dx, y: a.y + dy },
    { x: b.x + dx, y: b.y + dy },
    { x: b.x - dx, y: b.y - dy },
    { x: a.x - dx, y: a.y - dy },
  ];
  const [xs, ys] = [shape.map((p) => p.x), shape.map((p) => p.y)];
  return {
    shape,
    box: boxOf(
      { x: Math.min(...xs), y: Math.min(...ys) },
      { x: Math.max(...xs), y: Math.max(...ys) },
    ),
  };
}
