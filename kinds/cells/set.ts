// Which figures of a task's set fill the cells: the one that fills a hole among the tiles of a path,
// the two that cover a board. The cells to fill are those that are no hole and carry no colour —
// the tiles a statement draws are paint, the board's outside holes —, and the answer is read off
// the scene as the scene is read: the one choice of the set's figures, each laid once, no more than
// the scene lets lie, that covers them exactly. The learner lays figures, and a state meets the
// goal where the figures laid cover those cells and no other, which only that choice does.
import { object } from "../../cores/json.js";
import { idPattern } from "../line/things.js";
import type { Goal, Schema } from "./operation.js";
import { laidOf, maxSet, type PolyominoOptions, type SetFigure, type Square } from "./polyomino.js";
import { cellName, type Sheet, type State } from "./sheet.js";

/** The part of a figure of the set on the widget, which the key names. */
export const figurePart = (id: string): string => `figure-${id}`;

/**
 * The most places of the set's figures the reading tries before it refuses the scene, as the
 * search core stops a graph past the kind's limit of work: a task's set of five, one or two at a
 * time, tries each figure's forms at a cell or two, some hundreds at most, and a set of ten on an
 * open board would try millions as the scene is read, on the device too.
 */
export const fillTries = 10_000;

/** A figure of the set laid on cells, by its index in the set and the cells' indices. */
interface Placed {
  readonly member: number;
  readonly cells: readonly number[];
}

interface Fill {
  readonly polyomino?: PolyominoOptions;
  /** The cells to fill, by index. */
  readonly cells?: ReadonlySet<number>;
  /** The one choice of figures that fills them, as first found, by their first cells. */
  readonly answer?: readonly Placed[];
}

/**
 * The covers of the cells by the set's figures, each once, no more than most of them: the first
 * cover of each choice of figures, each its figures by their first cells, up to two choices, and
 * whether the search stopped past the tries. The first cell left is covered by a form of a figure
 * not laid whose own first cell lies on it, so each cover is found once.
 */
function covers(
  sheet: Sheet,
  set: readonly SetFigure[],
  cells: ReadonlySet<number>,
  most: number,
): { readonly found: readonly (readonly Placed[])[]; readonly past: boolean } {
  const found: Placed[][] = [];
  const choices: string[] = [];
  let tries = 0;
  const order = [...cells].sort((a, b) => a - b);
  const covered = new Set<number>();
  const laid: Placed[] = [];
  const place = (form: readonly Square[], at: number): number[] | undefined => {
    const [r0, c0] = form[0] as Square;
    const top = Math.floor(at / sheet.cols) - r0;
    const left = (at % sheet.cols) - c0;
    const placed: number[] = [];
    for (const [r, c] of form) {
      if (top + r >= sheet.rows || left + c < 0 || left + c >= sheet.cols) return undefined;
      const cell = (top + r) * sheet.cols + left + c;
      if (!cells.has(cell) || covered.has(cell)) return undefined;
      placed.push(cell);
    }
    return placed;
  };
  const go = (next: number): boolean => {
    while (next < order.length && covered.has(order[next] as number)) next++;
    if (next === order.length) {
      const choice = ids(set, laid).join();
      if (!choices.includes(choice)) {
        choices.push(choice);
        found.push([...laid]);
      }
      return choices.length > 1;
    }
    // The figures still to lie, the largest of those not laid, cover no more cells than they have.
    const room = set
      .filter((_, member) => laid.every((p) => p.member !== member))
      .map((figure) => (figure.forms[0] as Square[]).length)
      .sort((a, b) => b - a)
      .slice(0, most - laid.length)
      .reduce((sum, size) => sum + size, 0);
    if (cells.size - covered.size > room) return false;
    const at = order[next] as number;
    for (let member = 0; member < set.length; member++) {
      if (laid.some((p) => p.member === member)) continue;
      for (const form of (set[member] as SetFigure).forms) {
        if (++tries > fillTries) return true;
        const placed = place(form, at);
        if (placed === undefined) continue;
        for (const cell of placed) covered.add(cell);
        laid.push({ member, cells: placed });
        const done = go(next + 1);
        laid.pop();
        for (const cell of placed) covered.delete(cell);
        if (done) return true;
      }
    }
    return false;
  };
  go(0);
  return { found, past: tries > fillTries };
}

const ids = (set: readonly SetFigure[], placed: readonly Placed[]): string[] =>
  placed.map((p) => (set[p.member] as SetFigure).id).sort();

/** The form of the key of polyomino_fill: the parts of the figures that fill the cells. */
const figureKey: Schema = {
  description: 'The parts of the figures of the set that fill the cells, "figure-<id>", each once.',
  type: "array",
  items: {
    description: 'A part of a figure of the set, "figure-<id>".',
    type: "string",
    pattern: `^figure-${idPattern.source.slice(1)}`,
  },
  minItems: 1,
  maxItems: maxSet,
  uniqueItems: true,
};

export const polyominoFill: Goal<Fill> = {
  name: "polyomino_fill",
  schema: {
    description:
      "The figures laid cover the cells to fill, each that is no hole and carries no colour, and no other cell; the key is the parts of the figures, figure-<id>, read off the scene. The scene allows the operation polyomino alone, with a set, and exactly one choice of its figures, each once and no more than its pieces, covers those cells.",
    type: "object",
    unevaluatedProperties: false,
  },
  key: figureKey,
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    if (!operations.has("polyomino")) {
      errors.push({
        path,
        message: "the scene allows no operation polyomino, so no figure is laid",
      });
    }
    const others = [...operations]
      .filter(([named, options]) => named !== "polyomino" && options !== undefined)
      .map(([named]) => named);
    if (operations.get("polyomino") !== undefined && others.length > 0) {
      errors.push({
        path,
        message: `the scene allows ${others.join(", ")} beside polyomino: the cells to fill are the scene's own, which the figures alone cover`,
      });
    }
    const options = operations.get("polyomino") as PolyominoOptions | undefined;
    if (options !== undefined && options.set === undefined) {
      errors.push({
        path,
        message: "the operation polyomino gives no set, so no figure is named in the answer",
      });
    }
    if (errors.length > before) return undefined;
    // Where the figures' own parameters do not read, the scene is refused for them alone.
    if (options?.set === undefined) return {};
    const cells = new Set<number>();
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      if (!sheet.holes.has(cell) && sheet.marks.get(cell)?.color === undefined) cells.add(cell);
    }
    if (cells.size === 0) {
      errors.push({
        path,
        message: "every cell is a hole or carries a colour, so there is no cell to fill",
      });
      return undefined;
    }
    const { set } = options;
    const { found, past } = covers(sheet, set, cells, options.pieces);
    const [first] = found;
    const fault = past
      ? `the figures of the set are tried in more than ${fillTries} places, past what a scene is read in`
      : first === undefined
        ? "no choice of the set's figures, each once, covers the cells to fill, so the goal has no answer"
        : found.length > 1
          ? `two choices of the set's figures cover the cells to fill, ${found.map((cover) => ids(set, cover).join(" and ")).join(", then ")}: the answer is one choice`
          : undefined;
    if (fault !== undefined) {
      errors.push({ path, message: fault });
      return undefined;
    }
    return { polyomino: options, cells, answer: first as readonly Placed[] };
  },
  meets(sheet: Sheet, goal: Fill, state: State) {
    const laid = goal.polyomino === undefined ? undefined : laidOf(sheet, goal.polyomino, state);
    return (
      laid !== undefined &&
      goal.cells !== undefined &&
      laid.covered.size === goal.cells.size &&
      [...goal.cells].every((cell) => laid.covered.has(cell))
    );
  },
  // A scene whose answer is not read is refused, so the core never asks it without one.
  asks(sheet: Sheet, goal: Fill) {
    const set = goal.polyomino?.set ?? [];
    const answer = goal.answer ?? [];
    return {
      key: "parts",
      parts: ids(set, answer).map(figurePart),
      witness: {
        laid: answer.map((p) => ({
          figure: (set[p.member] as SetFigure).id,
          cells: [...p.cells].sort((a, b) => a - b).map((cell) => cellName(sheet, cell)),
        })),
      },
    };
  },
};
