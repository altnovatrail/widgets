// The goal of the punch: the paper is punched and opened, through a given cell where the scene
// names one, and the key is the greatest count of holes of an open sheet that meets it. Where the
// scene draws the lines of a statement's folds and names its cell, that is the statement's count,
// since its folds take every line drawn and lay the most layers on the cell.
import { isObject, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Goal } from "./operation.js";
import { cellAt, readCell, type Sheet, type State } from "./sheet.js";
import { holesNow, isOpen, keptOf } from "./unfold.js";

export interface HolesOptions {
  /** The cell a hole is to go through, by its index, where the scene names one. */
  readonly cell?: number;
}

/**
 * The cells punched, each once, where the state's paper is punched; undefined while it is folded or
 * where it is no paper. A name that is no cell of the sheet, or a hole, is left out: a state
 * reported from outside the kind may hold one, and no punch goes through it. Paper that opens fold
 * by fold is opened once its last fold is.
 */
export function punchedOf(sheet: Sheet, state: State): ReadonlySet<number> | undefined {
  const kept = keptOf(sheet, state);
  // A sheet an option of a fork supposes is a guess, and no hole of it is punched.
  if (kept?.supposed !== undefined) return undefined;
  if (kept !== undefined) return isOpen(kept) ? new Set(holesNow(kept).keys()) : undefined;
  const paper = state.paper;
  if (!isObject(paper) || !Array.isArray(paper.punched)) {
    return undefined;
  }
  const cells = new Set<number>();
  for (const name of paper.punched) {
    const cell = typeof name === "string" ? cellAt(sheet, name) : undefined;
    if (cell !== undefined && !sheet.holes.has(cell)) {
      cells.add(cell);
    }
  }
  return cells;
}

export const paperHoles: Goal<HolesOptions> = {
  name: "paper_holes",
  schema: {
    description:
      "The paper is punched and opened, through the cell where the goal names one; the key is the most holes the open sheet has. The scene allows the operation paper.",
    type: "object",
    properties: {
      cell: { description: "A cell a hole is to go through, not a hole.", $ref: "#/$defs/cell" },
    },
    unevaluatedProperties: false,
  },
  read(
    value: unknown,
    sheet: Sheet,
    path: string,
    errors: SceneError[],
    operations: ReadonlyMap<string, unknown>,
  ) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["cell"]);
    const at = pointer(path, "cell");
    const cell = o?.cell === undefined ? undefined : readCell(sheet, o.cell, at, errors);
    if (cell !== undefined && sheet.holes.has(cell)) {
      errors.push({ path: at, message: "a hole: no punch goes through it" });
    }
    const paper = operations.get("paper") as { readonly shown?: true } | undefined;
    if (!operations.has("paper") || paper?.shown === true) {
      errors.push({
        path,
        message:
          paper === undefined
            ? "the scene allows no operation paper, so nothing is punched"
            : "paper only shown, which the learner never punches",
      });
    }
    return errors.length > before ? undefined : cell === undefined ? {} : { cell };
  },
  meets(sheet: Sheet, goal: HolesOptions, state: State): boolean {
    const punched = punchedOf(sheet, state);
    return punched !== undefined && (goal.cell === undefined || punched.has(goal.cell));
  },
  asks: (sheet: Sheet) => ({
    key: "max",
    measure: (state: State) => punchedOf(sheet, state)?.size ?? 0,
  }),
};
