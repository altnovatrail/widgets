// The mode of a table of equal cases: two throws, the first down the table and the second across, a
// cell for each pair of faces; or two things drawn at once, where no thing goes with itself and no
// pair stands twice, so that the slanting line and the half over it are left out. Every cell comes
// as often as any other, and a chance is the lucky cells of all. A tap marks a cell, lucky, or takes
// its mark away; a lesson's view marks every cell of one sum at once, sum. What is lucky the scene
// says by a rule, of the sum or the product of two numbers, of two alike or not, or of both one thing.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import {
  type CasesClaim,
  type CasesCommon,
  type CasesRules,
  listed,
  maxLetters,
  readCasesGoal,
  readFlag,
  readInitials,
  readThing,
  readUsed,
  rightOf,
  toggled,
} from "./casesForms.js";
import type { Thing } from "./scene.js";

/** The faces or things each way, as a phone's panel holds them a finger wide. */
export const minSides = 2;
export const maxSides = 7;
/** The throws played that the table shows, and the most of them in one cell. */
export const maxPlayed = 12;
export const maxInCell = 3;

export const writeNames = ["sum", "product"] as const;
export type Writes = (typeof writeNames)[number];
export const parities = ["odd", "even"] as const;

/** What is lucky: a sum or a product within bounds or of a parity, two alike or not, both one thing. */
export type Event =
  | {
      readonly of: Writes;
      readonly from: number;
      readonly to: number;
      readonly parity: (typeof parities)[number] | null;
    }
  | { readonly of: "alike"; readonly alike: boolean }
  | { readonly of: "both"; readonly both: string };

/** A cell: its row and its column from 1, and what each of the two is. */
export interface Cell {
  readonly id: string;
  readonly row: number;
  readonly column: number;
  readonly two: readonly [string, string];
}

export interface ThrowsScene extends CasesCommon {
  readonly mode: "throws";
  /** The faces by their numbers, or by their things' IDs, where a thing may stand more than once. */
  readonly sides: readonly string[];
  readonly numbers: boolean;
  readonly drawn: boolean;
  readonly cells: readonly Cell[];
  readonly event: Event | null;
  /** The cells the rule makes lucky, by their IDs, in the table's order. */
  readonly right: readonly string[];
  /** What a cell writes of its two numbers; null for nothing. */
  readonly writes: Writes | null;
  /** Whether the line under the table gives the marked cells' share in lowest terms. */
  readonly fraction: boolean;
  /** How often each cell came in the throws the table shows. */
  readonly played: ReadonlyMap<string, number>;
}

export const cellId = (row: number, column: number): string => `cell-${row}-${column}`;

/** The sum or the product of a cell of numbers. */
export const numberIn = ({ row, column }: Pick<Cell, "row" | "column">, of: Writes): number =>
  of === "sum" ? row + column : row * column;

/** Whether a cell is lucky by a rule. */
function isLucky(cell: Cell, event: Event): boolean {
  const [a, b] = cell.two;
  if (event.of === "alike") return (a === b) === event.alike;
  if (event.of === "both") return a === event.both && b === event.both;
  const n = numberIn(cell, event.of);
  const fits = event.parity === null || (n % 2 === 0) === (event.parity === "even");
  return n >= event.from && n <= event.to && fits;
}

/** What one who counts kinds, not cells, tells apart: each sum or product, or each two in any order. */
function kindOf(cell: Cell, event: Event): string {
  return event.of === "sum" || event.of === "product"
    ? String(numberIn(cell, event.of))
    : [...cell.two].sort().join(" ");
}

/** What a claim takes for a part of a whole: the cells it counts lucky, and the whole. */
export function throwsClaimed(scene: ThrowsScene, claim: CasesClaim): readonly [number, number] {
  const { cells, right, event } = scene;
  const others = cells.length - right.length;
  if (claim === "others") return [others, cells.length];
  if (claim === "rest") return [right.length, others];
  if (claim === "either") return [1, 2];
  if (claim === "kinds" && event !== null) {
    const kinds = (list: readonly Cell[]) => new Set(list.map((c) => kindOf(c, event))).size;
    return [kinds(cells.filter(({ id }) => right.includes(id))), kinds(cells)];
  }
  return [right.length, cells.length];
}

/** A part of a whole in lowest terms. */
export function lowest([part, whole]: readonly [number, number]): readonly [number, number] {
  const common = (a: number, b: number): number => (b === 0 ? a : common(b, a % b));
  const by = common(whole, part);
  return [part / by, whole / by];
}

const idsOf = ({ cells }: ThrowsScene): readonly string[] => cells.map(({ id }) => id);

export const throwsRules: CasesRules<ThrowsScene> = {
  held: (scene, state) =>
    scene.plays.has("lucky") || scene.plays.has("sum")
      ? { lucky: listed(idsOf(scene), state, "lucky") }
      : {},
  play(scene, { lucky = [] }, name, value) {
    const all = idsOf(scene);
    if (name === "lucky") {
      if (typeof value !== "string") return "not-a-move";
      return all.includes(value) ? { lucky: toggled(all, lucky, value) } : "no-cell";
    }
    if (typeof value !== "number") return "not-a-move";
    const own = scene.cells.filter((cell) => numberIn(cell, "sum") === value).map(({ id }) => id);
    if (own.length === 0) return "no-sum";
    const marked = own.every((id) => lucky.includes(id));
    return { lucky: all.filter((id) => (own.includes(id) ? !marked : lucky.includes(id))) };
  },
  claims: () => true,
  toward(scene, { lucky = [] }) {
    if (scene.goal?.cases !== "mark") return [];
    const { right } = scene;
    const next = lucky.find((id) => !right.includes(id)) ?? right.find((id) => !lucky.includes(id));
    return next === undefined ? [] : [{ lucky: next }];
  },
  meets: (scene, { lucky = [] }) =>
    scene.goal?.cases === "mark" &&
    lucky.length === scene.right.length &&
    scene.right.every((id) => lucky.includes(id)),
  asks(scene): Ask<Json> {
    const { right, cells } = scene;
    const counted = { cases: cells.length, lucky: right };
    const ask = scene.goal?.cases;
    if (ask === "chance") {
      return { key: "values", values: lowest([right.length, cells.length]), witness: counted };
    }
    if (ask === "cases") {
      return { key: "value", value: cells.length, witness: { cases: cells.length } };
    }
    const states = ask === "mark" ? rightOf([{ lucky: right }]) : {};
    return { key: "value", value: right.length, witness: { ...counted, ...states } };
  },
};

const at = "/throws";

/** The bounds of a sum or a product, and its parity. */
function readNumber(value: unknown, of: Writes, path: string, errors: SceneError[]): Event | null {
  const members = object(value, path, errors, [], ["from", "to", "parity"]);
  if (members === undefined) return null;
  const most = maxSides * maxSides;
  const bound = (name: "from" | "to", otherwise: number) =>
    members[name] === undefined
      ? otherwise
      : (integer(members[name], pointer(path, name), errors, 1, most) ?? otherwise);
  const parity = parities.find((one) => one === members.parity) ?? null;
  if (members.parity !== undefined && parity === null) {
    errors.push({ path: pointer(path, "parity"), message: `one of ${parities.join(", ")}` });
  }
  if (Object.keys(members).length === 0) {
    errors.push({ path, message: "a bound or a parity at least" });
  }
  return { of, from: bound("from", 1), to: bound("to", most), parity };
}

/** What is lucky, by one rule. */
function readEvent(
  value: unknown,
  numbers: boolean,
  sides: readonly string[],
  errors: SceneError[],
): Event | null {
  if (value === undefined) return null;
  const path = pointer(at, "lucky");
  const members = object(value, path, errors, [], ["sum", "product", "alike", "both"]);
  if (members === undefined) return null;
  const [name, ...more] = Object.keys(members);
  if (name === undefined || more.length > 0) {
    errors.push({ path, message: "one rule" });
    return null;
  }
  const own = pointer(path, name);
  if (name === "alike") {
    return { of: "alike", alike: readFlag(members.alike, own, errors, true) };
  }
  if (numbers === (name === "both")) {
    errors.push({ path: own, message: numbers ? "only of things" : "only of numbers" });
    return null;
  }
  if (name !== "both") return readNumber(members[name], name as Writes, own, errors);
  const both = members.both;
  if (typeof both === "string" && sides.includes(both)) return { of: "both", both };
  errors.push({ path: own, message: "a thing of the sides" });
  return null;
}

/** Whether a thing is a name alone, with no picture. */
const isTag = (thing: Thing | undefined): boolean =>
  thing !== undefined && "name" in thing && !("picture" in thing);

/** The faces by their count, or the things each way. */
function readSides(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
): Pick<ThrowsScene, "sides" | "numbers"> | null {
  const path = pointer(at, "sides");
  if (!Array.isArray(value)) {
    const n = integer(value, path, errors, minSides, maxSides);
    if (n === undefined) return null;
    readUsed(things, [], errors);
    return { sides: Array.from({ length: n }, (_, i) => String(i + 1)), numbers: true };
  }
  const items = array(value, path, errors, minSides, maxSides) ?? [];
  const sides = items.flatMap((side, i) => readThing(side, pointer(path, i), errors, things) ?? []);
  for (const [i, side] of sides.entries()) {
    const thing = things.get(side);
    if (thing !== undefined && "name" in thing && [...(thing.name ?? "")].length > maxLetters) {
      const message = `a name of at most ${maxLetters} letters`;
      errors.push({ path: pointer(path, i), message });
    }
  }
  const each = [...new Set(sides)];
  const tags = each.filter((side) => isTag(things.get(side)));
  // A cell writes the two first letters, or shows the two things: one or the other, the table over.
  if (tags.length > 0 && tags.length < each.length) {
    errors.push({ path, message: "names alone, or things shown" });
  } else if (tags.length > 0) readInitials(tags, path, errors, things);
  readUsed(things, sides, errors);
  return { sides, numbers: false };
}

/** The throws the table shows, by their rows and columns. */
function readPlayed(
  value: unknown,
  cells: readonly Cell[],
  errors: SceneError[],
): ReadonlyMap<string, number> {
  const played = new Map<string, number>();
  if (value === undefined) return played;
  const path = pointer(at, "played");
  for (const [i, item] of (array(value, path, errors, 1, maxPlayed) ?? []).entries()) {
    const own = pointer(path, i);
    const [row, column] = array(item, own, errors, 2, 2) ?? [];
    const cell = cells.find((c) => c.row === row && c.column === column);
    const before = cell === undefined ? 0 : (played.get(cell.id) ?? 0);
    if (cell === undefined || before === maxInCell) {
      errors.push({ path: own, message: `a cell of the table, ${maxInCell} times at most` });
    } else played.set(cell.id, before + 1);
  }
  return played;
}

/** What the scene plays or asks that needs a rule of what is lucky, or a move. */
function lacking(
  plays: ThrowsScene["plays"],
  ask: string | undefined,
  event: Event | null,
  numbers: boolean,
): SceneError[] {
  const errors: SceneError[] = [];
  if (event === null && ((ask !== undefined && ask !== "cases") || plays.has("suppose"))) {
    errors.push({ path: at, message: "the member lucky, which a goal or a fork's option counts" });
  }
  if (ask === "mark" && !plays.has("lucky")) {
    errors.push({ path: "/goal/throws/ask", message: "mark only where the scene plays lucky" });
  }
  if (plays.has("sum") && !numbers) {
    errors.push({ path: "/moves", message: "sum only of numbers" });
  }
  return errors;
}

/** A scene of throws read: its own member and its goal, or null with the errors. */
export function readThrows(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing>,
  plays: ThrowsScene["plays"],
): ThrowsScene | null {
  const before = errors.length;
  const optional = ["drawn", "lucky", "writes", "fraction", "played"];
  const members = object(root.throws, at, errors, ["sides"], optional);
  const own = members === undefined ? null : readSides(members.sides, errors, things);
  if (members === undefined || own === null) return null;
  const { sides, numbers } = own;
  const drawn = readFlag(members.drawn, pointer(at, "drawn"), errors, false);
  const cells = sides.flatMap((a, i) =>
    sides
      .map((b, k): Cell => ({ id: cellId(i + 1, k + 1), row: i + 1, column: k + 1, two: [a, b] }))
      .filter(({ row, column }) => !drawn || row > column),
  );
  const event = readEvent(members.lucky, numbers, sides, errors);
  const right = event === null ? [] : cells.filter((c) => isLucky(c, event)).map(({ id }) => id);
  const writes = writeNames.find((name) => name === members.writes) ?? null;
  if (members.writes !== undefined && (writes === null || !numbers)) {
    const message = `one of ${writeNames.join(", ")}, of numbers alone`;
    errors.push({ path: pointer(at, "writes"), message });
  }
  const fraction = readFlag(members.fraction, pointer(at, "fraction"), errors, false);
  const played = readPlayed(members.played, cells, errors);
  const goal = readCasesGoal(root.goal, "throws", errors);
  errors.push(...lacking(plays, goal?.cases, event, numbers));
  if (event !== null && (right.length === 0 || right.length === cells.length)) {
    errors.push({
      path: pointer(at, "lucky"),
      message: "a cell that is lucky and one that is not",
    });
  }
  if (errors.length > before) return null;
  return {
    ...{ mode: "throws", plays, goal, sides, numbers, drawn, cells, event, right },
    ...{ writes, fraction, played },
  };
}
