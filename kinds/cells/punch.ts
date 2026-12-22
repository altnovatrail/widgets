// The goal of a sheet folded and punched as a statement does it, then opened: which picture shows
// its holes. The statement's folds are played by paper's own rules, and each punch goes through
// every layer at its place; a punch cuts a shape — round, a star, a heart, a diamond —, and each
// hole of the open sheet shows the shape as its layer lay, mirrored by every fold that laid it
// over. Beside a task's options, each a picture of the open sheet, the one that shows those holes
// is the key.
import { array, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { laidMark } from "./card.js";
import { punchedOf } from "./holes.js";
import { linePattern } from "./line.js";
import type { Goal, Schema } from "./operation.js";
import { type PaperOptions, paper } from "./paper.js";
import {
  cellName,
  readCell,
  readSign,
  type Sheet,
  type SignMark,
  type State,
  signShown,
  signs,
} from "./sheet.js";

/** The most punches of a statement, as a task punches at most two. */
export const maxPunches = 4;

export interface PaperAs {
  /** The holes of the open sheet, by the cell's index, each of its shape as the open sheet shows it. */
  readonly holes: ReadonlyMap<number, SignMark>;
  /** The count of the statement's punches. */
  readonly punches: number;
  /** The side the statement lays over at each line it folds along, by the line's name. */
  readonly lays: ReadonlyMap<string, string>;
}

/**
 * A punch's shape on a cell of the open sheet, punched at the place. Every fold that laid the cell
 * over mirrored its layer and moved the cell's column, or its row, by an odd count, so the layer
 * lies mirrored left and right where the cell's column is an odd count from the place's, and top
 * and bottom where its row is; the two together are a half turn.
 */
function shapeAt(sheet: Sheet, cell: number, place: number, shape: SignMark): SignMark {
  const across = (cell % sheet.cols) % 2 !== (place % sheet.cols) % 2;
  const down = Math.floor(cell / sheet.cols) % 2 !== Math.floor(place / sheet.cols) % 2;
  return laidMark({ turn: down ? 2 : 0, mirrored: across !== down }, shape);
}

/** A hole as a picture shows it, its shape as a child sees it; "" where there is none. */
const holeText = (shape: SignMark | undefined): string =>
  shape === undefined ? "" : `hole|${signShown(shape)}`;

/**
 * What a picture of the opened paper shows besides the paper's own holes and those punched, which
 * the goal cannot compare: undefined where it shows nothing else.
 */
function besidesPunches(sheet: Sheet, shown: Sheet): string | undefined {
  const other =
    shown.holes.size !== sheet.holes.size || [...shown.holes].some((cell) => !sheet.holes.has(cell))
      ? "holes cut out that the paper has not"
      : shown.walls.size > 0
        ? "walls"
        : shown.things !== undefined
          ? "things"
          : shown.first !== undefined
            ? "a table of numbers"
            : shown.marks.size > 0
              ? "marks of cells"
              : shown.nodeMarks !== undefined || shown.sideMarks !== undefined
                ? "marks of nodes or sides"
                : shown.quarterColors !== undefined || shown.quarterHoles !== undefined
                  ? "quarters"
                  : shown.signs !== undefined
                    ? "shapes in squares"
                    : undefined;
  return other === undefined
    ? undefined
    : `${other}: a picture of the paper opened shows its holes punched alone`;
}

/** The paper folded by the statement's folds, by paper's own rules, or undefined with the errors. */
function foldedBy(
  sheet: Sheet,
  options: PaperOptions,
  value: unknown,
  path: string,
  errors: SceneError[],
): State | undefined {
  const list = array(value, path, errors, 1);
  if (list === undefined) return undefined;
  let state: State = { marks: {}, paper: { folded: {} } };
  for (const [i, item] of list.entries()) {
    const at = pointer(path, i);
    const fold = object(item, at, errors, ["line", "lay"]);
    if (fold === undefined) return undefined;
    const played = paper.play(sheet, options, state, { fold: fold as Json });
    if (!played.ok) {
      errors.push({
        path: at,
        message: `a fold the paper takes, where it refuses ${played.reason}`,
      });
      return undefined;
    }
    state = played.state;
  }
  return state;
}

/** The holes the statement's punches leave on the open sheet, or undefined with the errors. */
function holesBy(
  sheet: Sheet,
  options: PaperOptions,
  folded: State,
  value: unknown,
  path: string,
  errors: SceneError[],
): Map<number, SignMark> | undefined {
  const before = errors.length;
  const places = new Set<number>();
  const holes = new Map<number, SignMark>();
  array(value, path, errors, 1, maxPunches)?.forEach((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["cell"], ["sign", "turned", "mirrored"]);
    const place =
      o === undefined ? undefined : readCell(sheet, o.cell, pointer(at, "cell"), errors);
    const shape = o === undefined ? undefined : readSign(o, at, errors);
    if (place === undefined || shape === undefined) return;
    if (places.has(place)) {
      errors.push({ path: at, message: "a place punched twice" });
      return;
    }
    places.add(place);
    const played = paper.play(sheet, options, folded, { punch: { cell: cellName(sheet, place) } });
    if (!played.ok) {
      errors.push({ path: at, message: `a place on the paper, where it refuses ${played.reason}` });
      return;
    }
    for (const cell of punchedOf(sheet, played.state) ?? []) {
      holes.set(cell, shapeAt(sheet, cell, place, shape));
    }
  });
  return errors.length > before ? undefined : holes;
}

const turnAndMirror: Record<string, Schema> = {
  sign: {
    description: "The shape the punch cuts, a sign; round where left out.",
    enum: [...signs],
  },
  turned: {
    description: "Quarter turns clockwise of the shape, after its mirror; upright where left out.",
    type: "integer",
    minimum: 0,
    maximum: 3,
  },
  mirrored: {
    description: "Whether the shape is mirrored, its left and right changed, before its turn.",
    type: "boolean",
  },
};

/** The parts of the kind's schema a punch's shape makes: a hole of a picture, under $defs/punch. */
export const punchSchema: Schema = {
  description:
    "A hole punched through the cell, round where it names no sign, else the sign's shape, upright where it is neither turned nor mirrored.",
  type: "object",
  properties: turnAndMirror,
  dependentRequired: { turned: ["sign"], mirrored: ["sign"] },
};

export const paperAs: Goal<PaperAs> = {
  name: "paper_as",
  schema: {
    description:
      "The paper folded as the statement folds it, by paper's own rules, punched through every layer where it punches, then opened: each hole of the open sheet of its punch's shape, mirrored as its layer lay. Beside a task's options, each a picture of the open sheet by the holes it shows, the option that shows those holes is the key; without options a state meets the goal where the paper is punched through those cells, which one punch reaches. The scene allows the operation paper.",
    type: "object",
    properties: {
      folds: {
        description: "The statement's folds, in its order, each a fold the operation paper takes.",
        type: "array",
        items: {
          description: "A fold along a line, laying a part over the other.",
          type: "object",
          properties: {
            line: {
              description:
                'The line, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1.',
              type: "string",
              pattern: linePattern.source,
            },
            lay: {
              description:
                "The part laid over the other: left or right of a vertical line, top or bottom of a horizontal one.",
              enum: ["left", "right", "top", "bottom"],
            },
          },
          required: ["line", "lay"],
          unevaluatedProperties: false,
        },
        minItems: 1,
      },
      punches: {
        description: `The statement's punches, 1 to ${maxPunches}, each through every layer at a place of the folded paper, each place once.`,
        type: "array",
        items: {
          description:
            "A punch: its place, by the cell of the sheet the folded paper lies on there, and the shape it cuts.",
          type: "object",
          properties: {
            cell: { description: "The place.", $ref: "#/$defs/cell" },
            ...turnAndMirror,
          },
          required: ["cell"],
          dependentRequired: { turned: ["sign"], mirrored: ["sign"] },
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxPunches,
      },
    },
    required: ["folds", "punches"],
    unevaluatedProperties: false,
  },

  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["folds", "punches"]);
    const options = operations.get("paper") as PaperOptions | undefined;
    if (!operations.has("paper")) {
      errors.push({ path, message: "the scene allows no operation paper, so nothing is punched" });
    }
    if (o === undefined || options === undefined || errors.length > before) return undefined;
    const folded = foldedBy(sheet, options, o.folds, pointer(path, "folds"), errors);
    if (folded === undefined) return undefined;
    const holes = holesBy(sheet, options, folded, o.punches, pointer(path, "punches"), errors);
    if (holes === undefined) return undefined;
    const folds = o.folds as readonly { readonly line: string; readonly lay: string }[];
    return {
      holes,
      punches: (o.punches as unknown[]).length,
      lays: new Map(folds.map(({ line, lay }) => [line, lay])),
    };
  },

  meets(sheet, goal, state) {
    const punched = punchedOf(sheet, state);
    return (
      punched !== undefined &&
      punched.size === goal.holes.size &&
      [...punched].every((cell) => goal.holes.has(cell))
    );
  },

  alone: (goal) =>
    goal.punches > 1
      ? "punches more than one, which only a task's options show: paper opens at its first punch"
      : undefined,

  fitsSheet(sheet, goal, shown) {
    const besides = besidesPunches(sheet, shown);
    if (besides !== undefined) return { refused: besides };
    const differs: string[] = [];
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      if (holeText(goal.holes.get(cell)) !== holeText(shown.punches?.get(cell))) {
        differs.push(cellName(sheet, cell));
      }
    }
    return { fits: differs.length === 0, witness: { differs } };
  },
};
