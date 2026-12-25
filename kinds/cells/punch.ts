// The goal of a sheet folded and punched as a statement does it, then opened: which picture shows
// its holes. The statement's folds are played by paper's own rules, and each punch goes through
// every layer at its place; a punch cuts a shape — round, a star, a square —, and each hole of the
// open sheet shows the shape as its layer lay, mirrored by every fold that laid it
// over. Beside a task's options, each a picture of the open sheet, the one that shows those holes
// is the key.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type Lie, laidMark } from "./card.js";
import { type Fold, foldLinePattern, layFolds } from "./folds.js";
import { punchedOf } from "./holes.js";
import type { Goal, Schema } from "./operation.js";
import { type PaperOptions, paper } from "./paper.js";
import {
  cellName,
  cutShapes,
  readCell,
  readSign,
  type Sheet,
  type SignMark,
  type State,
  signShown,
} from "./sheet.js";
import { type Kept, keptOf, keptStart, maxFolds, maxPunches } from "./unfold.js";

export interface PaperAs {
  /** The holes of the open sheet, by the cell's index, each of its shape as the open sheet shows it. */
  readonly holes: ReadonlyMap<number, SignMark>;
  /** The count of the statement's punches. */
  readonly punches: number;
  /** The side the statement lays over at each line it folds along, by the line's name. */
  readonly lays: ReadonlyMap<string, string>;
  /** The shape the statement's punch cuts at each place it punches, by the place's index. */
  readonly cuts: ReadonlyMap<number, SignMark>;
  /** Whether the scene's paper opens fold by fold, and so takes every punch of the statement. */
  readonly opens: boolean;
  /** Whether the goal asks how many holes the open sheet has. */
  readonly count: boolean;
  /** The statement's folds, in its order. */
  readonly folds: readonly Fold[];
  /** How many folds the sheet has opened, where the goal asks it at one point of its opening. */
  readonly opened?: number;
}

/** How a fold along a line leaves the part laid over: mirrored left and right, then turned. */
const flips: Readonly<Record<string, Lie>> = {
  v: { turn: 0, mirrored: true },
  h: { turn: 2, mirrored: true },
  d1: { turn: 3, mirrored: true },
  d2: { turn: 1, mirrored: true },
};

/**
 * A punch's shape on the layer of a cell, once so many folds are left: every fold opened since the
 * punch that had laid the cell over mirrors the shape back across its line. `stages` is where the
 * cells lay after each fold.
 */
export function shapeAt(
  folds: readonly Fold[],
  stages: readonly (readonly number[])[],
  cell: number,
  left: number,
  shape: SignMark,
): SignMark {
  let mark = shape;
  for (let i = folds.length; i > left; i--) {
    if (stages[i]?.[cell] === stages[i - 1]?.[cell]) continue;
    const line = folds[i - 1]?.line ?? "";
    mark = laidMark(flips[line] ?? (flips[line.slice(0, 1)] as Lie), mark);
  }
  return mark;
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
  folds: readonly Fold[],
  value: unknown,
  path: string,
  errors: SceneError[],
): Pick<PaperAs, "holes" | "cuts"> | undefined {
  const before = errors.length;
  const places = new Map<number, SignMark>();
  const holes = new Map<number, SignMark>();
  const stages = layFolds(sheet, folds)?.stages ?? [];
  array(value, path, errors, 1, maxPunches)?.forEach((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["cell"], ["sign", "turned", "mirrored"]);
    const place =
      o === undefined ? undefined : readCell(sheet, o.cell, pointer(at, "cell"), errors);
    const shape = o === undefined ? undefined : readSign(o, at, errors, false, cutShapes);
    if (place === undefined || shape === undefined) return;
    if (places.has(place)) {
      errors.push({ path: at, message: "a place punched twice" });
      return;
    }
    places.set(place, shape);
    const played = paper.play(sheet, options, folded, { punch: { cell: cellName(sheet, place) } });
    if (!played.ok) {
      errors.push({ path: at, message: `a place on the paper, where it refuses ${played.reason}` });
      return;
    }
    for (const cell of punchedOf(sheet, played.state) ?? []) {
      holes.set(cell, shapeAt(folds, stages, cell, 0, shape));
    }
  });
  return errors.length > before ? undefined : { holes, cuts: places };
}

/**
 * Whether paper that opens fold by fold plays the whole statement, its folds and then its punches,
 * or undefined with the error of the first it refuses: a line drawn and not folded, or more punches
 * than the scene's paper takes, would leave the goal met by no state.
 */
function keptPlays(
  sheet: Sheet,
  options: PaperOptions,
  folds: readonly Fold[],
  punches: readonly { readonly cell: string }[],
  path: string,
  errors: SceneError[],
): true | undefined {
  const taken = options.unfold ?? 1;
  if (punches.length < taken) {
    errors.push({
      path: pointer(path, "punches"),
      message: `${punches.length} of the ${taken} punches the scene's paper takes: one more would cut the holes of a fold on the open sheet`,
    });
    return undefined;
  }
  let state: State = { marks: {}, paper: keptStart };
  const moves = [
    ...folds.map(({ line, lay }) => ({ fold: { line, lay } })),
    ...punches.map(({ cell }) => ({ punch: { cell } })),
  ];
  for (const [i, move] of moves.entries()) {
    const played = paper.play(sheet, options, state, move);
    if (!played.ok) {
      const at =
        i < folds.length
          ? pointer(pointer(path, "folds"), i)
          : pointer(pointer(path, "punches"), i - folds.length);
      errors.push({
        path: at,
        message: `a move of paper that opens fold by fold, which refuses ${played.reason}`,
      });
      return undefined;
    }
    state = played.state;
  }
  return true;
}

/** Whether the scene lays its paper by the statement's own folds, in its order, and punches. */
function sameLaid(
  sheet: Sheet,
  laid: Json,
  folds: readonly Fold[],
  cuts: ReadonlyMap<number, SignMark>,
): boolean {
  const kept = keptOf(sheet, { marks: {}, paper: laid });
  return kept !== undefined && liesAs(kept, folds, cuts);
}

/** Whether paper is folded by the folds, in their order, and punched at the places. */
const liesAs = (kept: Kept, folds: readonly Fold[], cuts: ReadonlyMap<number, SignMark>): boolean =>
  kept.folds.length === folds.length &&
  kept.folds.every(({ line, lay }, i) => line === folds[i]?.line && lay === folds[i]?.lay) &&
  kept.punches.length === cuts.size &&
  kept.punches.every((place) => cuts.has(place));

const turnAndMirror: Record<string, Schema> = {
  sign: {
    description:
      "The shape the punch cuts, a sign, a square or a cross, or corner, the top left corner of the cell snipped off, turned another; round where left out.",
    enum: [...cutShapes],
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
      "The paper folded as the statement folds it, by paper's own rules, punched through every layer where it punches, then opened: each hole of the open sheet of its punch's shape, mirrored as its layer lay. Beside a task's options, each a picture of the open sheet by the holes it shows, the option that shows those holes is the key; without options a state meets the goal where the paper lies open, punched through those cells: one punch reaches them where it opens at its first, and every punch of the statement where it opens fold by fold. With opened, on paper that opens fold by fold, a state meets it, whichever option is chosen, where the paper is folded and punched as the statement does it and so many folds are opened. The scene allows the operation paper.",
    type: "object",
    properties: {
      opened: {
        description:
          "How many of the statement's folds are opened, the last first, on paper that opens fold by fold, as a step of a lesson leaves the sheet half open: a goal of the state alone, beside a task's options too, its key the fewest moves; never with count.",
        type: "integer",
        minimum: 0,
        maximum: maxFolds,
      },
      count: {
        description:
          "Only true: the key is how many holes the open sheet has, in place of the fewest moves; never beside a task's options.",
        const: true,
      },
      folds: {
        description: "The statement's folds, in its order, each a fold the operation paper takes.",
        type: "array",
        items: {
          description: "A fold along a line, laying a part over the other.",
          type: "object",
          properties: {
            line: {
              description:
                'The line, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1; or a slanting one of the square the paper covers, "d1" from its top left corner, "d2" from its top right.',
              type: "string",
              pattern: foldLinePattern.source,
            },
            lay: {
              description:
                "The part laid over the other: left or right of a vertical line, top or bottom of a horizontal or a slanting one.",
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
    not: {
      description: "The count of holes asked of a sheet at one point of its opening.",
      properties: {
        count: { description: "The count asked." },
        opened: { description: "The folds opened." },
      },
      required: ["count", "opened"],
    },
    unevaluatedProperties: false,
  },

  read(value, sheet, path, errors, operations, shown) {
    const before = errors.length;
    const o = object(value, path, errors, ["folds", "punches"], ["count", "opened"]);
    const scene = operations.get("paper") as PaperOptions | undefined;
    const counts = o !== undefined && Object.hasOwn(o, "count");
    if (counts && (o.count !== true || shown !== undefined)) {
      errors.push({
        path: pointer(path, "count"),
        message:
          o.count === true
            ? "a count of holes beside options, one of which is the key"
            : "true, or left out",
      });
    }
    const halfway = o !== undefined && Object.hasOwn(o, "opened");
    const most = Array.isArray(o?.folds) ? Math.min(o.folds.length, maxFolds) : maxFolds;
    const opened = halfway
      ? integer(o.opened, pointer(path, "opened"), errors, 0, most)
      : undefined;
    if (halfway && (counts || scene?.unfold === undefined)) {
      errors.push({
        path: pointer(path, "opened"),
        message: counts
          ? "folds opened beside a count of holes, which the sheet has once it is open"
          : "folds opened on paper that opens whole at its punch, not fold by fold",
      });
    }
    if (scene?.shown === true && (halfway || shown === undefined)) {
      errors.push({
        path,
        message:
          "paper only shown, which the learner never folds or opens: no state meets the goal",
      });
    }
    // The statement is read as on paper that opens at its punch, whichever the scene's is.
    const options: PaperOptions | undefined =
      scene === undefined
        ? undefined
        : {
            lines: scene.lines,
            ...(scene.drawn === undefined ? {} : { drawn: scene.drawn }),
            ...(scene.slants === undefined ? {} : { slants: scene.slants }),
          };
    if (!operations.has("paper")) {
      errors.push({ path, message: "the scene allows no operation paper, so nothing is punched" });
    }
    if (o === undefined || options === undefined || errors.length > before) return undefined;
    const folded = foldedBy(sheet, options, o.folds, pointer(path, "folds"), errors);
    if (folded === undefined) return undefined;
    const folds = o.folds as readonly Fold[];
    const at = pointer(path, "punches");
    const punched = holesBy(sheet, options, folded, folds, o.punches, at, errors);
    if (punched === undefined) return undefined;
    const punches = o.punches as readonly { readonly cell: string }[];
    const opens = scene?.unfold !== undefined;
    if (opens && !keptPlays(sheet, scene, folds, punches, path, errors)) return undefined;
    if (scene?.laid !== undefined && !sameLaid(sheet, scene.laid, folds, punched.cuts)) {
      errors.push({
        path,
        message: "the folds and the punches the scene's paper is laid with, which these are not",
      });
      return undefined;
    }
    return {
      ...punched,
      punches: punches.length,
      lays: new Map(folds.map(({ line, lay }) => [line, lay])),
      opens,
      count: counts,
      folds,
      ...(opened === undefined ? {} : { opened }),
    };
  },

  meets(sheet, goal, state) {
    if (goal.opened !== undefined) {
      const kept = keptOf(sheet, state);
      return (
        kept !== undefined && kept.opened === goal.opened && liesAs(kept, goal.folds, goal.cuts)
      );
    }
    const punched = punchedOf(sheet, state);
    return (
      punched !== undefined &&
      punched.size === goal.holes.size &&
      [...punched].every((cell) => goal.holes.has(cell))
    );
  },

  alone: (goal) =>
    goal.punches > 1 && !goal.opens
      ? "punches more than one, which only a task's options show: paper opens at its first punch"
      : undefined,

  asks: (sheet, goal) =>
    goal.count
      ? { key: "max", measure: (state: State) => punchedOf(sheet, state)?.size ?? 0 }
      : { key: "fewest" },

  stands: (goal) => goal.opened !== undefined,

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
