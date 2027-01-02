// What the operations share that take the whole flat panel for a picture of their own, with no board
// under it: a rectangle with strips along two sides, a slanting square among four triangles, a
// square whose sides are pulled, a triangle of small ones, a table with a ball, a board of shots.
// Such an operation reads a sheet of one bare cell, stands beside no other on the flat panel, and is
// seen flat alone. A new one takes its name at the end of the list.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Beside, Operation } from "./operation.js";
import type { Sheet, State } from "./sheet.js";

/** The operations with a picture of their own, in the registry's order. */
export const aloneNames = ["strips", "pinwheel", "pull", "triangles", "bounce", "shots"] as const;
export type AloneName = (typeof aloneNames)[number];

/** The operations of the flat panel registered before the first of them. */
const before = [
  ...["overlay", "choose", "step", "path", "cut", "paper", "polyomino", "strip", "card"],
  ...["pile", "fill", "candidates", "count_from", "lay_on", "walk_option", "factors", "lines"],
];

/** The operations of the kind one with a picture of its own stands apart from, each pair named once. */
export const aloneApart = (name: AloneName): NonNullable<Operation["flatApart"]> =>
  [...before, ...aloneNames.slice(0, aloneNames.indexOf(name))].map((other) => ({
    name: other,
    why: "its picture takes the whole flat panel, which lays it alone",
  }));

/** Whether a sheet is cells alone: nothing cut out, laid, painted or numbered. */
export const bare = (sheet: Sheet): boolean => {
  const { rows: _r, cols: _c, holes, walls, marks, ...more } = sheet;
  return holes.size + walls.size + marks.size + Object.keys(more).length === 0;
};

/** Refuses a sheet that is more than one bare cell: the picture is drawn off the parameters. */
export function checkAloneSheet(sheet: Sheet, path: string, errors: SceneError[]): void {
  if (sheet.rows * sheet.cols === 1 && bare(sheet)) return;
  errors.push({
    path,
    message: "a sheet of one cell with nothing on it: the picture is drawn off the parameters",
  });
}

/** The parameters as they were read, or undefined with an error where the flat panel lays none. */
export function bindAlone<Options>(
  options: Options,
  { flat, options: offered }: Beside,
  path: string,
  errors: SceneError[],
): Options | undefined {
  if (flat !== true) {
    errors.push({
      path,
      message: "a picture of its own on the table: only a scene seen flat lays it",
    });
  } else if (offered !== undefined) {
    errors.push({
      path,
      message: "a picture of its own beside a task's options: the flat panel lays it alone",
    });
  } else return options;
  return undefined;
}

/** A move's one member and what it holds, or undefined where it has none or more. */
export function oneMember(move: unknown): readonly [string, unknown] | undefined {
  const entries = isObject(move) ? Object.entries(move) : [];
  return entries.length === 1 ? entries[0] : undefined;
}

export const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The state with the operation's member written anew. */
export const kept = (state: State, name: AloneName, value: Json): Played<State> => ({
  ok: true,
  state: { ...state, [name]: value },
});

/** A switch a move turns one way or the other, as the corner put on and taken off. */
export const switches = ["on", "off"] as const;

/** Two whole numbers within bounds, or undefined. */
export function twoWholes(
  value: unknown,
  min: number,
  max: number,
): readonly [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  const [a, b] = value as readonly unknown[];
  const whole = (n: unknown): n is number =>
    Number.isSafeInteger(n) && (n as number) >= min && (n as number) <= max;
  return whole(a) && whole(b) ? [a, b] : undefined;
}
