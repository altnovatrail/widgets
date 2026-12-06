// A scene of the kind dots: a drawing of points and straight lines, or a sheet of squared paper
// read into one, with the pieces the lines cut, or in their place a lattice of pegs with the bands
// stretched on it, or a lattice of points with sticks on its sides; Pip's box of whole numbers; the
// operations it plays, by their names — pick, a tap on a piece that shades it, keep, a tap on the
// empty copy that keeps the pieces shaded as a copy, check, which lays the sides and the square
// corners of bands, lay, a tap on an empty place that lays a stick there, and choose, a tap on a
// number of the box —; and the goal: how many triangles or squares the drawing holds, how many of
// the bands are one, or how many sticks lie, how many a row of squares takes and how many squares
// the sticks make. The reading finds no answer: the count is the kind's.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Band, type Lattice, readBands } from "./bands.js";
import { maxKeptPieces } from "./copies.js";
import { readPaper } from "./paper.js";
import { type Drawing, readDrawing, type Shape, shapes } from "./pieces.js";
import { growsTo, maxRow, minRow, readSticks, rowOf, type Sticks } from "./sticks.js";

/**
 * The least and the greatest number of Pip's box: the numbers of a first year, which the answers
 * and the traps of the tasks of sticks reach and do not pass.
 */
export const minNumber = 0;
export const maxNumber = 20;

/** The fewest and the most numbers of Pip's box. */
export const minBox = 2;
export const maxBox = 6;

/**
 * The operations a scene may play, in the order of the state's members; the solver tries the
 * moves of each in this order, and none of check.
 */
export const operationNames = ["pick", "keep", "check", "lay", "choose"] as const;
export type OperationName = (typeof operationNames)[number];

/** What a goal counts: figures of a shape, or sticks. */
export const counts = [...shapes, "sticks"] as const;

/**
 * The goal: how many figures of a shape the drawing holds, how many of the bands are one, or how
 * many squares the sticks make; or how many sticks lie, or with a row how many sticks a row of
 * that many squares side by side takes.
 */
export type Goal = { readonly of: Shape } | { readonly of: "sticks"; readonly row: number | null };

export interface Scene {
  /** The drawing of lines or of a sheet of paper; of no point and no piece on a lattice. */
  readonly drawing: Drawing;
  /** The lattice of pegs of a scene of bands, and null on any other. */
  readonly lattice: Lattice | null;
  /** The bands, in the scene's order; none on any other scene. */
  readonly bands: readonly Band[];
  /** The lattice of points of a scene of sticks with its sticks, and null on any other. */
  readonly sticks: Sticks | null;
  /** Pip's box, its numbers in the order it shows them; empty where the scene has none. */
  readonly box: readonly number[];
  /** The operations the scene plays. */
  readonly plays: ReadonlySet<OperationName>;
  readonly goal: Goal | null;
}

/** The part of a number of Pip's box, as line names the things of its box. */
export const boxPart = (number: number): string => `box-${number}`;

/** The part of a piece. */
export const piecePart = (piece: number): string => `piece-${piece}`;

function readBox(value: unknown, errors: SceneError[]): number[] | undefined {
  const items = array(value, "/box", errors, minBox, maxBox);
  if (items === undefined) return undefined;
  const box: number[] = [];
  for (const [i, item] of items.entries()) {
    const number = integer(item, pointer("/box", i), errors, minNumber, maxNumber);
    if (number === undefined) return undefined;
    if (box.includes(number)) {
      errors.push({ path: pointer("/box", i), message: "a number the box holds once" });
      return undefined;
    }
    box.push(number);
  }
  return box;
}

function readOperations(value: unknown, errors: SceneError[]): Set<OperationName> | undefined {
  const members = object(value, "/operations", errors, [], operationNames);
  if (members === undefined) return undefined;
  const plays = new Set<OperationName>();
  for (const name of operationNames) {
    if (!Object.hasOwn(members, name)) continue;
    // An operation has no parameter yet: its member is an empty object.
    if (object(members[name], pointer("/operations", name), errors, []) !== undefined) {
      plays.add(name);
    }
  }
  return plays;
}

/**
 * What a scene draws on: a lattice with bands, a lattice with sticks, a lattice that says neither,
 * which is refused as such and told nothing that holds of one of the two alone, or a drawing of
 * pieces.
 */
type Ground = "bands" | "sticks" | "lattice" | "drawing";

/** A scene on a lattice, as an operation of pieces is told of it. */
const onLattice = {
  bands: "a scene of bands",
  sticks: "a scene of sticks",
  lattice: "a scene on a lattice",
} as const;

/**
 * The goal of a scene: on a scene of bands the count names them, `"in": "bands"`, and on any other
 * it names nothing to count in; sticks are counted on a scene of sticks alone, which counts no
 * triangle, and a row is of a count of sticks.
 */
function readGoal(value: unknown, ground: Ground, errors: SceneError[]): Goal | undefined {
  const before = errors.length;
  const goal = object(value, "/goal", errors, ["count"]);
  if (goal === undefined) return undefined;
  const count = object(goal.count, "/goal/count", errors, ["of"], ["in", "row"]);
  if (count === undefined) return undefined;
  const of = string(count.of, "/goal/count/of", errors, counts, `one of ${counts.join(", ")}`);
  const named = Object.hasOwn(count, "in");
  if (named && count.in !== "bands") {
    errors.push({ path: "/goal/count/in", message: '"bands", where the bands are counted' });
  } else if (named && (ground === "sticks" || ground === "drawing")) {
    errors.push({ path: "/goal/count/in", message: "the scene's bands, which a lattice holds" });
  } else if (!named && ground === "bands") {
    errors.push({
      path: "/goal/count",
      message: 'the member "in", "bands": a scene of bands counts them',
    });
  }
  if (of === "sticks" && (ground === "bands" || ground === "drawing")) {
    errors.push({ path: "/goal/count/of", message: "the scene's sticks, which a lattice holds" });
  } else if (of === "triangle" && ground === "sticks") {
    errors.push({
      path: "/goal/count/of",
      message: "sticks or square: sticks on the sides of a lattice make no triangle",
    });
  }
  let row: number | null | undefined = null;
  if (Object.hasOwn(count, "row") && of !== undefined && of !== "sticks") {
    // No number makes a row of a count of figures, so the row is told that alone.
    errors.push({ path: "/goal/count/row", message: "a count of sticks, whose row it is" });
  } else if (Object.hasOwn(count, "row")) {
    row = integer(count.row, "/goal/count/row", errors, minRow, maxRow);
  }
  if (of === undefined || row === undefined || errors.length > before) return undefined;
  return of === "sticks" ? { of, row } : { of: of as Shape };
}

/** The members a scene draws by, unless a sheet of squared paper or a lattice stands in their place. */
const drawn = ["points", "lines"] as const;

/** The members of a scene of bands, which stand in place of every other way to draw. */
const banded = ["lattice", "bands"] as const;

/** The members of a scene of sticks, which stand in place of every other way to draw. */
const sticked = ["lattice", "sticks"] as const;

/**
 * What a scene draws on, by the members it names, well formed or not: bands where it names them;
 * sticks where it names them or empty places and no bands; a lattice that says neither; a drawing
 * otherwise.
 */
function groundOf(root: Readonly<Record<string, unknown>>): Ground {
  const has = (name: string) => Object.hasOwn(root, name);
  if (has("bands")) return "bands";
  if (has("sticks") || has("empty")) return "sticks";
  return has("lattice") ? "lattice" : "drawing";
}

/** The drawing of a scene on a lattice: no point, no line and no piece. */
const noDrawing: Drawing = { points: [], byName: new Map(), lines: [], stretches: [], pieces: [] };

type Drawn = Pick<Scene, "drawing" | "lattice" | "bands" | "sticks">;

/** Whether the scene has every member of a group, each one it lacks named missing at the scene. */
function present(
  root: Readonly<Record<string, unknown>>,
  group: readonly string[],
  errors: SceneError[],
): boolean {
  const missing = group.filter((name) => !Object.hasOwn(root, name));
  for (const name of missing) {
    errors.push({ path: "", message: `the member "${name}" is missing` });
  }
  return missing.length === 0;
}

/** Each member of a scene that draws another way than the scene does, refused at its place. */
function alone(
  root: Readonly<Record<string, unknown>>,
  others: readonly string[],
  message: string,
  errors: SceneError[],
): void {
  for (const name of others.filter((other) => Object.hasOwn(root, other))) {
    errors.push({ path: pointer("", name), message });
  }
}

/**
 * What the scene draws: its lattice and bands, both there, with nothing beside them; or its
 * lattice and sticks, likewise; or the drawing of its sheet of squared paper, with no points and
 * lines beside it; or of its points and lines, both there.
 */
function readDrawn(
  root: Readonly<Record<string, unknown>>,
  errors: SceneError[],
): Drawn | undefined {
  const ground = groundOf(root);
  if (ground === "lattice") {
    alone(root, [...drawn, "paper"], "no member beside a lattice and its bands or sticks", errors);
    errors.push({ path: "", message: 'the member "bands" or "sticks" is missing' });
    return undefined;
  }
  if (ground === "bands") {
    const others = [...drawn, "paper", "sticks", "empty"];
    alone(root, others, "no member beside a lattice and its bands", errors);
    const read = present(root, banded, errors)
      ? readBands(root.lattice, root.bands, errors)
      : undefined;
    return read === undefined ? undefined : { drawing: noDrawing, ...read, sticks: null };
  }
  if (ground === "sticks") {
    alone(root, [...drawn, "paper"], "no member beside a lattice and its sticks", errors);
    const sticks = present(root, sticked, errors)
      ? readSticks(root.lattice, root.sticks, root.empty, errors)
      : undefined;
    return sticks === undefined
      ? undefined
      : { drawing: noDrawing, lattice: null, bands: [], sticks };
  }
  let drawing: Drawing | undefined;
  if (Object.hasOwn(root, "paper")) {
    alone(root, drawn, "no member beside a sheet of paper", errors);
    drawing = readPaper(root.paper, errors);
  } else if (present(root, drawn, errors)) {
    drawing = readDrawing(root.points, root.lines, errors);
  }
  return drawing === undefined ? undefined : { drawing, lattice: null, bands: [], sticks: null };
}

/** What an operation needs of the scene, which the reading names at the operation where it lacks it. */
function checkOperations(
  root: Readonly<Record<string, unknown>>,
  plays: ReadonlySet<OperationName>,
  drawing: Drawing | undefined,
  goal: Goal | null | undefined,
  errors: SceneError[],
): void {
  const refuse = (name: OperationName, message: string) =>
    errors.push({ path: pointer("/operations", name), message });
  const ground = groundOf(root);
  // Whether the scene names pick, well formed or not: one refused is told so at its own place.
  const picks = isObject(root.operations) && Object.hasOwn(root.operations, "pick");
  if (ground !== "drawing") {
    // Each operation of pieces is told that, and a keep nothing of the pick it would need.
    for (const name of (["pick", "keep"] as const).filter((one) => plays.has(one))) {
      refuse(name, `the pieces of a drawing or of a sheet of paper: ${onLattice[ground]} has none`);
    }
  } else if (plays.has("keep") && !picks) {
    refuse("keep", "the operation pick, whose pieces shaded a copy keeps");
  }
  if (plays.has("keep") && drawing !== undefined && drawing.pieces.length > maxKeptPieces) {
    refuse(
      "keep",
      `a drawing of at most ${maxKeptPieces} pieces, a copy of which is a part by its ID`,
    );
  }
  if (plays.has("check") && (ground === "sticks" || ground === "drawing")) {
    refuse("check", "the scene's bands, whose sides and corners the operation lays");
  } else if (plays.has("check") && goal?.of === "triangle") {
    // What a check lays tells a square: beside a count of triangles it would ring a triangle.
    refuse("check", "a goal of squares, or none: a check lays what makes a band a square");
  }
  if (
    plays.has("lay") &&
    ground !== "lattice" &&
    (ground !== "sticks" || root.empty === undefined)
  ) {
    refuse("lay", "the scene's empty places, on one of which the operation lays a stick");
  }
  if (plays.has("choose") && root.box === undefined) {
    refuse("choose", "the scene's box, whose numbers the operation takes");
  }
}

/**
 * The row a goal asks grows from the sticks the scene gives: they are a row of squares side by
 * side, one square or more and no more than the row asked, so that the picture is of the question.
 * Where the scene lays sticks, they can grow the row to the one asked: a scene whose empty places
 * lack a place of it, by a slip of its author, would have a learner lay every stick and never
 * make the row.
 */
function checkRow(
  sticks: Sticks | null,
  goal: Goal | null,
  plays: ReadonlySet<OperationName> | undefined,
  errors: SceneError[],
): void {
  if (sticks === null || goal?.of !== "sticks" || goal.row === null) return;
  const squares = rowOf(sticks.lying);
  if (squares === null || squares > goal.row) {
    errors.push({
      path: "/goal/count/row",
      message: `the scene's sticks as a row of 1 to ${goal.row} squares side by side, which the row asked grows from`,
    });
  } else if (plays?.has("lay") && !growsTo(sticks, goal.row)) {
    errors.push({
      path: "/operations/lay",
      message: `a row shorter than the ${goal.row} squares asked, and empty places that hold every place it still lacks: sticks laid grow the row`,
    });
  }
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the drawing
 * refuses, as kinds/dots/pieces.ts lists it, the sheet of paper, as kinds/dots/paper.ts does, the
 * bands, as kinds/dots/bands.ts does, and the sticks, as kinds/dots/sticks.ts does; copies kept
 * on a drawing of more pieces than a copy's part names; a row asked of sticks that are no row of
 * squares, or a longer one than asked; and sticks laid under a row asked that no laying makes.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(
    input,
    "",
    errors,
    [],
    [...drawn, "paper", ...banded, "sticks", "empty", "box", "operations", "goal"],
  );
  if (root === undefined) return { ok: false, errors };
  const read = readDrawn(root, errors);
  const box = root.box === undefined ? [] : readBox(root.box, errors);
  const plays =
    root.operations === undefined
      ? new Set<OperationName>()
      : readOperations(root.operations, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, groundOf(root), errors);
  if (plays !== undefined) checkOperations(root, plays, read?.drawing, goal, errors);
  if (read !== undefined && goal !== undefined) checkRow(read.sticks, goal, plays, errors);
  if (
    read === undefined ||
    box === undefined ||
    plays === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { ...read, box, plays, goal } };
}
