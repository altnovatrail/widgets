// A scene of the kind sums, the number figure: a wall of number bricks, every brick above the
// bottom row the sum of the two under it, some given, some empty and one perhaps the "?"; Pip's box
// of number cards, which a tap puts into a brick or chooses; and at most one goal, answered on the
// core of constraints as the scene is read.
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Goal, readGoal } from "./goals.js";
import { type Brick, bricksOf, maxNumber, maxRows, minRows, type Place, stacks } from "./wall.js";

/** The most cards of Pip's box: two lines of five on a phone. */
export const maxBox = 10;

export interface Scene {
  /** The wall's bricks, from the bottom row up, each row from the left. */
  readonly bricks: readonly Place[];
  /** The "?", by its index among the bricks, or null where the wall asks none. */
  readonly asked: number | null;
  /** Pip's box, its numbers in the order it shows them, a number perhaps twice; null where none. */
  readonly box: readonly number[] | null;
  readonly goal: Goal | null;
}

const brickMessage = `a whole number from 0 to ${maxNumber}, null or "?"`;

/** A brick as the scene gives it, or undefined with its error added. */
function readBrick(value: unknown, path: string, errors: SceneError[]): Brick | undefined {
  if (value === null || value === "?") return value;
  if (typeof value !== "number") {
    errors.push({ path, message: brickMessage });
    return undefined;
  }
  return integer(value, path, errors, 0, maxNumber);
}

/** The path of a brick in the scene's wall, given from the top. */
const brickPath = (rows: number, brick: Place): string =>
  pointer(pointer("/wall", rows - brick.row), brick.place - 1);

/**
 * The wall: 2 or 3 rows from the top, the top one brick, each row one longer than the one above; at
 * most one "?"; every brick given above two given ones their sum.
 */
function readWall(value: unknown, errors: SceneError[]): Place[] | undefined {
  const items = array(value, "/wall", errors, minRows, maxRows);
  if (items === undefined) return undefined;
  const before = errors.length;
  const rows: Brick[][] = [];
  for (const [r, item] of items.entries()) {
    const at = pointer("/wall", r);
    const row = array(item, at, errors, r + 1, r + 1) ?? [];
    // A brick not read leaves an error, and the wall is not read: undefined stands in for it.
    rows.push(row.map((brick, p) => readBrick(brick, pointer(at, p), errors) as Brick));
  }
  if (errors.length > before) return undefined;
  const bricks = bricksOf(rows);
  for (const brick of bricks.filter((each) => each.holds === "?").slice(1)) {
    errors.push({ path: brickPath(rows.length, brick), message: 'one "?" at most' });
  }
  for (const { top, under } of stacks(bricks)) {
    const held = [top, ...under].map((index) => (bricks[index] as Place).holds);
    const [above, left, right] = held;
    if (held.every((brick) => typeof brick === "number")) {
      const sum = (left as number) + (right as number);
      if (above !== sum) {
        errors.push({
          path: brickPath(rows.length, bricks[top] as Place),
          message: `the sum of the two bricks under it, ${sum}`,
        });
      }
    }
  }
  return errors.length > before ? undefined : bricks;
}

/** Pip's box: 1 to maxBox numbers from 0 to maxNumber. */
function readBox(value: unknown, errors: SceneError[]): number[] | undefined {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return undefined;
  const before = errors.length;
  const box = items.flatMap(
    (item, i) => integer(item, pointer("/box", i), errors, 0, maxNumber) ?? [],
  );
  return errors.length > before ? undefined : box;
}

/**
 * A scene of sums as its schema has it, or every error it names. Beyond the schema it refuses a
 * second "?", a given brick that is not the sum of the two given under it, a goal that asks a
 * brick other than the "?", a wall that tells the "?" no number or two, or that has no filling or
 * two where the goal fills it, a try the rule cannot fill the wall from, and a box that lacks a
 * number a goal's state needs; as the schema does, a goal with no box.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  object(input, "", errors, ["wall"], ["box", "goal"]);
  const bricks = Object.hasOwn(input, "wall") ? readWall(input.wall, errors) : undefined;
  const box = input.box === undefined ? null : readBox(input.box, errors);
  if (bricks === undefined || box === undefined || errors.length > 0) return { ok: false, errors };
  const goal = input.goal === undefined ? null : readGoal(input.goal, bricks, box, errors);
  if (goal === undefined) return { ok: false, errors };
  const asked = bricks.findIndex((brick) => brick.holds === "?");
  return { ok: true, scene: { bricks, asked: asked < 0 ? null : asked, box, goal } };
}
