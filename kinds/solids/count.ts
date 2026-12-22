// The cubes of a building counted, the one a drawing in depth hides too; the floor's squares that
// the plan lays and the statement's ground; and a row of towers made into a wall. A drawing in
// depth looks at the building from the front, from the right and from above, and a cube is hidden
// where it shows no face, as the faces in sight tell: with cubes in front of it, at its right and
// on top of it, and also the top cube of a low tower behind taller ones, or a bottom cube behind a
// low tower with a taller one diagonal in front of it. A count rests on the cubes a learner can
// tell are there, so a hidden cube must hold up a cube in sight, and no place may take one cube
// more that would show no face.
import type { SceneError } from "../../cores/kind.js";
import { cubesDrawn, sight } from "./sight.js";
import { type Rows, towerPart } from "./views.js";

/** The tallest wall a row of towers is made into, as tall as the tallest tower a building lays. */
export const maxWall = 5;

/**
 * The most cubes a building of a count hides, each under a cube in sight: two, as a task of three
 * rows hides a low tower behind two tall ones.
 */
export const maxHidden = 2;

/** The part of a cube: its tower's part and its level from the table, "back-2-1". */
export const cubePart = (rows: Rows, row: number, place: number, level: number) =>
  `${towerPart(rows, row, place)}-${level}`;

/**
 * The cubes a drawing in depth hides, those that show no face, by their parts, in the order the
 * rows are written and each tower's from the table up.
 */
export function hiddenOf(rows: Rows, prefix = ""): string[] {
  const cubes = cubesDrawn(rows);
  const seen = new Set<number>();
  for (const { cube } of sight(cubes).values()) seen.add(cube);
  return cubes.flatMap((c, i) => (seen.has(i) ? [] : [prefix + cubePart(rows, c.y, c.x, c.z + 1)]));
}

/** Whether a tower's top cube is hidden: a cube that holds up none, which no learner can tell of. */
const topHidden = (rows: Rows): boolean =>
  hiddenOf(rows).some((cube) =>
    rows.some((row, r) => row.some((cubes, p) => cube === cubePart(rows, r, p, cubes))),
  );

/** Whether a place of the floor could take one cube more that would show no face. */
const roomUnseen = (rows: Rows): boolean =>
  rows.some((row, r) =>
    row.some((cubes, p) => {
      const more = rows.map((line, y) => line.map((n, x) => (y === r && x === p ? n + 1 : n)));
      return hiddenOf(more).includes(cubePart(more, r, p, cubes + 1));
    }),
  );

/** The squares of a building's floor by their towers' parts: rows from the back, places from the left. */
export function floorOf(rows: Rows): string[] {
  return rows.flatMap((row, r) => row.map((_, p) => towerPart(rows, r, p)));
}

/** How many cubes each tower that holds one has, by its part, in the order of the floor. */
export function towersOf(rows: Rows, prefix = ""): Record<string, number> {
  return Object.fromEntries(
    rows.flatMap((row, r) =>
      row.flatMap((cubes, p) => (cubes > 0 ? [[prefix + towerPart(rows, r, p), cubes]] : [])),
    ),
  );
}

/** How many cubes a building has, the hidden ones too. */
export const cubesOf = (rows: Rows) => rows.flat().reduce((sum, n) => sum + n, 0);

/** Whether a building is one row of towers each holding a cube, as a statement's "in one row" says. */
export const isRow = (rows: Rows) => rows.length === 1 && (rows[0] ?? []).every((n) => n > 0);

/** The part of a tower of a row made into a wall, its place from the left, past the row's end too. */
export const wallPart = (place: number) => `front-${place}`;

/** A wall a row of towers is made into: how many towers long and how many cubes high. */
export interface Wall {
  readonly length: number;
  readonly height: number;
}

/**
 * How many cubes each tower of a row needs to make a wall, by its part, every place of the wall
 * from the left — a place past the row's end a tower of its own.
 */
export function addsOf(rows: Rows, wall: Wall): Record<string, number> {
  return Object.fromEntries(
    Array.from({ length: wall.length }, (_, p) => [
      wallPart(p + 1),
      wall.height - (rows[0]?.[p] ?? 0),
    ]),
  );
}

/** A building beside the building, by its ID, as the count reads it. */
interface Beside {
  readonly id: string;
  readonly rows: Rows;
}

/** A card of the row of options, by its ID, and its number. */
export interface Card {
  readonly id: string;
  readonly number: number;
}

/** The building and the buildings beside it, each with the prefix of its parts and where it stands. */
const buildingsOf = (rows: Rows, beside: readonly Beside[]) => [
  { rows, prefix: "", path: "/building/rows" },
  ...beside.map((b, i) => ({ rows: b.rows, prefix: `${b.id}-`, path: `/beside/${i}/rows` })),
];

/**
 * What is wrong with the floor the statement's ground tells: "row", every building one row with a
 * cube on each place; squares named, of a building with none beside, each of its floor holding a
 * cube, and every square that holds one named. A building that hides more than two cubes is
 * refused too, one that hides the top cube of a tower, and one where a cube more could stand
 * unseen, as the topic's pictures are: a count rests on the cubes a learner can tell are there,
 * each by the cube in sight it holds up.
 */
export function groundErrors(
  ground: "row" | readonly string[],
  rows: Rows,
  beside: readonly Beside[],
): SceneError[] {
  const errors: SceneError[] = [];
  const buildings = buildingsOf(rows, beside);
  if (ground === "row") {
    for (const b of buildings.filter((b) => !isRow(b.rows))) {
      errors.push({ path: b.path, message: "one row of towers, a cube on each place" });
    }
  } else if (beside.length > 0) {
    // Squares name the building's floor alone; a building beside would stand on squares unnamed.
    errors.push({ path: "/ground", message: '"row", where a building stands beside' });
  } else {
    const towers = towersOf(rows);
    ground.forEach((square, i) => {
      if (towers[square] === undefined) {
        errors.push({ path: `/ground/${i}`, message: "a square of the floor that holds a cube" });
      }
    });
    if (Object.keys(towers).some((tower) => !ground.includes(tower))) {
      errors.push({ path: "/ground", message: "every square that holds a cube" });
    }
  }
  for (const b of buildings) {
    if (hiddenOf(b.rows).length > maxHidden) {
      errors.push({ path: b.path, message: `${maxHidden} cubes at most hidden from sight` });
    }
    if (topHidden(b.rows)) {
      errors.push({ path: b.path, message: "a hidden cube that holds up a cube in sight" });
    }
    if (roomUnseen(b.rows)) {
      errors.push({ path: b.path, message: "no place where a cube more would stand unseen" });
    }
  }
  return errors;
}

/** The card of a number, or the error that names what the box lacks. */
export function cardOf(cards: readonly Card[], value: number, what: string): Card | SceneError {
  return (
    cards.find((card) => card.number === value) ?? {
      path: "/box",
      message: `a card of ${what}, ${value}`,
    }
  );
}

/** What a goal of a number answers: the card of it, the number and what shows it. */
export interface Counted {
  readonly thing: string;
  readonly value: number;
  readonly witness:
    | { readonly towers: Readonly<Record<string, number>>; readonly hidden: readonly string[] }
    | { readonly adds: Readonly<Record<string, number>> };
}

/**
 * How many cubes the building and the buildings beside it have, the hidden ones too, its witness
 * each tower's cubes and the cubes hidden, by their parts.
 */
export function countOf(
  rows: Rows,
  beside: readonly Beside[],
  cards: readonly Card[],
): Counted | SceneError {
  const buildings = buildingsOf(rows, beside);
  const value = buildings.reduce((sum, b) => sum + cubesOf(b.rows), 0);
  const card = cardOf(cards, value, "the count");
  if ("path" in card) return card;
  const towers: Record<string, number> = Object.assign(
    {},
    ...buildings.map((b) => towersOf(b.rows, b.prefix)),
  );
  const hidden = buildings.flatMap((b) => hiddenOf(b.rows, b.prefix));
  return { thing: card.id, value, witness: { towers, hidden } };
}

/** What the plan of the building lacks: a card of each tower's height, which a learner writes. */
export function planError(rows: Rows, cards: readonly Card[]): SceneError | null {
  const heights = [...new Set(Object.values(towersOf(rows)))].sort((a, b) => a - b);
  const lacks = heights.filter((h) => !cards.some((card) => card.number === h));
  return lacks.length === 0
    ? null
    : { path: "/box", message: `a card of each tower's height, ${lacks.join(" and ")}` };
}

/**
 * The wall a goal asks the row made into — given, or the wall of a building beside, one row of
 * towers as high each — and how many cubes it needs, its witness how many each tower of it needs;
 * or the error that names what cannot be: a building of more than one row, a wall shorter than the
 * row or lower than its tallest tower, or of more cubes than a building holds.
 */
export function wallOf(
  complete: Wall | { readonly to: string },
  rows: Rows,
  beside: readonly Beside[],
  cards: readonly Card[],
  maxCubes: number,
): { readonly wall: Wall; readonly counted: Counted } | SceneError {
  let wall: Wall = complete as Wall;
  if ("to" in complete) {
    const other = beside.find((b) => b.id === complete.to);
    const [row = [], ...more] = other?.rows ?? [];
    if (other === undefined || more.length > 0 || row.some((n) => n !== row[0] || n === 0)) {
      return {
        path: "/goal/complete/to",
        message: "a building beside, one row of towers as high each",
      };
    }
    wall = { length: row.length, height: row[0] ?? 0 };
  }
  const [row = [], ...more] = rows;
  if (more.length > 0)
    return { path: "/building/rows", message: "one row of towers, to make a wall" };
  if (row.length > wall.length || row.some((n) => n > wall.height)) {
    return {
      path: "/goal/complete",
      message: "a wall at least as long as the row and as high as its tallest tower",
    };
  }
  if (wall.length * wall.height > maxCubes) {
    return { path: "/goal/complete", message: `a wall of ${maxCubes} cubes at most` };
  }
  const adds = addsOf(rows, wall);
  const value = Object.values(adds).reduce((sum, n) => sum + n, 0);
  const card = cardOf(cards, value, "the cubes the wall needs");
  if ("path" in card) return card;
  return { wall, counted: { thing: card.id, value, witness: { adds } } };
}
