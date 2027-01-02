// A scene of the kind sums, the number figure: a figure of places that hold a number, nothing or
// the "?" — a wall of number bricks, every brick above the bottom row the sum of the two under it,
// a magic triangle, cross or star of circles or a grid of boxes, each line's numbers adding up to its
// sum, or all to one that nobody tells, a sum, a difference or a product by one digit in
// columns, its digits hidden, a star or a letter among them, and a carry place over
// each column but the ones, or two factors and their product in one line, digits of both hidden —; the row of options of number cards, which a tap puts into a place or chooses, perhaps a pool of cards each to use once;
// a number laid from a pool of digit cards, the largest or the smallest of them, or one with some
// digits given, perhaps held to tests of what it can be shared by;
// or a target of darts on one to four boards, with the options a task offers; or a picture of its
// own, digits by their weights, a frame along a row or a tally of sums; and at most one goal,
// answered on the core of constraints, or read off the boards or the picture, as the scene is read.
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Column, readColumn } from "./column.js";
import { type ColumnGoal, readColumnGoal } from "./columnGoals.js";
import type { Rule, Spot } from "./figure.js";
import { type Figure, type Form, type Goal, readGoal } from "./goals.js";
import { type LineSumGoal, readEqualGoal } from "./lineSum.js";
import {
  arms,
  cross,
  equalRules,
  grid,
  gridSides,
  type Line,
  linePart,
  type Outline,
  points,
  type Shape,
  shapeNames,
  sides,
  slotPart,
  star,
  tagPart,
  triangle,
} from "./magic.js";
import { type DigitNumber, type NumberGoal, readNumber, readNumberGoal } from "./number.js";
import { type Alone, pictureNames, readAlone } from "./pictures.js";
import { type ApartGoal, type Product, readProduct, readProductGoal } from "./product.js";
import {
  type Board,
  readOptions,
  readTargetGoal,
  readTargets,
  type TargetGoal,
} from "./targets.js";
import {
  type Brick,
  bricksOf,
  maxNumber,
  maxRows,
  minRows,
  type Place,
  stacks,
  wallRules,
} from "./wall.js";

/** The most cards of the row of options: two lines of five on a phone. */
export const maxBox = 10;

/** The largest sum of a line: the largest number, as every number of a figure. */
export const maxSum = maxNumber;

/** A magic figure: its shape, its size and its lines, in the shape's order. */
export interface Magic {
  readonly shape: Shape;
  /** The circles on a triangle's side, on a cross's arm, a star's points, or a grid's rows. */
  readonly size: number;
  /** A grid's columns; 0 on another shape. */
  readonly columns: number;
  /** Whether every line makes one sum that the scene does not tell. */
  readonly equal: boolean;
  readonly lines: readonly Line[];
}

/** The members a magic figure may give beside its shape and its circles. */
const magicMembers = ["sum", "sums", "equal", "side", "arm", "points", "diagonals"];

export interface Scene {
  /**
   * The figure's places in the order of their parts: a wall's bricks from the bottom row up, each
   * row from the left, each a Place with its row and place; or a magic figure's circles.
   */
  readonly places: readonly Spot[];
  /** The figure's rules: each brick above the bottom row, or each line. */
  readonly rules: readonly Rule[];
  /** The magic figure, or null where the figure is another. */
  readonly magic: Magic | null;
  /** The column, or null where the figure is another. */
  readonly column: Column | null;
  /** The product in one line, or null where the figure is another. */
  readonly product: Product | null;
  /** The number laid of digits, or null where the figure is another. */
  readonly number: DigitNumber | null;
  /** Places whose numbers differ, a column's letters' first cells, and its clue; null where none. */
  readonly distinct: Figure["distinct"];
  /** The target's boards, or null where the figure is a wall or a magic figure. */
  readonly targets: readonly Board[] | null;
  /**
   * The picture that takes the panel in place of a figure, its tray of cards and its goal its own;
   * null where the scene gives a figure. Beside it no place, rule, box, option or goal stands here.
   */
  readonly alone: Alone | null;
  /** The options a task offers beside a target, in the order it shows them; null where none. */
  readonly options: readonly number[] | null;
  /**
   * The darts thrown at the target's one board, the number the goal impossible names; 0 where the
   * scene throws none.
   */
  readonly throws: number;
  /** The "?", by its index among the places, or null where the figure asks none. */
  readonly asked: number | null;
  /** The row of options, its numbers in the order it shows them, a number perhaps twice; null where none. */
  readonly box: readonly number[] | null;
  /** Whether the box is a pool of cards, each to go into one place. */
  readonly once: boolean;
  /**
   * Whether a tap on a card with no place chosen chooses it: false where the scene says
   * `"choose": false`, so that a state holds no card chosen, only fills.
   */
  readonly chooses: boolean;
  readonly goal: Goal | ColumnGoal | LineSumGoal | NumberGoal | ApartGoal | TargetGoal | null;
}

const brickMessage = `a whole number from 0 to ${maxNumber}, null or "?"`;

/** A brick or a circle as the scene gives it, or undefined with its error added. */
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

/** A second "?" and those after it refused, each at its path. */
function oneAsked(places: readonly Spot[], path: (index: number) => string, errors: SceneError[]) {
  const asked = places.flatMap((spot, index) => (spot.holds === "?" ? [index] : []));
  for (const index of asked.slice(1))
    errors.push({ path: path(index), message: 'one "?" at most' });
}

/**
 * The wall: 2 to 4 rows from the top, the top one brick, each row one longer than the one above; at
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
  oneAsked(bricks, (index) => brickPath(rows.length, bricks[index] as Place), errors);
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

/** Each line's sum by its name, none where the scene only has them equal; whether each has a tag. */
interface Sums {
  readonly tagged: boolean;
  readonly of: ReadonlyMap<string, number>;
}

/**
 * The sum of every line, or each line's own, by its name, or none told where the lines are equal,
 * of a grid only one of three by three; or undefined with its errors added.
 */
function readSums(
  magic: Record<string, unknown>,
  { outline, size, columns }: Pick<Sized, "outline" | "size" | "columns">,
  shape: Shape,
  errors: SceneError[],
): Sums | undefined {
  const names = outline.lines.map(([name]) => name);
  const named = ["sum", "sums", "equal"].filter((name) => Object.hasOwn(magic, name));
  if (named.length !== 1) {
    errors.push({
      path: "/magic",
      message: 'one of "sum", every line\'s, "sums", each line\'s, and "equal", one nobody tells',
    });
    return undefined;
  }
  if (named[0] === "equal") {
    const takes = shape !== "grid" || (size === gridSides.most && columns === gridSides.most);
    if (magic.equal === true && takes) return { tagged: false, of: new Map() };
    const message = takes ? "true, its one value" : "equal lines of a grid only of three by three";
    errors.push({ path: "/magic/equal", message });
    return undefined;
  }
  if (named[0] === "sum") {
    const sum = integer(magic.sum, "/magic/sum", errors, 0, maxSum);
    return sum === undefined
      ? undefined
      : { tagged: false, of: new Map(names.map((n) => [n, sum])) };
  }
  const sums = object(magic.sums, "/magic/sums", errors, names);
  if (sums === undefined) return undefined;
  const before = errors.length;
  const of = new Map(
    names.map((name) => [
      name,
      integer(sums[name], pointer("/magic/sums", name), errors, 0, maxSum) as number,
    ]),
  );
  return errors.length > before ? undefined : { tagged: true, of };
}

/** The member of a magic figure that only one shape takes, by its name, and that shape. */
const ownMembers = [
  ["side", "triangle"],
  ["arm", "cross"],
  ["points", "star"],
  ["diagonals", "grid"],
] as const satisfies readonly (readonly [string, Shape])[];

/** A figure's shape at its size, its circles as the scene gives them and each one's path. */
interface Sized {
  readonly outline: Outline;
  readonly size: number;
  readonly columns: number;
  /** Its circles as the scene gives them, or undefined where they are not as many as it has. */
  readonly holds: readonly unknown[] | undefined;
  readonly path: (index: number) => string;
}

/**
 * A grid's boxes, 2 or 3 rows of 2 or 3, each row as long as the first, and whether it asks its
 * diagonals, only where it is square; or undefined with its errors added.
 */
function readGrid(members: Record<string, unknown>, errors: SceneError[]): Sized | undefined {
  const { least, most } = gridSides;
  const rows = array(members.slots, "/magic/slots", errors, least, most);
  if (rows === undefined) return undefined;
  const first = array(rows[0], pointer("/magic/slots", 0), errors, least, most);
  if (first === undefined) return undefined;
  const columns = first.length;
  const before = errors.length;
  const holds = rows.flatMap(
    (row, r) => array(row, pointer("/magic/slots", r), errors, columns, columns) ?? [],
  );
  let diagonals = false;
  if (members.diagonals !== undefined) {
    if (typeof members.diagonals !== "boolean") {
      errors.push({ path: "/magic/diagonals", message: "true or false" });
    } else if (members.diagonals && rows.length !== columns) {
      errors.push({ path: "/magic/diagonals", message: "diagonals only of a square grid" });
    } else diagonals = members.diagonals;
  }
  if (errors.length > before) return undefined;
  const path = (index: number) =>
    pointer(pointer("/magic/slots", Math.floor(index / columns)), index % columns);
  const outline = grid(rows.length, columns, diagonals);
  return { outline, size: rows.length, columns, holds, path };
}

/** The member that sizes a shape of circles, its least and most, and the shape at a size. */
const sizes = {
  triangle: { member: "side", ...sides, outline: triangle },
  cross: { member: "arm", ...arms, outline: cross },
  star: { member: "points", ...points, outline: star },
} as const;

/**
 * The shape at its size — a triangle's side, 3 or 4 circles, a cross's arm, 1 or 2, a star's points,
 * 5 or 6, or a grid's rows and columns — with its circles, as many as it has; a member of another shape refused; or
 * undefined with its errors added.
 */
function readSized(
  members: Record<string, unknown>,
  shape: Shape,
  errors: SceneError[],
): Sized | undefined {
  const before = errors.length;
  for (const [name, of] of ownMembers) {
    if (of !== shape && members[name] !== undefined) {
      errors.push({ path: pointer("/magic", name), message: `a member of a ${of} alone` });
    }
  }
  if (errors.length > before) return undefined;
  if (shape === "grid") return readGrid(members, errors);
  const { member, least, most, outline: of } = sizes[shape];
  const size =
    members[member] === undefined
      ? least
      : integer(members[member], pointer("/magic", member), errors, least, most);
  if (size === undefined) return undefined;
  const outline = of(size);
  const holds = array(members.slots, "/magic/slots", errors, outline.slots, outline.slots);
  return { outline, size, columns: 0, holds, path: (index) => pointer("/magic/slots", index) };
}

/**
 * The first two lines that are to be equal and are not, by what the scene gives of them past the
 * places they share, refused.
 */
function unequal(slots: readonly Spot[], lines: readonly Line[], errors: SceneError[]): void {
  const left = (terms: Rule["terms"], factor: number): number =>
    terms
      .filter((term) => term.factor === factor)
      .reduce((sum, { at }) => sum + ((slots[at] as Spot).holds as number), 0);
  const broken = equalRules(lines).find(
    ({ terms }) =>
      terms.every(({ at }) => typeof (slots[at] as Spot).holds === "number") &&
      left(terms, 1) !== left(terms, -1),
  );
  if (broken === undefined) return;
  const { clue, against, terms } = broken;
  errors.push({
    path: "/magic/equal",
    message: `equal lines: past what they share, ${clue} makes ${left(terms, 1)} and ${against} ${left(terms, -1)}`,
  });
}

/**
 * The magic figure: its shape, triangle, cross, star or grid, at its size; its circles, as many as the
 * shape has, at most one the "?"; and one sum for every line, each line's own, or none told, every
 * line making the same; a line all given adding up to its sum.
 */
function readMagic(
  value: unknown,
  errors: SceneError[],
): { magic: Magic; slots: Spot[] } | undefined {
  const before = errors.length;
  const members = object(value, "/magic", errors, ["shape", "slots"], magicMembers);
  if (members === undefined || errors.length > before) return undefined;
  const shape = members.shape as Shape;
  if (typeof members.shape !== "string" || !shapeNames.includes(shape)) {
    errors.push({ path: "/magic/shape", message: `one of ${shapeNames.join(", ")}` });
    return undefined;
  }
  const sized = readSized(members, shape, errors);
  const sums = sized === undefined ? undefined : readSums(members, sized, shape, errors);
  if (sized?.holds === undefined || sums === undefined) return undefined;
  const holds = sized.holds.map((item, i) => readBrick(item, sized.path(i), errors));
  if (errors.length > before) return undefined;
  const slots = holds.map((brick, i): Spot => ({ id: slotPart(i + 1), holds: brick as Brick }));
  oneAsked(slots, sized.path, errors);
  const lines = sized.outline.lines.map(
    ([name, circles]): Line => ({
      name,
      id: linePart(name),
      slots: circles.map((circle) => circle - 1),
      sum: sums.of.get(name) ?? null,
      tag: sums.tagged ? tagPart(name) : null,
    }),
  );
  const equal = members.equal === true;
  if (equal) unequal(slots, lines, errors);
  for (const line of equal ? [] : lines) {
    const numbers = line.slots.map((slot) => (slots[slot] as Spot).holds);
    if (numbers.every((n) => typeof n === "number")) {
      const made = (numbers as number[]).reduce((sum, n) => sum + n, 0);
      if (made !== line.sum) {
        errors.push({
          path: sums.tagged ? pointer("/magic/sums", line.name) : "/magic/sum",
          message: `the sum of the numbers of ${line.id}, ${made}`,
        });
      }
    }
  }
  if (errors.length > before) return undefined;
  const magic = { shape, size: sized.size, columns: sized.columns, equal, lines };
  return { magic, slots };
}

/** The row of options: 1 to maxBox numbers from 0 to maxNumber. */
function readBox(value: unknown, errors: SceneError[]): number[] | undefined {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return undefined;
  const before = errors.length;
  const box = items.flatMap(
    (item, i) => integer(item, pointer("/box", i), errors, 0, maxNumber) ?? [],
  );
  return errors.length > before ? undefined : box;
}

/** Whether the box is a pool, a boolean only beside it; or undefined with its error added. */
function readOnce(input: Record<string, unknown>, errors: SceneError[]): boolean | undefined {
  if (input.once === undefined) return false;
  if (typeof input.once !== "boolean") {
    errors.push({ path: "/once", message: "true or false" });
    return undefined;
  }
  if (input.box === undefined) {
    errors.push({ path: "/once", message: "a pool only beside the row of options" });
    return undefined;
  }
  return input.once;
}

/**
 * Whether a card may be chosen: `false`, its one value, only beside the box; or undefined with its
 * error added.
 */
function readChoose(input: Record<string, unknown>, errors: SceneError[]): boolean | undefined {
  if (input.choose === undefined) return true;
  if (input.choose !== false) {
    errors.push({ path: "/choose", message: "false, its one value: a card takes no choice" });
    return undefined;
  }
  if (input.box === undefined) {
    errors.push({ path: "/choose", message: "false only beside the row of options" });
    return undefined;
  }
  return false;
}

/** What a figure gives a scene. */
type FigureRead = Pick<
  Scene,
  "places" | "rules" | "magic" | "column" | "product" | "number" | "distinct" | "targets"
>;

const nothing = {
  magic: null,
  column: null,
  product: null,
  number: null,
  distinct: null,
  targets: null,
} as const;

/** What a picture of its own leaves of a figure. */
const noFigure = {
  ...nothing,
  places: [],
  rules: [],
  options: null,
  throws: 0,
  asked: null,
  box: null,
  once: false,
  chooses: false,
  goal: null,
} as const;

/** A scene of a picture of its own, which takes its goal and no member else; or its errors. */
function readPicture(input: Record<string, unknown>): Read<Scene> | undefined {
  const name = pictureNames.find((one) => Object.hasOwn(input, one));
  if (name === undefined) return undefined;
  const errors: SceneError[] = [];
  object(input, "", errors, [name], ["goal"]);
  const alone = readAlone(name, input[name], input.goal, errors);
  return alone === undefined || errors.length > 0
    ? { ok: false, errors }
    : { ok: true, scene: { ...noFigure, alone } };
}

/** The figures a scene gives one of, by their members. */
const figureNames = ["wall", "magic", "column", "product", "number", "targets"] as const;

/** The figure the scene gives, its places and rules, or undefined with its errors added. */
function readFigure(input: Record<string, unknown>, errors: SceneError[]): FigureRead | undefined {
  const named = figureNames.filter((name) => Object.hasOwn(input, name));
  if (named.length !== 1) {
    errors.push({
      path: "",
      message:
        'one figure, "wall", "magic", "column", "product", "number", "targets", "weights", "window" or "tally"',
    });
    return undefined;
  }
  if (named[0] === "wall") {
    const bricks = readWall(input.wall, errors);
    return bricks === undefined
      ? undefined
      : { ...nothing, places: bricks, rules: wallRules(bricks) };
  }
  if (named[0] === "targets") {
    const boards = readTargets(input.targets, errors);
    return boards === undefined
      ? undefined
      : { ...nothing, places: [], rules: [], targets: boards };
  }
  if (named[0] === "column") {
    const read = readColumn(input.column, errors);
    return read === undefined
      ? undefined
      : {
          ...nothing,
          places: read.places,
          rules: read.rules,
          column: read.column,
          distinct: read.distinct,
        };
  }
  if (named[0] === "product") {
    const read = readProduct(input.product, errors);
    return read === undefined ? undefined : { ...nothing, ...read };
  }
  if (named[0] === "number") {
    const read = readNumber(input.number, errors);
    return read === undefined ? undefined : { ...nothing, ...read, rules: [] };
  }
  const read = readMagic(input.magic, errors);
  if (read === undefined) return undefined;
  const { equal, lines } = read.magic;
  const rules = equal
    ? equalRules(lines)
    : lines.map(
        (line): Rule => ({
          clue: line.id,
          terms: line.slots.map((at) => ({ at, factor: 1 })),
          total: line.sum as number,
          head: null,
        }),
      );
  return { ...nothing, places: read.slots, rules, magic: read.magic };
}

/**
 * The row of options beside a wall or a magic figure, the options beside a target: each the other figure
 * refuses: whether the member stands beside the other, with its error added.
 */
function astray(name: "box" | "options", targets: boolean, errors: SceneError[]): boolean {
  if ((name === "options") === targets) return false;
  errors.push({
    path: `/${name}`,
    message:
      name === "box"
        ? "the row of options only beside a wall, a magic figure, a column, a product or a number"
        : "options only beside a target",
  });
  return true;
}

/** The form of a figure, as its errors name it. */
function formOf({ magic, column, product }: Pick<Scene, "magic" | "column" | "product">): Form {
  if (magic !== null) return magic.shape === "grid" ? "grid" : "magic";
  if (product !== null) return "product";
  return column !== null ? "column" : "wall";
}

/** What the goals and a supposition read of a scene. */
export const figureOf = (
  scene: Pick<
    Scene,
    "places" | "rules" | "box" | "once" | "magic" | "column" | "product" | "distinct"
  >,
): Figure => ({
  places: scene.places,
  rules: scene.rules,
  box: scene.box,
  once: scene.once,
  form: formOf(scene),
  distinct: scene.distinct,
  equal: scene.magic?.equal === true ? scene.magic.lines : null,
});

/** The figure whose box is the digits from 0 to 9, in the words of an error; null where none is. */
function digitsBeside(figure: FigureRead | undefined): string | null {
  if (figure?.column != null) return "a column";
  if (figure?.product != null) return "a product";
  return figure?.number != null ? "a number" : null;
}

/** The goal of a scene, by its figure; or undefined with its errors added. */
function readSceneGoal(
  value: unknown,
  scene: FigureRead & Pick<Scene, "box" | "once" | "options">,
  errors: SceneError[],
): Scene["goal"] | undefined {
  const { targets, options, column, product, number, places, box, magic } = scene;
  if (targets !== null) return readTargetGoal(value, { boards: targets, options }, errors);
  const figure = figureOf(scene);
  if (column !== null) return readColumnGoal(value, figure, errors);
  if (product !== null) return readProductGoal(value, figure, product, errors);
  if (number !== null) return readNumberGoal(value, places, number, box, errors);
  return magic?.equal === true
    ? readEqualGoal(value, figure, errors)
    : readGoal(value, figure, errors);
}

/**
 * A scene of sums as its schema has it, or every error it names. Beyond the schema it refuses a
 * second "?", a given brick that is not the sum of the two given under it, a line all given that
 * does not add up to its sum, a goal that asks a place other than the "?", a figure that tells the
 * "?" no number or two, or that has no filling or two where the goal fills it, a try the rule
 * cannot fill the wall from, and a box that lacks a number a goal's state needs; on a target, two
 * boards of one ID, a score of a board with no darts, darts thrown beside more than one board or
 * with no options, options that leave the darts not exactly one total they cannot make or that
 * lack the answer, and a tie for the most or the fewest; on a column, a second "?", more than six
 * cells hidden and letters together, a column all given that does not hold, and a goal of its own
 * that the column does not tell; a product all given that does not hold or that is told apart where
 * its three digits are not one; lines to be equal that are not, or of a smaller grid than three by
 * three; as the schema does, a goal, a pool or no choice of a card with no
 * box beside a figure, a box beside a target, options beside a figure, and a pool or a number past
 * 9 beside a column or a product; on a number, fewer cards than places, a goal whose number they do not make, and
 * a "?" that two digits or none may fill; and, beside a picture of its own, any member but its goal,
 * and what the picture's module refuses.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  const picture = readPicture(input);
  if (picture !== undefined) return picture;
  object(input, "", errors, [], [...figureNames, "box", "once", "choose", "options", "goal"]);
  const figure = readFigure(input, errors);
  // Beside no one figure, the box and the options are read as they stand, with no figure to refuse.
  const targets = figure === undefined ? null : figure.targets !== null;
  const box =
    input.box === undefined || (targets !== null && astray("box", targets, errors))
      ? null
      : readBox(input.box, errors);
  const options =
    input.options === undefined || (targets !== null && astray("options", targets, errors))
      ? null
      : readOptions(input.options, errors);
  const once = readOnce(input, errors);
  const digits = digitsBeside(figure);
  if (digits !== null && box != null) {
    for (const [i, number] of box.entries()) {
      if (number > 9)
        errors.push({ path: pointer("/box", i), message: `a digit from 0 to 9 beside ${digits}` });
    }
  }
  if (figure?.product?.apart === true && box === null) {
    errors.push({ path: "/product/apart", message: "only beside the box of digits" });
  }
  // The schema refuses the member, false too, beside a column, a product and a number.
  if (digits !== null && input.once !== undefined && once !== undefined) {
    const message =
      figure?.number == null
        ? `no pool beside ${digits}, whose box is its digits`
        : figure.number.given
          ? "no pool beside a number with digits given, whose box is its digits"
          : "not beside a number, whose cards are always each to use once";
    errors.push({ path: "/once", message });
  }
  if (figure?.number != null && !figure.number.given && box !== undefined) {
    const { places } = figure.number;
    if (box === null || box.length < places) {
      errors.push({
        path: box === null ? "" : "/box",
        message: `${box === null ? 'a "box" of' : "more"} digit cards, one for each of the ${places} places`,
      });
    }
  }
  const chooses = readChoose(input, errors);
  if (
    figure === undefined ||
    box === undefined ||
    options === undefined ||
    once === undefined ||
    chooses === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  const cards = figure.number !== null && !figure.number.given;
  const read = { ...figure, alone: null, box, once: once || cards, chooses, options };
  const goal = input.goal === undefined ? null : readSceneGoal(input.goal, read, errors);
  if (goal === undefined) return { ok: false, errors };
  const asked = figure.places.findIndex((spot) => spot.holds === "?");
  const throws = goal?.asks === "impossible" ? (goal.witness.darts as number) : 0;
  return { ok: true, scene: { ...read, asked: asked < 0 ? null : asked, goal, throws } };
}
