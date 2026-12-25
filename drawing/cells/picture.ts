// What the drawing shows of a scene and a state, worked out apart from the document: each place of
// the sheet with what lies on it, the walls, the sides cut, the marks of nodes and sides, the
// pieces, the figures laid, the rectangle drawn, the lines a fold may follow, and the scene's goal
// as the sheet shows it. The canvas draws this; the tests read it in Node.
import { isObject } from "../../cores/json.js";
import { cutsOf } from "../../kinds/cells/cut.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { foldLines, type PaperOptions } from "../../kinds/cells/paper.js";
import { isClosed, type PathEnd, type PathOptions, pathOf } from "../../kinds/cells/path.js";
import { laidOf, type PolyominoOptions, placesOf } from "../../kinds/cells/polyomino.js";
import { type RectangleOptions, rectangleOf } from "../../kinds/cells/rectangle.js";
import { cellAt, cellName, type Mark, marksOf, type State } from "../../kinds/cells/sheet.js";
import { type GridNode, nodeAt, type Side, sideAt, sideCells } from "../../kinds/cells/side.js";
import { countedOf, isLeft, type SieveOptions } from "../../kinds/cells/sieve.js";
import type { QuarterSide } from "../../kinds/cells/slant.js";
import { halfAt, holesNow, isOpen, keptOf } from "../../kinds/cells/unfold.js";
import { type Edge, type GridLine, gridLines, type Toward } from "./geometry.js";

/** A place of the sheet: a cell's own square, with what lies on it now. */
export interface Place {
  readonly index: number;
  /** The cell's name, "B3", which is also the place's part ID. */
  readonly name: string;
  readonly row: number;
  readonly col: number;
  /** The cell is cut out: nothing lies on it. */
  readonly hole: boolean;
  /**
   * The paper there: "flat", the cell's own face up; "back", a part folded over lies on top, its
   * back up; "none", the paper folded off it, or a hole.
   */
  readonly paper: "flat" | "back" | "none";
  /** The quarters of the place the paper covers, where a slanting fold leaves it half a square. */
  readonly half?: readonly QuarterSide[];
  /** How many layers of paper lie on the place. */
  readonly layers: number;
  /** The cell's mark, shown while its own face is up. */
  readonly mark?: Mark;
  /** A hole the punch made through the paper here. */
  readonly punched: boolean;
  /** A hole an option of a fork supposes here, where the sheet opened has none. */
  readonly wrong?: true;
  /** The goal names this cell: to carry the goal's colour, or a punch to go through it. */
  readonly goal: boolean;
  /** The goal names this cell for the path to pass on its way. */
  readonly through: boolean;
  /** The path passes the cell, or starts or ends on it. */
  readonly onPath: boolean;
  /** The pieces whose goal is to stand here, by their operations' names. */
  readonly targets: readonly string[];
  /** The number of a table of numbers the cell holds, shown while its own face is up. */
  readonly number?: number;
  /** The sieve crossed the cell's number out. */
  readonly crossed: boolean;
  /** The cell's number is a width the sieve counts out by: one still to count, or one counted. */
  readonly width?: "open" | "counted";
  /** The cell's sides cut, from the top round to the left. */
  readonly cut: readonly Toward[];
  /** A figure laid covers the cell. */
  readonly covered: boolean;
  /** The rectangle drawn holds the cell. */
  readonly framed: boolean;
}

/** A node or a side of the grid with the mark the scene gives it. */
export interface Marked<T> {
  readonly at: T;
  readonly mark: Mark;
}

/** A wall, between two cells side by side, as a segment of the grid in cells. */
export interface Wall {
  readonly row: number;
  readonly col: number;
  /** Along the column: a wall below the cell at row, col; else to its right. */
  readonly below: boolean;
}

/**
 * A piece on the sheet, by its operation's name: the path's end among them, named "path", which a
 * tap chooses and a drag draws on from as a piece's.
 */
export interface Piece {
  readonly name: string;
  /** The cell it stands on; undefined where the state puts it on none. */
  readonly cell?: number;
}

export interface Picture {
  readonly rows: number;
  readonly cols: number;
  readonly places: readonly Place[];
  readonly walls: readonly Wall[];
  /** The sides the state has cut, where the scene cuts, in the order of the lines. */
  readonly cuts: readonly Side[];
  readonly nodeMarks: readonly Marked<GridNode>[];
  readonly sideMarks: readonly Marked<Side>[];
  readonly pieces: readonly Piece[];
  /** The path the state draws, its cells in order, where the scene draws one and the rules draw it. */
  readonly path?: { readonly cells: readonly number[]; readonly closed: boolean };
  /**
   * The lines whose tabs the learner folds by: every line of the grid where the scene folds and
   * opens again; where it folds paper, those of the scene's lines that cross the paper as it lies, none
   * once it is opened.
   */
  readonly lines: readonly GridLine[];
  /** The paper's edge, beyond which the lines' tabs stand. */
  readonly edge: Edge;
  /** The scene's operations, by name. */
  readonly operations: ReadonlySet<string>;
  /** The number A1 holds, where the sheet is a table of numbers. */
  readonly first?: number;
  /** The colour paint lays, where the scene paints. */
  readonly paint?: string;
  /** The goal's colour, where it asks one. */
  readonly color?: string;
  /** The mirror line a goal of symmetry names. */
  readonly mirror?: string;
  /** The goal asks the painted cells to be the same after a quarter turn. */
  readonly turn: boolean;
  /**
   * What the goal asks of the cells it names: paint, a punch through, the number one holds, or the
   * path to end there.
   */
  readonly aim: "paint" | "punch" | "number" | "end";
  /** The paper was punched and opened: no fold of paper is played any more. */
  readonly opened: boolean;
  /** The cells the figures laid cover, where the scene lays figures. */
  readonly covered?: ReadonlySet<number>;
  /** The figures laid, each its cells in reading order, where the scene lays figures. */
  readonly figures?: readonly (readonly number[])[];
  /** The rectangle drawn, by its rows and columns, where the scene draws one and the rules draw it. */
  readonly rectangle?: Extent;
}

/** A cell's sides, from the top round to the left. */
const AROUND: readonly Toward[] = ["top", "right", "bottom", "left"];

// What a scene's operation or goal holds, as the kind read it: a colour alone, a cell by its index,
// or an object of its own form.
type Options = {
  readonly color?: string;
  readonly cells?: readonly number[];
  readonly cell?: number;
  readonly line?: { readonly name: string };
};

/** The pieces' operations of a scene: each keeps its piece's cell in a member "<name>_at". */
function pieceNames(scene: Scene): readonly string[] {
  return scene.operations
    .filter(({ op }) => op.schema.state?.member === `${op.name}_at`)
    .map(({ op }) => op.name);
}

// Where each cell lies now while the paper is folded: by index, -1 for a hole; and the places that
// show a hole, on paper that opens fold by fold while it is folded too. A member that names no cell, or a place that is none, is read as the cell at its own place.
function lying(
  scene: Scene,
  state: State,
): {
  readonly at: readonly number[];
  readonly punched: ReadonlySet<number>;
  readonly half?: (place: number) => readonly QuarterSide[] | undefined;
  readonly holes?: ReadonlySet<number>;
} {
  const { sheet } = scene;
  const at = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) =>
    sheet.holes.has(cell) ? -1 : cell,
  );
  const punched = new Set<number>();
  const paper = state.paper;
  const kept = keptOf(sheet, state);
  if (kept !== undefined) {
    const { laid, folds, opened, places, supposed } = kept;
    const holes = new Set(holesNow(kept).keys());
    return {
      at: places,
      punched: supposed ?? holes,
      half: (place) => halfAt(sheet, laid, folds.length - opened, place),
      holes,
    };
  }
  if (isObject(paper) && Array.isArray(paper.punched)) {
    for (const name of paper.punched) {
      const cell = typeof name === "string" ? cellAt(sheet, name) : undefined;
      if (cell !== undefined) punched.add(cell);
    }
  } else if (isObject(paper) && isObject(paper.folded)) {
    for (const [name, place] of Object.entries(paper.folded)) {
      const cell = cellAt(sheet, name);
      const to = typeof place === "string" ? cellAt(sheet, place) : undefined;
      if (
        cell !== undefined &&
        to !== undefined &&
        !sheet.holes.has(cell) &&
        !sheet.holes.has(to)
      ) {
        at[cell] = to;
      }
    }
  }
  return { at, punched };
}

/** What the drawing shows of the scene at the state. */
export function picture(scene: Scene, state: State): Picture {
  const { sheet } = scene;
  const operations = new Set(scene.operations.map(({ op }) => op.name));
  const options = (name: string) =>
    scene.operations.find(({ op }) => op.name === name)?.options as Options | string | undefined;
  const goalName = scene.goal?.goal.name;
  const goal = scene.goal?.options as Options | string | number | undefined;
  // The cells a goal names: those to carry its colour, the one a punch is to go through, the one
  // whose number a table is read for — its number, so the cell's index past the table's first —,
  // or the one the path is to end on.
  const asked = (goal as { readonly number?: number } | undefined)?.number;
  const goalCells = new Set(
    goalName === "cells_painted"
      ? ((goal as Options).cells ?? [])
      : goalName === "paper_holes" && (goal as Options).cell !== undefined
        ? [(goal as Options).cell as number]
        : goalName === "number_at" && asked !== undefined && sheet.first !== undefined
          ? [asked - sheet.first]
          : goalName === "path_to" || goalName === "path_count"
            ? [(goal as PathEnd).cell]
            : [],
  );
  const through = new Set(
    goalName === "path_to" || goalName === "path_count" ? (goal as PathEnd).through : [],
  );
  // The path as the rules draw it; none where the state holds one they never draw.
  const pathOptions = options("path") as PathOptions | undefined;
  const drawnPath = pathOptions === undefined ? undefined : pathOf(sheet, pathOptions, state);
  const path =
    drawnPath === undefined ? undefined : { cells: drawnPath, closed: isClosed(drawnPath) };
  const marks = marksOf(sheet, state);
  const { at, punched, half: halved, holes } = lying(scene, state);
  const layers = new Array<number>(sheet.rows * sheet.cols).fill(0);
  const covered = new Array<boolean>(sheet.rows * sheet.cols).fill(false);
  at.forEach((place, cell) => {
    if (place < 0) return;
    layers[place] = (layers[place] ?? 0) + 1;
    if (place !== cell) covered[place] = true;
  });
  const pieces = pieceNames(scene).map((name): Piece => {
    const value = state[`${name}_at`];
    const cell = typeof value === "string" ? cellAt(sheet, value) : undefined;
    return cell === undefined || sheet.holes.has(cell) ? { name } : { name, cell };
  });
  // The path's end, which a closed route no longer has; off the sheet where the rules draw no path.
  if (pathOptions !== undefined && path?.closed !== true) {
    const end = path?.cells[path.cells.length - 1];
    pieces.push(end === undefined ? { name: "path" } : { name: "path", cell: end });
  }
  // The sieve's widths, and those counted out by: a state whose member is no list of them counts none.
  const sieve = scene.operations.find(({ op }) => op.name === "sieve")?.options as
    | SieveOptions
    | undefined;
  const counted = sieve === undefined ? [] : (countedOf(sieve, state) ?? []);
  // The sides cut, as the rules read them: none where the state holds cuts they never make.
  const cuts =
    operations.has("cut") && cutsOf(sheet, state) !== undefined
      ? (state.cut as readonly string[]).map((name) => sideAt(sheet, name) as Side)
      : [];
  const cutSides = new Map<number, Toward[]>();
  for (const side of cuts) {
    const [a, b] = sideCells(sheet, side) as [number, number];
    cutSides.set(a, [...(cutSides.get(a) ?? []), side.vertical ? "right" : "bottom"]);
    cutSides.set(b, [...(cutSides.get(b) ?? []), side.vertical ? "left" : "top"]);
  }
  // The figures as the rules read them: none where the state holds figures they never lay.
  const figureOptions = scene.operations.find(({ op }) => op.name === "polyomino")?.options as
    | PolyominoOptions
    | undefined;
  const laid = figureOptions === undefined ? undefined : laidOf(sheet, figureOptions, state);
  // The rectangle as the rules read it: none before one is drawn, or where the state holds one
  // they never draw.
  const rectangleOptions = options("rectangle") as RectangleOptions | undefined;
  const drawnRectangle =
    rectangleOptions === undefined ? undefined : rectangleOf(sheet, rectangleOptions, state);
  const rectangle =
    drawnRectangle === undefined || drawnRectangle === null
      ? undefined
      : {
          r0: drawnRectangle.top,
          r1: drawnRectangle.bottom,
          c0: drawnRectangle.left,
          c1: drawnRectangle.right,
        };
  const places = Array.from({ length: sheet.rows * sheet.cols }, (_, index): Place => {
    const hole = sheet.holes.has(index);
    const count = layers[index] ?? 0;
    // A cell a slanting fold runs through lies on itself, half of it over the other half.
    const half = count === 0 ? undefined : halved?.(index);
    const back = covered[index] === true || half !== undefined;
    const paper = hole || count === 0 ? "none" : back ? "back" : "flat";
    const mark = paper === "flat" ? marks.get(index) : undefined;
    // A table's number is the cell's own, shown, as its mark, while its own face is up.
    const number = sheet.first === undefined || paper !== "flat" ? undefined : sheet.first + index;
    const [row, col] = [Math.floor(index / sheet.cols), index % sheet.cols];
    const width =
      number === undefined || sieve?.by.includes(number) !== true
        ? undefined
        : counted.includes(number)
          ? "counted"
          : "open";
    const targets = pieceNames(scene).filter(
      (name) => goalName === `${name}_on` && (goal as Options).cell === index,
    );
    return {
      index,
      name: cellName(sheet, index),
      row,
      col,
      hole,
      paper,
      ...(half === undefined ? {} : { half }),
      layers: count,
      ...(mark === undefined ? {} : { mark }),
      punched: punched.has(index),
      ...(punched.has(index) && holes?.has(index) === false ? { wrong: true as const } : {}),
      goal: goalCells.has(index),
      through: through.has(index),
      onPath: path?.cells.includes(index) === true,
      targets,
      ...(number === undefined ? {} : { number }),
      crossed: sieve !== undefined && number !== undefined && !isLeft(sieve, counted, number),
      ...(width === undefined ? {} : { width }),
      cut: AROUND.filter((toward) => cutSides.get(index)?.includes(toward) === true),
      covered: laid?.covered.has(index) === true,
      framed:
        rectangle !== undefined &&
        row >= rectangle.r0 &&
        row <= rectangle.r1 &&
        col >= rectangle.c0 &&
        col <= rectangle.c1,
    };
  });
  const walls: Wall[] = [];
  for (const key of sheet.walls) {
    const [a, b] = key.split("|").map(Number) as [number, number];
    const first = Math.min(a, b);
    walls.push({
      row: Math.floor(first / sheet.cols),
      col: first % sheet.cols,
      below: Math.abs(a - b) === sheet.cols,
    });
  }
  const goalColor =
    typeof goal === "string" ? goal : typeof goal === "object" ? goal.color : undefined;
  const paint = options("paint");
  // Paper that opens fold by fold folds no more once it is punched, and is opened once its last
  // fold is.
  const kept = keptOf(sheet, state);
  const opened =
    kept === undefined
      ? punched.size > 0 || (isObject(state.paper) && Object.hasOwn(state.paper, "punched"))
      : isOpen(kept);
  const creases = !opened && (kept === undefined || kept.punches.length === 0);
  const mirror = goalName === "mirror_symmetric" ? (goal as Options).line?.name : undefined;
  const extent = extentOf(places);
  // A fold of paper the rules take crosses the paper: its line lies past the paper's first row or
  // column and not past its last; where the scene draws lines, it is one a drawn line lies along now.
  const paperOptions = scene.operations.find(({ op }) => op.name === "paper")?.options as
    | PaperOptions
    | undefined;
  const drawn = paperOptions === undefined ? undefined : foldLines(sheet, paperOptions, state);
  const crosses = (line: GridLine) => {
    const [first, last] = line.vertical ? [extent.c0, extent.c1] : [extent.r0, extent.r1];
    return (drawn?.has(line.name) ?? true) && line.k > first && line.k <= last;
  };
  const lines = operations.has("fold")
    ? gridLines(sheet.rows, sheet.cols)
    : operations.has("paper") && creases
      ? gridLines(sheet.rows, sheet.cols).filter(crosses)
      : [];
  return {
    rows: sheet.rows,
    cols: sheet.cols,
    places,
    walls,
    cuts,
    nodeMarks: [...(sheet.nodeMarks ?? [])].map(([name, mark]) => ({
      at: nodeAt(sheet, name) as GridNode,
      mark,
    })),
    sideMarks: [...(sheet.sideMarks ?? [])].map(([name, mark]) => ({
      at: sideAt(sheet, name) as Side,
      mark,
    })),
    pieces,
    ...(path === undefined ? {} : { path }),
    lines,
    // Folded paper moves its edge; the sheet's own stays where it is, rows or columns of holes
    // along it too.
    edge: operations.has("paper")
      ? { top: extent.r0, right: extent.c1 + 1 }
      : { top: 0, right: sheet.cols },
    operations,
    ...(sheet.first === undefined ? {} : { first: sheet.first }),
    ...(typeof paint === "string" ? { paint } : {}),
    ...(goalColor === undefined ? {} : { color: goalColor }),
    ...(mirror === undefined ? {} : { mirror }),
    turn: goalName === "quarter_turn_symmetric",
    aim:
      goalName === "number_at"
        ? "number"
        : goalName === "paper_holes"
          ? "punch"
          : goalName === "path_to" || goalName === "path_count"
            ? "end"
            : "paint",
    opened,
    ...(figureOptions === undefined
      ? {}
      : {
          covered: laid?.covered ?? new Set<number>(),
          figures: (laid?.figures ?? []).map(
            (placing) => placesOf(sheet, figureOptions).placings[placing] as readonly number[],
          ),
        }),
    ...(rectangle === undefined ? {} : { rectangle }),
  };
}

/** What a place shows, as text: the shell takes the part for changed where this differs. */
export function placeLook(place: Place, pieces: readonly Piece[]): string {
  const here = pieces.filter((piece) => piece.cell === place.index).map((piece) => piece.name);
  return JSON.stringify([
    place.paper,
    place.layers,
    place.mark?.color ?? null,
    place.mark?.number ?? null,
    place.punched,
    here,
    place.crossed,
    place.width ?? null,
    place.onPath,
    place.cut,
    place.covered,
    place.framed,
  ]);
}

/**
 * The rows and columns, from first to last and counted from 0, that the paper covers now: the
 * places where paper lies. A sheet keeps a cell that is no hole, which lies on some place.
 */
export function paperExtent(picture: Picture): Extent {
  return extentOf(picture.places);
}

/** The rows and columns, from first to last and counted from 0, that a rectangle covers. */
export interface Extent {
  readonly r0: number;
  readonly r1: number;
  readonly c0: number;
  readonly c1: number;
}

function extentOf(places: readonly Place[]): Extent {
  const laid = places.filter((place) => place.layers > 0);
  return {
    r0: Math.min(...laid.map((p) => p.row)),
    r1: Math.max(...laid.map((p) => p.row)),
    c0: Math.min(...laid.map((p) => p.col)),
    c1: Math.max(...laid.map((p) => p.col)),
  };
}

/** The cells whose colour a change laid: those that carry a colour they did not carry before. */
export function inked(before: Picture, after: Picture): ReadonlySet<number> {
  return new Set(
    after.places
      .filter(
        (place) =>
          place.mark?.color !== undefined &&
          place.mark.color !== before.places[place.index]?.mark?.color,
      )
      .map((place) => place.index),
  );
}
