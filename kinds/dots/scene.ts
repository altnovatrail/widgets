// A scene of the kind dots: a drawing of points and straight lines, with the pieces the lines cut;
// Pip's box of whole numbers; the operations it plays, by their names — pick, a tap on a piece
// that shades it, and choose, a tap on a number of the box —; and the goal: how many triangles or
// squares the drawing holds. The reading finds no answer: the count is the kind's.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Drawing, readDrawing, type Shape, shapes } from "./pieces.js";

/** The least and the greatest number of Pip's box. */
export const minNumber = 0;
export const maxNumber = 12;

/** The fewest and the most numbers of Pip's box. */
export const minBox = 2;
export const maxBox = 6;

/** The operations a scene may play, in the order the solver tries their moves. */
export const operationNames = ["pick", "choose"] as const;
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

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the drawing
 * refuses, as kinds/dots/pieces.ts lists it.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["points", "lines"], ["box", "operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const drawing = readDrawing(root.points, root.lines, errors);
  const box = root.box === undefined ? [] : readBox(root.box, errors);
  const plays =
    root.operations === undefined
      ? new Set<OperationName>()
      : readOperations(root.operations, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors);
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
