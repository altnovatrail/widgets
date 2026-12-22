// A target of darts: one to four boards, each two or three rings scoring from the centre out, its
// darts given by ring, and a label where boards are compared; the options a task offers; and the
// goals of a target. A board's score is read off its darts, as a child adds what each dart scores;
// which option the darts cannot make is the core of constraints' answer, each dart a variable whose
// values are the ring scores and the option the total of a constraint `sum`, so that a total no
// solution reaches is none.
import { constraintsLimit, solve } from "../../cores/constraints.js";
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";

/** The fewest and the most boards, rings of a board and darts in a board. */
export const maxBoards = 4;
export const minRings = 2;
export const maxRings = 3;
export const maxDarts = 4;

/** The largest score of a ring: four darts in it make 100, the largest number of the kind. */
export const maxRing = 25;

/** The largest score of a board: every dart in a ring of the largest score. */
export const maxScore = maxDarts * maxRing;

/** The fewest and the most options a task offers. */
export const minOptions = 2;
export const maxOptions = 6;

/** The longest label of a board, in characters. */
export const maxLabel = 24;

/**
 * A board's ID: small letters and digits from a letter, at most 12, with no hyphen, so that each
 * of its parts, "board-aiko-ring-1", reads one way.
 */
export const boardPattern = /^[a-z][a-z0-9]{0,11}$/;

/** A board's part and its parts': its rings from the centre, its darts and its total. */
export const boardPart = (id: string): string => `board-${id}`;
export const ringPart = (id: string, ring: number): string => `board-${id}-ring-${ring}`;
export const dartPart = (id: string, dart: number): string => `board-${id}-dart-${dart}`;
export const totalPart = (id: string): string => `board-${id}-total`;

/** An option's part, by its number. */
export const optionPart = (number: number): string => `option-${number}`;

/** A board of a target as a scene reads it. */
export interface Board {
  readonly id: string;
  readonly label: string | null;
  /** Each ring's score, from the centre out. */
  readonly rings: readonly number[];
  /** The ring of each dart given, from 1, the centre, in the scene's order; empty where none. */
  readonly hits: readonly number[];
}

/** What a dart in a ring scores, the ring counted from 1, the centre. */
export const scoreOf = (board: Board, ring: number): number => board.rings[ring - 1] as number;

/** A board's score: what its darts given score, read off them. */
export const boardScore = (board: Board): number =>
  board.hits.reduce((sum, ring) => sum + scoreOf(board, ring), 0);

function readLabel(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > maxLabel) {
    errors.push({ path, message: `a text of 1 to ${maxLabel} characters` });
    return undefined;
  }
  return value;
}

function readBoard(value: unknown, path: string, errors: SceneError[]): Board | undefined {
  const members = object(value, path, errors, ["id", "rings"], ["label", "hits"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const id = string(
    members.id,
    pointer(path, "id"),
    errors,
    boardPattern,
    "small letters and digits from a letter, at most 12",
  );
  const label =
    members.label === undefined ? null : readLabel(members.label, pointer(path, "label"), errors);
  const ringItems = array(members.rings, pointer(path, "rings"), errors, minRings, maxRings);
  const rings = (ringItems ?? []).map(
    (item, r) => integer(item, pointer(pointer(path, "rings"), r), errors, 1, maxRing) as number,
  );
  const hitsPath = pointer(path, "hits");
  const hitItems =
    members.hits === undefined ? [] : (array(members.hits, hitsPath, errors, 1, maxDarts) ?? []);
  // Rings not read hold a dart to the most a board has, so its error is not one of the rings'.
  const ringCount = ringItems === undefined ? maxRings : rings.length;
  const hits = hitItems.map(
    (item, d) => integer(item, pointer(hitsPath, d), errors, 1, ringCount) as number,
  );
  if (errors.length > before) return undefined;
  return { id: id as string, label: label as string | null, rings, hits };
}

/** The target's boards, 1 to maxBoards, each ID once; or undefined with its errors added. */
export function readTargets(value: unknown, errors: SceneError[]): Board[] | undefined {
  const items = array(value, "/targets", errors, 1, maxBoards);
  if (items === undefined) return undefined;
  const before = errors.length;
  const boards = items.map((item, b) => readBoard(item, pointer("/targets", b), errors));
  if (errors.length > before) return undefined;
  const seen = new Set<string>();
  for (const [b, board] of (boards as Board[]).entries()) {
    if (seen.has(board.id)) {
      errors.push({ path: pointer(pointer("/targets", b), "id"), message: "an ID no board has" });
    }
    seen.add(board.id);
  }
  return errors.length > before ? undefined : (boards as Board[]);
}

/** The options a task offers: minOptions to maxOptions whole numbers, each once. */
export function readOptions(value: unknown, errors: SceneError[]): number[] | undefined {
  const items = array(value, "/options", errors, minOptions, maxOptions);
  if (items === undefined) return undefined;
  const before = errors.length;
  const options = items.map(
    (item, i) => integer(item, pointer("/options", i), errors, 0, maxScore) as number,
  );
  for (const [i, option] of options.entries()) {
    if (errors.length === before && options.indexOf(option) !== i) {
      errors.push({ path: pointer("/options", i), message: "a number no option has" });
    }
  }
  return errors.length > before ? undefined : options;
}

/**
 * The goal of a target: a board's score, or the option the darts thrown cannot make, each a whole
 * number met where its option is chosen; or the board that scores the most or the fewest, its key
 * the board's part. Each with the witness that shows it.
 */
export type TargetGoal =
  | TargetNumber<"score">
  | TargetNumber<"impossible">
  | TargetBoard<"most">
  | TargetBoard<"fewest">;

/** A goal of a target whose key is a whole number. */
interface TargetNumber<Asks extends string> {
  readonly asks: Asks;
  readonly answer: number;
  readonly witness: { readonly [member: string]: Json };
}

/** A goal of a target whose key is a board. */
interface TargetBoard<Asks extends string> {
  readonly asks: Asks;
  /** The board's part. */
  readonly board: string;
  readonly witness: { readonly [member: string]: Json };
}

/** The names of the goals of a target, one of which a scene's goal gives. */
export const targetGoalNames = ["score", "impossible", "most", "fewest"] as const;

/** What the goals of a target read of a scene. */
export interface Target {
  readonly boards: readonly Board[];
  readonly options: readonly number[] | null;
}

/** The board a goal names by its ID and its score, or undefined with its error added. */
function readScore(value: unknown, target: Target, errors: SceneError[]): TargetGoal | undefined {
  const path = "/goal/score";
  const board = target.boards.find((b) => b.id === value);
  if (board === undefined || board.hits.length === 0) {
    errors.push({ path, message: "the ID of a board with darts" });
    return undefined;
  }
  const answer = boardScore(board);
  const witness = {
    board: boardPart(board.id),
    darts: board.hits.map((_, d) => dartPart(board.id, d + 1)),
    each: board.hits.map((ring) => scoreOf(board, ring)),
  };
  return { asks: "score", answer, witness };
}

/**
 * For each total, the first darts in the order of the core's search that make it, or null; and the
 * totals none make. Undefined where the core passes its limit of work on one of them.
 */
export function madeBy(
  board: Board,
  darts: number,
  totals: readonly number[],
  workLimit = constraintsLimit,
): { readonly made: Json[]; readonly none: number[] } | undefined {
  const domain = [...new Set(board.rings)].sort((a, b) => a - b);
  const variables = Array.from({ length: darts }, (_, d) => d);
  const made: Json[] = [];
  const none: number[] = [];
  for (const total of totals) {
    const problem = {
      domains: variables.map(() => domain),
      constraints: [{ kind: "sum" as const, variables, total }],
    };
    const solved = solve(problem, workLimit);
    if ("undecided" in solved) return undefined;
    const first = solved.solutions[0];
    made.push(first === undefined ? null : [...first]);
    if (first === undefined) none.push(total);
  }
  return { made, none };
}

/**
 * The option the darts thrown at the scene's one board cannot make together, two in one ring
 * allowed: for each option the core is asked for darts whose scores add up to it.
 */
function readImpossible(
  value: unknown,
  target: Target,
  errors: SceneError[],
): TargetGoal | undefined {
  const path = "/goal/impossible";
  const darts = integer(value, path, errors, 1, maxDarts);
  if (darts === undefined) return undefined;
  const board = target.boards[0] as Board;
  if (target.boards.length !== 1 || board.hits.length > 0) {
    errors.push({ path: "/targets", message: "one board, with no darts, which the darts hit" });
    return undefined;
  }
  if (target.options === null) {
    errors.push({ path: "/goal", message: "options beside the goal, which it reads" });
    return undefined;
  }
  const totals = madeBy(board, darts, target.options);
  if (totals === undefined) {
    // Four darts over three ring values make at most 81 tries, far within the core's limit: a
    // reading names what it could not decide rather than a fault the target does not have.
    errors.push({
      path,
      message: "darts the core of constraints decides within its limit of work",
    });
    return undefined;
  }
  const { made, none } = totals;
  if (none.length !== 1) {
    errors.push({
      path: "/options",
      message: `exactly one option the darts cannot make: ${none.length === 0 ? "none is" : `${none.join(", ")} are`}`,
    });
    return undefined;
  }
  const witness = { board: boardPart(board.id), darts, options: [...target.options], made };
  return { asks: "impossible", answer: none[0] as number, witness };
}

/** The board that scores the most or the fewest, or undefined with its error added. */
function readBest(
  asks: "most" | "fewest",
  value: unknown,
  target: Target,
  errors: SceneError[],
): TargetGoal | undefined {
  const path = pointer("/goal", asks);
  if (value !== true) {
    errors.push({ path, message: "true" });
    return undefined;
  }
  const { boards } = target;
  if (boards.length < 2) {
    errors.push({ path: "/targets", message: "two boards at least, which the goal compares" });
    return undefined;
  }
  const unnamed = boards.findIndex((board) => board.label === null);
  if (unnamed >= 0) {
    errors.push({
      path: pointer("/targets", unnamed),
      message: 'the member "label" is missing, which names a board compared',
    });
    return undefined;
  }
  const scores = boards.map(boardScore);
  const best = asks === "most" ? Math.max(...scores) : Math.min(...scores);
  const at = scores.flatMap((score, b) => (score === best ? [boardPart(boards[b]?.id ?? "")] : []));
  if (at.length > 1) {
    errors.push({
      path,
      message: `one board that scores ${asks === "most" ? "the most" : "the fewest"}: ${at.join(" and ")} tie at ${best}`,
    });
    return undefined;
  }
  const witness = { boards: boards.map((board) => boardPart(board.id)), scores };
  return { asks, board: at[0] as string, witness };
}

/**
 * The goal of a target, read off its boards or answered on the core, or undefined with its errors
 * added; options beside a goal that names a board are refused, and so are options that lack the
 * answer.
 */
export function readTargetGoal(
  value: unknown,
  target: Target,
  errors: SceneError[],
): TargetGoal | undefined {
  const before = errors.length;
  const members = object(value, "/goal", errors, [], [...targetGoalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = targetGoalNames.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${targetGoalNames.join(", ")}` });
    return undefined;
  }
  if (asks === "most" || asks === "fewest") {
    if (target.options !== null) {
      errors.push({ path: "/options", message: "no options beside a goal that names a board" });
      return undefined;
    }
    return readBest(asks, members[asks], target, errors);
  }
  const goal =
    asks === "score"
      ? readScore(members.score, target, errors)
      : readImpossible(members.impossible, target, errors);
  if (goal?.asks === "score" && target.options !== null && !target.options.includes(goal.answer)) {
    errors.push({ path: "/options", message: `options that hold the answer, ${goal.answer}` });
    return undefined;
  }
  return goal;
}
