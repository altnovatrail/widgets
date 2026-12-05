// The rectangle on the canvas, worked out apart from the document: the one drawn, a band of the
// plane along the grid's lines round its cells, and the one being drawn, a dashed outline from its
// first corner to the cell a drag, a tap or the keyboard's cursor has reached; and what the solver's
// showings say of a rectangle drawn from which no move is tried.
import { canonicalKey } from "../../cores/key.js";
import type { Move } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers } from "../../shell/widget.js";
import type { Extent } from "./picture.js";
import type { Vec3 } from "./table.js";
import type { Lay } from "./tableItems.js";

/** A rectangle as the canvas shows it: its rows and columns, and whether it is drawn or being drawn. */
export interface TableRectangle extends Extent {
  readonly look: "laid" | "hand";
}

/** The width of the drawn rectangle's band, in cells: a pencil's line along the grid, thinner than a wall. */
export const RECTANGLE_LINE = 0.1;

/** The rectangle with two cells at its opposite corners, in either order, on a sheet of cols columns. */
export function spanned(cols: number, a: number, b: number): Extent {
  const [ra, ca, rb, cb] = [Math.floor(a / cols), a % cols, Math.floor(b / cols), b % cols];
  return { r0: Math.min(ra, rb), r1: Math.max(ra, rb), c0: Math.min(ca, cb), c1: Math.max(ca, cb) };
}

/** The rectangles the canvas shows: the one the state draws, and over it the one being drawn. */
export function rectanglesOf(
  laid: Extent | undefined,
  hand: Extent | undefined,
): readonly TableRectangle[] {
  return [
    ...(laid === undefined ? [] : [{ ...laid, look: "laid" as const }]),
    ...(hand === undefined ? [] : [{ ...hand, look: "hand" as const }]),
  ];
}

// The rectangle's corners on the plane, pushed out by out from the grid's lines round it, counter-
// clockwise from the near left one; a negative out takes them in.
function corners(rows: number, cols: number, r: Extent, out: number): Vec3[] {
  const [left, right] = [r.c0 - cols / 2 - out, r.c1 + 1 - cols / 2 + out];
  const [far, near] = [rows / 2 - r.r0 + out, rows / 2 - (r.r1 + 1) - out];
  return [
    [left, near, 0],
    [right, near, 0],
    [right, far, 0],
    [left, far, 0],
  ];
}

/**
 * The rectangle drawn lies on the paper as a band of the plane along the grid's lines round its
 * cells, in the pieces' ink, narrowing with the far rows as the path does: the outer outline and
 * the inner one the other way round, so that the fill's nonzero rule leaves its cells bare. The one
 * being drawn is a dashed outline in amber on the same lines, as a figure being drawn is. A
 * rectangle on a cell the flap lifts is left out while the flap turns.
 */
export function layRectangles(lay: Lay, rectangles: readonly TableRectangle[]): void {
  const { rows, cols, items } = lay;
  for (const r of rectangles) {
    if (r.look === "hand") {
      items.push(lay.stroke(corners(rows, cols, r, 0), { token: "amber" }, 2, [5, 4]));
      continue;
    }
    const cells: [number, number][] = [];
    for (let row = r.r0; row <= r.r1; row++)
      for (let col = r.c0; col <= r.c1; col++) cells.push([row, col]);
    if (lay.lifted(cells)) continue;
    const outer = corners(rows, cols, r, RECTANGLE_LINE / 2);
    const inner = corners(rows, cols, r, -RECTANGLE_LINE / 2).reverse();
    const home = outer[0] as Vec3;
    items.push(lay.fill([...outer, home, ...inner, inner[0] as Vec3, home], { token: "piece" }));
  }
}

/**
 * Whether the solver's answers at a state are those of a rectangle drawn that does not meet the
 * goal, where the same state with none drawn reaches it: no move is tried from a rectangle drawn,
 * so the solver gives it no distance, though drawing again would reach the goal, and the drawing
 * says so in place of a goal out of reach. Where the state with none drawn cannot reach it either,
 * as after another operation's move that loses the goal, no rectangle helps.
 */
export function redraws(answers: Answers<State, Move>, state: State): boolean {
  if (answers.distance !== null || typeof state.rectangle !== "object" || state.rectangle === null)
    return false;
  const none = distancesOf(answers.layers).get(canonicalKey({ ...state, rectangle: null }));
  return none !== undefined && none !== null;
}

// The distance of each state of a graph by its canonical key, made once for each graph, whose
// layers every state's answers share: a graph may hold the kind's limit of states, too many to key
// again at each lay of the bar.
let kept:
  | {
      readonly layers: Answers<State, Move>["layers"];
      readonly distances: ReadonlyMap<string, number | null>;
    }
  | undefined;

function distancesOf(layers: Answers<State, Move>["layers"]): ReadonlyMap<string, number | null> {
  if (kept?.layers !== layers) {
    const distances = new Map<string, number | null>();
    for (const layer of layers)
      for (const placed of layer) distances.set(canonicalKey(placed.state), placed.distance);
    kept = { layers, distances };
  }
  return kept.distances;
}
