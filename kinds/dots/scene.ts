// A scene of the kind dots: a drawing of points and straight lines, or a sheet of squared paper
// read into one, with the pieces the lines cut, or in their place a lattice of pegs with the bands
// stretched on it; Pip's box of whole numbers; the operations it plays, by their names — pick, a
// tap on a piece that shades it, keep, a tap on the empty copy that keeps the pieces shaded as a
// copy, check, which lays the sides and the square corners of bands, and choose, a tap on a number
// of the box —; and the goal: how many triangles or squares the drawing holds, or how many of the
// bands are one. The reading finds no answer: the count is the kind's.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Band, type Lattice, readBands } from "./bands.js";
import { maxKeptPieces } from "./copies.js";
import { readPaper } from "./paper.js";
import { type Drawing, readDrawing, type Shape, shapes } from "./pieces.js";

/** The least and the greatest number of Pip's box. */
export const minNumber = 0;
export const maxNumber = 12;

/** The fewest and the most numbers of Pip's box. */
export const minBox = 2;
export const maxBox = 6;

/**
 * The operations a scene may play, in the order of the state's members; the solver tries the
 * moves of each in this order, and none of check.
 */
export const operationNames = ["pick", "keep", "check", "choose"] as const;
export type OperationName = (typeof operationNames)[number];

/** The goal: how many figures of a shape the drawing holds, or how many of the bands are one. */
export interface Goal {
  readonly of: Shape;
}

export interface Scene {
  /** The drawing of lines or of a sheet of paper; of no point and no piece on a scene of bands. */
  readonly drawing: Drawing;
  /** The lattice of a scene of bands, and null on a drawing. */
  readonly lattice: Lattice | null;
  /** The bands, in the scene's order; none on a drawing. */
  readonly bands: readonly Band[];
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
 * The goal of a scene: on a scene of bands the count names them, `"in": "bands"`, and on a drawing
 * it names nothing to count in.
 */
function readGoal(value: unknown, onBands: boolean, errors: SceneError[]): Goal | undefined {
  const goal = object(value, "/goal", errors, ["count"]);
  if (goal === undefined) return undefined;
  const count = object(goal.count, "/goal/count", errors, ["of"], ["in"]);
  if (count === undefined) return undefined;
  const of = string(count.of, "/goal/count/of", errors, shapes, `one of ${shapes.join(", ")}`);
  const named = Object.hasOwn(count, "in");
  if (named && count.in !== "bands") {
    errors.push({ path: "/goal/count/in", message: '"bands", where the bands are counted' });
    return undefined;
  }
  if (named && !onBands) {
    errors.push({ path: "/goal/count/in", message: "the scene's bands, which a lattice holds" });
    return undefined;
  }
  if (!named && onBands) {
    errors.push({
      path: "/goal/count",
      message: 'the member "in", "bands": a scene of bands counts them',
    });
    return undefined;
  }
  return of === undefined ? undefined : { of: of as Shape };
}

/** The members a scene draws by, unless a sheet of squared paper or a lattice stands in their place. */
const drawn = ["points", "lines"] as const;

/** The members of a scene of bands, which stand in place of every other way to draw. */
const banded = ["lattice", "bands"] as const;

/** Whether a scene is one of bands: it names the lattice or the bands, well formed or not. */
const onBands = (root: Readonly<Record<string, unknown>>): boolean =>
  banded.some((name) => Object.hasOwn(root, name));

/** The drawing of a scene of bands: no point, no line and no piece. */
const noDrawing: Drawing = { points: [], byName: new Map(), lines: [], stretches: [], pieces: [] };

type Drawn = Pick<Scene, "drawing" | "lattice" | "bands">;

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

/**
 * What the scene draws: its lattice and bands, both there, with nothing beside them; or the
 * drawing of its sheet of squared paper, with no points and lines beside it; or of its points and
 * lines, both there.
 */
function readDrawn(
  root: Readonly<Record<string, unknown>>,
  errors: SceneError[],
): Drawn | undefined {
  const given = drawn.filter((name) => Object.hasOwn(root, name));
  const paper = Object.hasOwn(root, "paper");
  if (onBands(root)) {
    for (const name of [...given, ...(paper ? ["paper"] : [])]) {
      errors.push({ path: pointer("", name), message: "no member beside a lattice and its bands" });
    }
    const read = present(root, banded, errors)
      ? readBands(root.lattice, root.bands, errors)
      : undefined;
    return read === undefined ? undefined : { drawing: noDrawing, ...read };
  }
  let drawing: Drawing | undefined;
  if (paper) {
    for (const name of given) {
      errors.push({ path: pointer("", name), message: "no member beside a sheet of paper" });
    }
    drawing = readPaper(root.paper, errors);
  } else if (present(root, drawn, errors)) {
    drawing = readDrawing(root.points, root.lines, errors);
  }
  return drawing === undefined ? undefined : { drawing, lattice: null, bands: [] };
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
  const bands = onBands(root);
  // Whether the scene names pick, well formed or not: one refused is told so at its own place.
  const picks = isObject(root.operations) && Object.hasOwn(root.operations, "pick");
  if (bands) {
    // Each operation of pieces is told that, and a keep nothing of the pick it would need.
    for (const name of (["pick", "keep"] as const).filter((one) => plays.has(one))) {
      refuse(name, "the pieces of a drawing or of a sheet of paper: a scene of bands has none");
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
  if (plays.has("check") && !bands) {
    refuse("check", "the scene's bands, whose sides and corners the operation lays");
  } else if (plays.has("check") && goal?.of === "triangle") {
    // What a check lays tells a square: beside a count of triangles it would ring a triangle.
    refuse("check", "a goal of squares, or none: a check lays what makes a band a square");
  }
  if (plays.has("choose") && root.box === undefined) {
    refuse("choose", "the scene's box, whose numbers the operation takes");
  }
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the drawing
 * refuses, as kinds/dots/pieces.ts lists it, the sheet of paper, as kinds/dots/paper.ts does, and
 * the bands, as kinds/dots/bands.ts does; and copies kept on a drawing of more pieces than a
 * copy's part names.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(
    input,
    "",
    errors,
    [],
    [...drawn, "paper", ...banded, "box", "operations", "goal"],
  );
  if (root === undefined) return { ok: false, errors };
  const read = readDrawn(root, errors);
  const box = root.box === undefined ? [] : readBox(root.box, errors);
  const plays =
    root.operations === undefined
      ? new Set<OperationName>()
      : readOperations(root.operations, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, onBands(root), errors);
  if (plays !== undefined) checkOperations(root, plays, read?.drawing, goal, errors);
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
