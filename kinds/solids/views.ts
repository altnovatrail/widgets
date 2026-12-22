// A building of cubes seen from a side or from above, read off its towers with no search: from the
// front each place is as high as its tallest tower, from behind the same from the right, from the
// left each row as high as its tallest tower from the back, from the right from the front, and from
// above a square for each place that holds a cube. A view's grid is what a learner paints it on,
// one column for each place or row as the eye meets them and as high as the building's tallest
// tower, or from above one row of squares for each row of the building, 1 the front.

/** Where a view is seen from: a side of the building, or above it. */
export const froms = ["front", "back", "left", "right", "top"] as const;
export type From = (typeof froms)[number];

/** A building's towers: rows from the back, places from the left, each how many cubes it holds. */
export type Rows = readonly (readonly number[])[];

/** The names of a building's rows, as a tower's part begins: back, middle and front. */
export const rowNames = ["back", "middle", "front"] as const;
export type RowName = (typeof rowNames)[number];

/**
 * A row's name by its place among a building's rows, counted from 0 at the back: the last row is
 * the front, the one before it the back on a building of two rows, and the middle row between
 * the back and the front on a building of three.
 */
export function rowName(rows: number, row: number): RowName {
  if (row === rows - 1) return "front";
  return rows === 3 && row === 1 ? "middle" : "back";
}

/** The part of a tower: its row's name, the front alone on a building of one row, and its place. */
export function towerPart(rows: Rows, row: number, place: number): string {
  return `${rowName(rows.length, row)}-${place + 1}`;
}

/** A tower by its row and place, counted from 0 as the rows are written. */
interface At {
  readonly row: number;
  readonly place: number;
}

/**
 * The lines of towers a side's columns stand for, each from the left as the eye sees it, and each
 * line's towers from the nearest to the eye.
 */
function linesOf(rows: Rows, side: Exclude<From, "top">): At[][] {
  const places = rows[0]?.length ?? 0;
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const backFirst = range(rows.length);
  const frontFirst = [...backFirst].reverse();
  switch (side) {
    case "front":
      return range(places).map((place) => frontFirst.map((row) => ({ row, place })));
    case "back":
      return range(places)
        .reverse()
        .map((place) => backFirst.map((row) => ({ row, place })));
    case "left":
      return backFirst.map((row) => range(places).map((place) => ({ row, place })));
    case "right":
      return frontFirst.map((row) =>
        range(places)
          .reverse()
          .map((place) => ({ row, place })),
      );
  }
}

const height = (rows: Rows, at: At) => rows[at.row]?.[at.place] ?? 0;

/** How high each column is from a side, from the left as the eye sees it. */
export function sideView(rows: Rows, side: Exclude<From, "top">): number[] {
  return linesOf(rows, side).map((line) => Math.max(0, ...line.map((at) => height(rows, at))));
}

/** The building from above: rows from the back, 1 where a place holds a cube and 0 where none. */
export function topView(rows: Rows): number[][] {
  return rows.map((row) => row.map((cubes) => (cubes > 0 ? 1 : 0)));
}

/**
 * What makes a view, the witness of a goal of a side: for each column the tower that makes it, the
 * tallest of its line and of those the nearest to the eye, null where the line holds no cube; and
 * the others, which make no column — behind a taller tower or before it —, in the order the rows are
 * written. From above every tower that
 * holds a cube makes its square, rows from the back, null where none.
 */
export function makersOf(
  rows: Rows,
  from: From,
):
  | { readonly columns: (string | null)[]; readonly others: string[] }
  | { readonly rows: (string | null)[][] } {
  if (from === "top") {
    return {
      rows: rows.map((row, r) => row.map((cubes, p) => (cubes > 0 ? towerPart(rows, r, p) : null))),
    };
  }
  const makers: (At | null)[] = linesOf(rows, from).map((line) => {
    const tallest = Math.max(0, ...line.map((at) => height(rows, at)));
    return tallest === 0 ? null : (line.find((at) => height(rows, at) === tallest) ?? null);
  });
  const made = new Set(
    makers.flatMap((at) => (at === null ? [] : [towerPart(rows, at.row, at.place)])),
  );
  const others = rows.flatMap((row, r) =>
    row.flatMap((cubes, p) => {
      const part = towerPart(rows, r, p);
      return cubes > 0 && !made.has(part) ? [part] : [];
    }),
  );
  return {
    columns: makers.map((at) => (at === null ? null : towerPart(rows, at.row, at.place))),
    others,
  };
}

/** The columns and the levels of the grid a view from a side or from above is painted on. */
export function gridOf(
  rows: Rows,
  from: From,
): { readonly columns: number; readonly levels: number } {
  const places = rows[0]?.length ?? 0;
  if (from === "top") return { columns: places, levels: rows.length };
  const tallest = Math.max(0, ...rows.flat());
  return { columns: from === "left" || from === "right" ? rows.length : places, levels: tallest };
}

/** A square of a grid by its column from the left and its level from the floor, "2-1". */
export const squareName = (column: number, level: number) => `${column}-${level}`;

/**
 * The squares of a grid painted as a view from a side or from above shows, in the order of a
 * state's list: by column, then by level.
 */
export function squaresOf(rows: Rows, from: From): string[] {
  const squares: string[] = [];
  if (from === "top") {
    const places = rows[0]?.length ?? 0;
    for (let place = 0; place < places; place++) {
      for (let level = 1; level <= rows.length; level++) {
        if (height(rows, { row: rows.length - level, place }) > 0) {
          squares.push(squareName(place + 1, level));
        }
      }
    }
    return squares;
  }
  sideView(rows, from).forEach((high, column) => {
    for (let level = 1; level <= high; level++) squares.push(squareName(column + 1, level));
  });
  return squares;
}

/** Squares by column, then by level: the one order of a state's list, so one position is one JSON. */
export function bySquare(a: string, b: string): number {
  const [ac = 0, al = 0] = a.split("-").map(Number);
  const [bc = 0, bl = 0] = b.split("-").map(Number);
  return ac - bc || al - bl;
}

/**
 * A view from a side laid beside another, as `look` lays the eye's view beside a view given: the
 * column to ring, from the left — where one has a column the other lacks, the first such place, on
 * the longer view, the given one where the eye's lacks it and the eye's where it has one more,
 * else the first column whose height differs, on both —, or null where the two are alike.
 */
export function ringOf(eye: readonly number[], given: readonly number[]): number | null {
  if (eye.length !== given.length) return Math.min(eye.length, given.length) + 1;
  const column = eye.findIndex((high, i) => high !== given[i]);
  return column === -1 ? null : column + 1;
}
