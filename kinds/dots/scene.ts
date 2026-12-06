// A scene of the kind dots: a drawing of points and straight lines, or a sheet of squared paper
// read into one, with the pieces the lines cut; Pip's box of whole numbers; the operations it
// plays, by their names — pick, a tap on a piece that shades it, keep, a tap on the empty copy
// that keeps the pieces shaded as a copy, and choose, a tap on a number of the box —; and the
// goal: how many triangles or squares the drawing holds. The reading finds no answer: the count
// is the kind's.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { maxKeptPieces } from "./copies.js";
import { readPaper } from "./paper.js";
import { type Drawing, readDrawing, type Shape, shapes } from "./pieces.js";

/** The least and the greatest number of Pip's box. */
export const minNumber = 0;
export const maxNumber = 12;

/** The fewest and the most numbers of Pip's box. */
export const minBox = 2;
export const maxBox = 6;

/** The operations a scene may play, in the order the solver tries their moves. */
export const operationNames = ["pick", "keep", "choose"] as const;
export type OperationName = (typeof operationNames)[number];

/** The goal: how many figures of a shape the drawing holds. */
export interface Goal {
  readonly of: Shape;
}

export interface Scene {
  readonly drawing: Drawing;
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

function readGoal(value: unknown, errors: SceneError[]): Goal | undefined {
  const goal = object(value, "/goal", errors, ["count"]);
  if (goal === undefined) return undefined;
  const count = object(goal.count, "/goal/count", errors, ["of"]);
  if (count === undefined) return undefined;
  const of = string(count.of, "/goal/count/of", errors, shapes, `one of ${shapes.join(", ")}`);
  return of === undefined ? undefined : { of: of as Shape };
}

/** The members a scene draws by, unless a sheet of squared paper stands in their place. */
const drawn = ["points", "lines"] as const;

/**
 * The scene's drawing: of its points and lines, both there, or of its sheet of squared paper, with
 * neither beside it.
 */
function readDrawn(root: Readonly<Record<string, unknown>>, errors: SceneError[]) {
  const given = drawn.filter((name) => Object.hasOwn(root, name));
  if (Object.hasOwn(root, "paper")) {
    for (const name of given) {
      errors.push({ path: pointer("", name), message: "no member beside a sheet of paper" });
    }
    return readPaper(root.paper, errors);
  }
  for (const name of drawn.filter((member) => !given.includes(member))) {
    errors.push({ path: "", message: `the member "${name}" is missing` });
  }
  return given.length < drawn.length ? undefined : readDrawing(root.points, root.lines, errors);
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the drawing
 * refuses, as kinds/dots/pieces.ts lists it, and the sheet of paper, as kinds/dots/paper.ts does;
 * and copies kept on a drawing of more pieces than a copy's part names.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, [], [...drawn, "paper", "box", "operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const drawing = readDrawn(root, errors);
  const box = root.box === undefined ? [] : readBox(root.box, errors);
  const plays =
    root.operations === undefined
      ? new Set<OperationName>()
      : readOperations(root.operations, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors);
  // Whether the scene names pick, well formed or not: one refused is told so at its own place.
  const picks = isObject(root.operations) && Object.hasOwn(root.operations, "pick");
  if (plays?.has("keep") && !picks) {
    errors.push({
      path: "/operations/keep",
      message: "the operation pick, whose pieces shaded a copy keeps",
    });
  }
  if (plays?.has("keep") && drawing !== undefined && drawing.pieces.length > maxKeptPieces) {
    errors.push({
      path: "/operations/keep",
      message: `a drawing of at most ${maxKeptPieces} pieces, a copy of which is a part by its ID`,
    });
  }
  if (plays?.has("choose") && root.box === undefined) {
    errors.push({
      path: "/operations/choose",
      message: "the scene's box, whose numbers the operation takes",
    });
  }
  if (
    drawing === undefined ||
    box === undefined ||
    plays === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { drawing, box, plays, goal } };
}
