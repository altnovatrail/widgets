// A scene of the kind expr with a letter: a row, a wall or two machines whose boxes hold a number
// and so many letters; the letter's name; the numbers that may stand in its place, on cards of the
// row of options or named for a fork; and the goal. The reading works out what every box holds and
// the one number the letter stands for, and refuses a scene that leaves it open.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { factorPattern, opOf, opPattern, TIMES } from "./chain.js";
import {
  brickPart,
  type Cell,
  type Cells,
  type Expr,
  type Form,
  forms,
  LETTER,
  type Letter,
  type LetterOp,
  letters,
  machineTile,
  maxCount,
  maxTold,
  maxWorth,
  rowPart,
  through,
  together,
  worth,
} from "./letter.js";
import { maxBox } from "./things.js";

/** The fewest and the most boxes of a row: eight are as many as a phone's panel holds a finger apart. */
export const minRow = 3;
export const maxRow = 8;

/** The fewest and the most rows of a wall. */
export const minRows = 3;
export const maxRows = 4;

/** The machines set side by side, and the most boxes each takes the letter through. */
export const machines = 2;
export const maxMachineOps = 3;

/** The goals: the number the letter stands for, what a box holds, or the number it comes to. */
export const letterGoals = ["letter", "expr", "tile"] as const;
export type LetterGoal =
  { readonly asks: "letter" } | { readonly asks: "expr" | "tile"; readonly at: string };

export interface LetterScene {
  readonly mode: "letter";
  readonly form: Form;
  readonly letter: Letter;
  readonly cells: Cells;
  /** What each machine does to the letter, its boxes from the left; none beside a row or a wall. */
  readonly ops: readonly (readonly LetterOp[])[];
  /** The box the learner is to name by the letter, or null where the scene gives the letter. */
  readonly name: string | null;
  /** What every box holds once the letter stands where it should. */
  readonly right: ReadonlyMap<string, Expr>;
  /** The number the letter stands for. */
  readonly value: number;
  /** The cards of the row of options, numbers to put in place of the letter. */
  readonly box: readonly number[];
  /** Every number that may stand in the letter's place: the cards, then those a fork names. */
  readonly numbers: readonly number[];
  /** No card is chosen here: a tap on one puts its number in. */
  readonly choices: readonly never[];
  readonly goal: LetterGoal | null;
}

/** The picture as read, before what the boxes hold is worked out. */
interface Drawn {
  readonly form: Form;
  readonly cells: Cells;
  readonly ops: readonly (readonly LetterOp[])[];
}

const byId = (cells: readonly Cell[]): Cells => new Map(cells.map((cell) => [cell.id, cell]));

/** What a box at the start of a picture may hold. */
function readStart(
  value: unknown,
  path: string,
  letter: Letter,
  errors: SceneError[],
): Expr | null | undefined {
  if (value === null) return null;
  if (value === letter) return LETTER;
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= maxCount) {
    return { ones: value, letters: 0 };
  }
  errors.push({ path, message: `a number from 0 to ${maxCount}, the letter "${letter}" or null` });
  return undefined;
}

/** A box that is made of others: the scene leaves it empty. */
function readMade(value: unknown, path: string, errors: SceneError[]): void {
  if (value !== null) errors.push({ path, message: "null, a box made of two others" });
}

/** That the boxes at the start give one unknown: one to name, or the letter on one or more. */
function checkStart(start: readonly (Expr | null)[], path: string, errors: SceneError[]): void {
  const open = start.filter((given) => given === null).length;
  const named = start.filter((given) => given !== null && given.letters > 0).length;
  if (open > 1 || (open === 1) === named > 0) {
    const message = "one box to name, null, or the letter on one box or more, among the first";
    errors.push({ path, message });
  }
}

function readRow(value: unknown, letter: Letter, errors: SceneError[]): Drawn | undefined {
  const path = "/letter/row";
  const items = array(value, path, errors, minRow, maxRow);
  if (items === undefined) return undefined;
  const before = errors.length;
  const last = items.length - 1;
  const cells = items.map((item, i): Cell => {
    const at = pointer(path, i);
    const start = i < 2 ? readStart(item, at, letter, errors) : null;
    if (i >= 2 && i < last) readMade(item, at, errors);
    return {
      id: rowPart(i + 1),
      line: 1,
      place: i + 1,
      given: start ?? null,
      told: i === last ? (integer(item, at, errors, 0, maxTold) ?? null) : null,
      of: i < 2 ? [] : [rowPart(i - 1), rowPart(i)],
    };
  });
  if (errors.length > before) return undefined;
  checkStart(
    cells.slice(0, 2).map(({ given }) => given),
    path,
    errors,
  );
  return errors.length > before ? undefined : { form: "row", cells: byId(cells), ops: [] };
}

function readWall(value: unknown, letter: Letter, errors: SceneError[]): Drawn | undefined {
  const path = "/letter/wall";
  const rows = array(value, path, errors, minRows, maxRows);
  if (rows === undefined) return undefined;
  const before = errors.length;
  const count = rows.length;
  // The rows come from the top, as a wall of sums has them; a brick's row counts from the bottom.
  const read = rows.map((row, i): Cell[] => {
    const at = pointer(path, i);
    const line = count - i;
    return (array(row, at, errors, i + 1, i + 1) ?? []).map((item, k): Cell => {
      const place = k + 1;
      const where = pointer(at, k);
      const start = line === 1 ? readStart(item, where, letter, errors) : null;
      if (line > 1 && i > 0) readMade(item, where, errors);
      return {
        id: brickPart(line, place),
        line,
        place,
        given: start ?? null,
        told: i === 0 ? (integer(item, where, errors, 0, maxTold) ?? null) : null,
        of: line === 1 ? [] : [brickPart(line - 1, place), brickPart(line - 1, place + 1)],
      };
    });
  });
  if (errors.length > before) return undefined;
  const bottom = read.at(-1) as Cell[];
  checkStart(
    bottom.map(({ given }) => given),
    path,
    errors,
  );
  if (errors.length > before) return undefined;
  return { form: "wall", cells: byId([...read].reverse().flat()), ops: [] };
}

const opMessage = `"+1" to "+${maxCount}", "-1" to "-${maxCount}" or "×2" to "×12"`;

/** The operations of a machine with a letter, as patterns, for the schema. */
export const letterOpPatterns = {
  step: `^[+-]([1-9]\\d?|${maxCount})$`,
  factor: factorPattern.source.replace(/\[[^\]]*\]/, TIMES),
} as const;

function readLetterOp(value: unknown, path: string, errors: SceneError[]): LetterOp | undefined {
  const op = opOf(value);
  const step = typeof op === "number" && opPattern.test(String(value)) && Math.abs(op) <= maxCount;
  const factor = typeof op === "string" && op.startsWith(TIMES);
  if (step || factor) return op as LetterOp;
  errors.push({ path, message: opMessage });
  return undefined;
}

function readMachines(value: unknown, errors: SceneError[]): Drawn | undefined {
  const path = "/letter/machines";
  const items = array(value, path, errors, machines, machines);
  if (items === undefined) return undefined;
  const before = errors.length;
  const ops = items.map((item, m) => {
    const at = pointer(path, m);
    const list = array(item, at, errors, 1, maxMachineOps) ?? [];
    return list.map((op, i) => readLetterOp(op, pointer(at, i), errors));
  });
  if (errors.length > before) return undefined;
  const cells = ops.flatMap((list, m) =>
    Array.from({ length: list.length + 1 }, (_, i): Cell => {
      const [line, place] = [m + 1, i + 1];
      return {
        id: machineTile(line, place),
        line,
        place,
        given: i === 0 ? LETTER : null,
        told: null,
        of: i === 0 ? [] : [machineTile(line, i)],
      };
    }),
  );
  return { form: "machines", cells: byId(cells), ops: ops as LetterOp[][] };
}

function readPicture(
  value: unknown,
  errors: SceneError[],
): (Drawn & { letter: Letter }) | undefined {
  const path = "/letter";
  const members = object(value, path, errors, [], [...forms, "as"]);
  if (members === undefined) return undefined;
  const named = forms.filter((form) => members[form] !== undefined);
  const [form] = named;
  const letter = string(
    members.as ?? "x",
    `${path}/as`,
    errors,
    letters,
    `one of ${letters.join(", ")}`,
  ) as Letter | undefined;
  if (form === undefined || named.length > 1) {
    errors.push({ path, message: `one picture, ${forms.join(", ")}` });
    return undefined;
  }
  if (letter === undefined) return undefined;
  const drawn =
    form === "row"
      ? readRow(members.row, letter, errors)
      : form === "wall"
        ? readWall(members.wall, letter, errors)
        : readMachines(members.machines, errors);
  return drawn === undefined ? undefined : { ...drawn, letter };
}

/** What every box holds with the letter in its place; undefined where a box would hold too many. */
function rightOf({ cells, ops }: Drawn): ReadonlyMap<string, Expr> | undefined {
  const right = new Map<string, Expr>();
  for (const { id, line, place, given, of } of cells.values()) {
    const [a, b] = of.map((part) => right.get(part) as Expr);
    const op = ops[line - 1]?.[place - 2];
    let made: Expr | undefined = given ?? LETTER;
    if (a !== undefined && op !== undefined) made = through(op, a);
    else if (a !== undefined && b !== undefined) made = together(a, b);
    if (made === undefined) return undefined;
    right.set(id, made);
  }
  return right;
}

/**
 * The two ways one amount is said: on a row and a wall the box told and its number, of machines the
 * last tile of each.
 */
export function saidTwice({ cells, form }: Pick<LetterScene, "cells" | "form">): readonly Cell[] {
  const all = [...cells.values()];
  return form === "machines"
    ? all.filter(({ line, place }) => !all.some((c) => c.line === line && c.place === place + 1))
    : all.filter(({ told }) => told !== null);
}

/** The one number the letter stands for, by one exact division; undefined where there is none. */
function letterNumber(drawn: Drawn, right: ReadonlyMap<string, Expr>): number | undefined {
  const [one, other] = saidTwice(drawn) as [Cell, Cell | undefined];
  const a = right.get(one.id) as Expr;
  const b = other === undefined ? { ones: one.told as number, letters: 0 } : right.get(other.id);
  const count = a.letters - (b as Expr).letters;
  const value = ((b as Expr).ones - a.ones) / count;
  // Nothing shared by fewer letters is -0, which a proof's JSON would not give back.
  return count !== 0 && Number.isInteger(value) && value >= 0 && value <= maxTold
    ? Math.abs(value)
    : undefined;
}

/** A list of numbers to put in the letter's place, each once and none that makes a box too large. */
function readNumbers(
  value: unknown,
  path: string,
  right: ReadonlyMap<string, Expr>,
  errors: SceneError[],
): readonly number[] {
  if (value === undefined) return [];
  const items = array(value, path, errors, 1, maxBox) ?? [];
  const numbers: number[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const n = integer(item, at, errors, 0, maxTold);
    if (n === undefined) continue;
    if (numbers.includes(n)) errors.push({ path: at, message: "a number named once" });
    else if ([...right.values()].some((each) => worth(each, n) > maxWorth)) {
      errors.push({ path: at, message: `a number that keeps every box at most ${maxWorth}` });
    }
    numbers.push(n);
  }
  return numbers;
}

function readGoal(
  value: unknown,
  cells: Cells,
  numbers: readonly number[],
  letterValue: number,
  errors: SceneError[],
): LetterGoal | null | undefined {
  if (value === undefined) return null;
  const members = object(value, "/goal", errors, [], letterGoals);
  if (members === undefined) return undefined;
  const named = letterGoals.filter((goal) => members[goal] !== undefined);
  const [name] = named;
  if (name === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${letterGoals.join(", ")}` });
    return undefined;
  }
  const path = `/goal/${name}`;
  if (name !== "expr" && numbers.length > 0 && !numbers.includes(letterValue)) {
    errors.push({ path, message: "the letter's number among those to put in its place" });
    return undefined;
  }
  const at = members[name];
  if (name === "letter") {
    if (at === true) return { asks: name };
    errors.push({ path, message: "true" });
    return undefined;
  }
  const cell = typeof at === "string" ? cells.get(at) : undefined;
  const open = cell !== undefined && cell.given === null;
  if (open && (name === "expr" ? cell.of.length > 0 : cell.told === null)) {
    return { asks: name, at: cell.id };
  }
  const message =
    name === "expr" ? "a box made of others" : "a box whose number the scene does not tell";
  errors.push({ path, message });
  return undefined;
}

/**
 * A scene with a letter as the schema has it, or every error it names. Beyond the schema it refuses
 * two unknowns or none among the first boxes, a box of more ones or letters than the most or of less
 * than nothing, two machines that say one amount with as many letters each, a letter that stands for
 * no whole number, a number in its place that makes a box too large, and a goal of a box that is
 * given or told, or whose letter no number named is.
 */
export function readLetterScene(input: unknown): Read<LetterScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["letter"], ["box", "suppose", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const picture = readPicture(root.letter, errors);
  if (picture === undefined || !isObject(root.letter)) return { ok: false, errors };
  const path = `/letter/${picture.form}`;
  const right = rightOf(picture);
  if (right === undefined) {
    const message = `boxes of 0 to ${maxCount} ones and at most ${maxCount} letters`;
    errors.push({ path, message });
    return { ok: false, errors };
  }
  const value = letterNumber(picture, right);
  if (value === undefined) {
    const message = `one amount said two ways, for one whole letter from 0 to ${maxTold}`;
    errors.push({ path, message });
    return { ok: false, errors };
  }
  const box = readNumbers(root.box, "/box", right, errors);
  const suppose = readNumbers(root.suppose, "/suppose", right, errors);
  const numbers = [...box, ...suppose.filter((n) => !box.includes(n))];
  const goal = readGoal(root.goal, picture.cells, numbers, value, errors);
  if (errors.length > 0 || goal === undefined) return { ok: false, errors };
  const open = [...picture.cells.values()].find(
    ({ given, of }) => given === null && of.length === 0,
  );
  return {
    ok: true,
    scene: {
      mode: "letter",
      ...picture,
      name: open?.id ?? null,
      right,
      value,
      box,
      numbers,
      choices: [],
      goal,
    },
  };
}
