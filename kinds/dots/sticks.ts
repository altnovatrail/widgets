// The sticks of a scene of dots: a lattice of points, so many across and down, and sticks on its
// sides, each one step long between two neighbouring points, as a child lays squares with sticks
// on a table. A point is named by its steps across and down from the top left, 2.1, and a stick's
// place by its two points, the one nearer the top left first, 2.0-2.1. Some places hold a stick as
// the scene is given; some are empty, where a stick was taken away or a row has room to grow, and
// a move lays a stick on one. What a goal counts is worked out here, in whole numbers: the sticks
// that lie, in the order a child counts them; the sticks of a row of squares side by side, counted
// under each square; and the squares whose every side lies, small and big, which the pieces the
// sticks cut give as they give the figures of any drawing.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { maxPegs, minPegs } from "./bands.js";
import { figuresOf } from "./count.js";
import { type Drawing, drawingOf, type Point } from "./pieces.js";

/** The most places of a lattice: the sides of the largest. */
export const maxPlaces = 2 * maxPegs * (maxPegs - 1);

/**
 * The fewest and the most squares of the row a goal asks: the most are those whose sticks a box
 * holds the number of, 100, more than any lattice shows, as the row drawn is the start of a longer
 * one that a child counts on to.
 */
export const minRow = 1;
export const maxRow = 33;

/** A point's steps across or down in a place's name: from 0 to the last point of the largest lattice. */
const steps = "(0|[1-9]|1[0-2])";

/** A place's name, for the schema: its two points, each its steps across, a dot and its steps down. */
export const placePattern = `^${steps}\\.${steps}-${steps}\\.${steps}$`;

export interface Sticks {
  /** How many points across and down: a point is `x.y`, from 0 at the left and at the top. */
  readonly across: number;
  readonly down: number;
  /** The places that hold a stick as the scene is given, in the scene's order. */
  readonly lying: readonly string[];
  /** The empty places, in the scene's order. */
  readonly empty: readonly string[];
}

/** A place: its point nearer the top left, and whether it lies across from it or stands under it. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly across: boolean;
}

/** The name of a point, of a place, and the part of the cell whose top left point is `x.y`. */
export const pointName = (x: number, y: number): string => `${x}.${y}`;
export const placeName = ({ x, y, across }: Place): string =>
  `${pointName(x, y)}-${across ? pointName(x + 1, y) : pointName(x, y + 1)}`;
export const cellPart = (x: number, y: number): string => `cell-${pointName(x, y)}`;

/** The order of places in a state and of the moves the solver tries: by UTF-16 code units. */
export const byCodeUnits = (a: string, b: string): number => Number(a > b) - Number(a < b);

/**
 * The place a name gives; undefined where it names none: no string, points written another way,
 * points that are no neighbours, or the farther of the two first.
 */
export function placeOf(name: unknown): Place | undefined {
  const found = typeof name === "string" ? new RegExp(placePattern).exec(name) : null;
  if (found === null) return undefined;
  const [x, y, toX, toY] = found.slice(1).map(Number) as [number, number, number, number];
  if (toX === x + 1 && toY === y) return { x, y, across: true };
  if (toX === x && toY === y + 1) return { x, y, across: false };
  return undefined;
}

/** A place of the sticks, by its name: every name they hold is one. */
const placed = (name: string): Place => placeOf(name) as Place;

/**
 * The lattice and its sticks read from a scene; undefined with its errors added where the schema
 * refuses them or cannot say what is wrong: a place the lattice lacks, or whose points are no
 * neighbours or stand the farther first, a place named twice, and an empty place that holds a
 * stick. A lattice not read holds any place of the largest.
 */
export function readSticks(
  latticeIn: unknown,
  sticksIn: unknown,
  emptyIn: unknown,
  errors: SceneError[],
): Sticks | undefined {
  const before = errors.length;
  const lattice = object(latticeIn, "/lattice", errors, ["across", "down"]);
  const across = lattice && integer(lattice.across, "/lattice/across", errors, minPegs, maxPegs);
  const down = lattice && integer(lattice.down, "/lattice/down", errors, minPegs, maxPegs);
  const places = (value: unknown, path: string): string[] => {
    const names: string[] = [];
    array(value, path, errors, 1, maxPlaces)?.forEach((item, i) => {
      const place = placeOf(item);
      const held =
        place !== undefined &&
        place.x + (place.across ? 1 : 0) < (across ?? maxPegs) &&
        place.y + (place.across ? 0 : 1) < (down ?? maxPegs);
      if (!held) {
        errors.push({
          path: pointer(path, i),
          message:
            'a place of the lattice: two neighbouring points, the one nearer the top left first, as "2.0-2.1"',
        });
      } else if (names.includes(item as string)) {
        errors.push({ path: pointer(path, i), message: "a place named once" });
      } else {
        names.push(item as string);
      }
    });
    return names;
  };
  const lying = places(sticksIn, "/sticks");
  const empty = emptyIn === undefined ? [] : places(emptyIn, "/empty");
  empty.forEach((name, i) => {
    if (lying.includes(name)) {
      errors.push({ path: pointer("/empty", i), message: "a place with no stick: one lies there" });
    }
  });
  return across === undefined || down === undefined || errors.length > before
    ? undefined
    : { across, down, lying, empty };
}

/**
 * The sticks in the order a child counts them: those lying across, then those standing upright,
 * each in rows from the top and along a row from the left.
 */
export function inOrder(lying: readonly string[]): {
  readonly across: string[];
  readonly upright: string[];
} {
  const rows = (across: boolean): string[] =>
    lying
      .map(placed)
      .filter((place) => place.across === across)
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map(placeName);
  return { across: rows(true), upright: rows(false) };
}

/** The places of a row of squares side by side, the first square's top left point `x.y`. */
function rowPlaces(x: number, y: number, squares: number): string[] {
  const places: Place[] = [];
  for (let i = 0; i < squares; i++) {
    places.push({ x: x + i, y, across: true }, { x: x + i, y: y + 1, across: true });
  }
  for (let i = 0; i <= squares; i++) places.push({ x: x + i, y, across: false });
  return places.map(placeName);
}

/**
 * The sticks a row of squares side by side takes, counted under each square from the left: those
 * from the row's left end to the square's right side, so the last number is the whole row's.
 */
export const tallyOf = (squares: number): number[] =>
  Array.from({ length: squares }, (_, i) => rowPlaces(0, 0, i + 1).length);

/** A row of squares side by side: its first square's top left point, and how many squares. */
interface Row {
  readonly x: number;
  readonly y: number;
  readonly squares: number;
}

/**
 * The row of squares side by side the sticks make, where they are the sticks of such a row and no
 * other; null where they are not: a stick more or fewer, squares one on another, or no stick.
 */
function rowAt(lying: readonly string[]): Row | null {
  const squares = (lying.length - 1) / 3;
  if (!Number.isInteger(squares) || squares < 1) return null;
  const places = lying.map(placed);
  const x = Math.min(...places.map((place) => place.x));
  const y = Math.min(...places.map((place) => place.y));
  // The sticks are as many as the row's and each once, so holding every place of it they are it.
  return rowPlaces(x, y, squares).every((name) => lying.includes(name)) ? { x, y, squares } : null;
}

/** How many squares side by side the sticks make; null where they are no such row. */
export const rowOf = (lying: readonly string[]): number | null => rowAt(lying)?.squares ?? null;

/** A number of the tally: the cell of the square it stands under, and the sticks so far. */
export interface Tallied {
  readonly cell: string;
  readonly sticks: number;
}

/**
 * The tally of a row that grows, at the sticks that lie: under each whole square — its four sides
 * lying — of the run of whole squares side by side that holds the row given, from the run's left
 * end, the sticks from that end to the square's right side, 4 and then 3 more for each. A square
 * past a gap in the run has none: every square left of it is to be whole. None where the sticks
 * given are no row.
 */
export function tallyUnder(given: readonly string[], lying: readonly string[]): Tallied[] {
  const row = rowAt(given);
  if (row === null) return [];
  const sticks = new Set(lying);
  const whole = (x: number): boolean =>
    x >= 0 && rowPlaces(x, row.y, 1).every((name) => sticks.has(name));
  let left = row.x;
  while (whole(left - 1)) left--;
  const tally: Tallied[] = [];
  for (let x = left; whole(x); x++) {
    tally.push({ cell: cellPart(x, row.y), sticks: 3 * (x - left) + 4 });
  }
  return tally;
}

/**
 * Whether sticks laid can grow the row the scene gives to one of so many squares: the row is
 * shorter, and some row of that many squares that holds it has every place it still lacks among
 * the scene's empty places, to the right of the row, to its left or on both sides. A row that runs
 * off the lattice has a place no scene holds.
 */
export const growsTo = (sticks: Sticks, squares: number): boolean =>
  grownRow(sticks, squares) !== null;

/**
 * The empty places a row of so many squares that holds the row the scene gives still lacks, by
 * their names in the order of their code units: of the first such row from the left whose every
 * place lies or is empty. Null where none is: the sticks are no row, the row is as long already,
 * or every such row has a place the scene leaves bare or that runs off the lattice.
 */
export function grownRow({ lying, empty }: Sticks, squares: number): string[] | null {
  const row = rowAt(lying);
  if (row === null || row.squares >= squares) return null;
  for (let x = row.x - (squares - row.squares); x <= row.x; x++) {
    const places = rowPlaces(x, row.y, squares);
    if (places.every((name) => lying.includes(name) || empty.includes(name))) {
      return places.filter((name) => !lying.includes(name)).sort(byCodeUnits);
    }
  }
  return null;
}

/**
 * The drawing the sticks make, as a scene of points and lines gives one: a point at each end of a
 * stick, in rows from the top, and each stick a line. Undefined with its error added at the path
 * where the pieces the sticks cut are none the kind reads: a part of them inside a piece of
 * another part, a piece whose outline passes a point twice, or more pieces than a drawing has.
 */
export function sticksDrawing(
  lying: readonly string[],
  path: string,
  errors: SceneError[],
): Drawing | undefined {
  const points = new Map<string, Point>();
  const lines = lying.map((name) => {
    const { x, y, across } = placed(name);
    const ends = [
      { x, y },
      { x: across ? x + 1 : x, y: across ? y : y + 1 },
    ].map((end) => ({ name: pointName(end.x, end.y), ...end }));
    for (const end of ends) points.set(end.name, end);
    return ends.map((end) => end.name);
  });
  const inRows = [...points.values()].sort((a, b) => a.y - b.y || a.x - b.x);
  return drawingOf(inRows, lines, path, errors);
}

/** A whole square: its cells by their parts, in rows from the top and along a row from the left. */
export type Square = readonly string[];

/**
 * Every square whose every side lies, the small ones first and then the bigger, those of one size
 * in the order the count of figures gives them, by their pieces; undefined where the sets of
 * pieces pass the limit of states or of work. A square is a figure of the pieces the sticks cut: a
 * place with no stick joins the cells on its two sides in one piece, or leaves a cell open to the
 * outside, so no figure has a side through it.
 */
export function squaresOf(
  drawing: Drawing,
  limit: number,
  workLimit: number,
): readonly Square[] | undefined {
  const figures = figuresOf(drawing, "square", limit, workLimit);
  return figures
    ?.map(({ corners }): Square => {
      // A figure's corners go from the topmost, the leftmost of those, clockwise.
      const [first, next] = corners.map((name) => drawing.byName.get(name)) as [Point, Point];
      const side = next.x - first.x;
      return Array.from({ length: side * side }, (_, i) =>
        cellPart(first.x + (i % side), first.y + (i - (i % side)) / side),
      );
    })
    .sort((a, b) => a.length - b.length);
}
