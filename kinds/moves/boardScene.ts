// A scene of a board of numbers as moves reads it: the numbers in the order they are written, and at
// most one goal — a number that is to be the last one, how many are to be left, or which of the
// numbers told is the one that can be the last, or the one that never can; or two ways told side by
// side, each laid whole into a log of its own.
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { inOrder, type Left, lastOnes, type Wiped, wipe } from "./board.js";
import {
  along,
  maxTold,
  optional,
  readAmong,
  readGoal,
  readLog,
  readMoves,
  readNumbers,
  readWays,
  type Told,
} from "./reading.js";

/** How many numbers a board has at first, the fewest and the most, and the greatest of them. */
export const minNumbers = 3;
export const maxNumbers = 7;
export const maxWritten = 20;

/** What a tap plays on a board, and its goals. */
export const boardMoves = ["wipe"] as const;
export const boardGoals = ["last", "left", "comes", "never"] as const;

/**
 * A number alone on the board; so many numbers left, whichever they are; or which of some
 * numbers can be the last one, or never can.
 */
export type BoardGoal =
  | { readonly asks: "last"; readonly number: number }
  | { readonly asks: "left"; readonly count: number }
  | {
      readonly asks: "comes" | "never";
      readonly among: readonly number[];
      /** The one of them that answers. */
      readonly number: number;
    };

export interface BoardScene {
  readonly mode: "board";
  /** The numbers at first, in the order they are written. */
  readonly numbers: readonly number[];
  /** Whether a tap wipes numbers. */
  readonly wipe: boolean;
  readonly ways: readonly Told<Wiped, Left>[] | null;
  readonly log: number;
  readonly goal: BoardGoal | null;
}

/** A move of a board, as the scene and a widget give it: the two numbers wiped. */
export function readWiped(value: unknown): Wiped | undefined {
  if (!isObject(value) || Object.keys(value).length !== 1) return undefined;
  const two = value.wipe;
  if (!Array.isArray(two) || two.length !== 2) return undefined;
  const [a, b]: unknown[] = two;
  const written = (n: unknown): n is number =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= maxWritten;
  return written(a) && written(b) ? [a, b] : undefined;
}

/** The moves of a way, each of which wipes two numbers that stand there. */
function readWay(
  value: unknown,
  path: string,
  errors: SceneError[],
  numbers: readonly number[] | undefined,
): Pick<Told<Wiped, Left>, "moves" | "lines"> | undefined {
  const items = array(value, path, errors, 1, maxTold);
  if (items === undefined) return undefined;
  const moves = items.flatMap((item, i) => {
    const two = readWiped(item);
    if (two !== undefined) return [two];
    errors.push({ path: pointer(path, i), message: "a move, wipe with two numbers" });
    return [];
  });
  if (moves.length < items.length || numbers === undefined) return undefined;
  const played = along(inOrder(numbers), moves, wipe);
  if ("lines" in played) return { moves, lines: played.lines };
  errors.push({ path: pointer(path, played.stuck), message: "two numbers that stand there" });
  return undefined;
}

function readBoardGoal(
  value: unknown,
  errors: SceneError[],
  numbers: readonly number[] | undefined,
  plays: boolean,
): BoardGoal | undefined {
  const goal = readGoal(value, errors, boardGoals);
  if (goal === undefined) return undefined;
  const { name, given, path } = goal;
  const range = [0, maxWritten] as const;
  if (name === "comes" || name === "never") {
    const members = object(given, path, errors, ["among"], []);
    if (members === undefined) return undefined;
    const can = numbers === undefined ? undefined : lastOnes(inOrder(numbers));
    const found = readAmong(name, members.among, path, errors, range, can, "be the last one");
    return found && { asks: name, ...found };
  }
  if (!plays) {
    errors.push({ path, message: `${name} only where the scene plays wipe` });
    return undefined;
  }
  if (name === "last") {
    const number = integer(given, path, errors, ...range);
    return number === undefined ? undefined : { asks: "last", number };
  }
  const count = integer(given, path, errors, 1, (numbers?.length ?? maxNumbers) - 1);
  return count === undefined ? undefined : { asks: "left", count };
}

/**
 * A scene of a board. Beyond the schema it refuses a move told that wipes a number that does not
 * stand there, as many numbers to be left as the board has or more, and numbers among which none or more
 * than one answers. Its log has room for every move where the scene names no other.
 */
export function readBoardScene(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): BoardScene | undefined {
  object(input, "", errors, ["board"], ["moves", "ways", "log", "goal"]);
  const size = [minNumbers, maxNumbers] as const;
  const members = object(input.board, "/board", errors, ["numbers"], []);
  const numbers =
    members && readNumbers(members.numbers, "/board/numbers", errors, size, [1, maxWritten], true);
  const moves = readMoves(input.moves, errors, boardMoves);
  const ways = optional(input.ways, () =>
    readWays(input, errors, (value, path) => readWay(value, path, errors, numbers)),
  );
  const plays = moves !== undefined && moves.length > 0;
  const goal = optional(input.goal, (v) => readBoardGoal(v, errors, numbers, plays));
  const log = input.log === undefined ? (numbers?.length ?? 1) - 1 : readLog(input.log, errors, 0);
  return numbers === undefined ||
    moves === undefined ||
    ways === undefined ||
    goal === undefined ||
    log === undefined
    ? undefined
    : { mode: "board", numbers, wipe: plays, ways, log, goal };
}
