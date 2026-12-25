// Paper: the sheet folded over in layers along lines of its grid, then punched through every layer
// and opened. The paper stays a rectangle within the sheet: a fold lays the part on one side of a
// line over the other, no wider than it, so each cell of the part lands on its mirror image across
// the line. A hole is no paper: it lies nowhere, and the paper's width counts its cells alone. The
// state keeps where each cell of the opened sheet lies now, and no order of the layers: no rule
// reads it, and without it two folds that lay the same cells together reach one state. The punch
// goes through every layer at a place and opens the sheet, which then holds the cells punched, and
// no move of paper is played after it. Paper knows nothing of the scene's other operations, which
// play on the sheet as it lies open, as two pieces know nothing of each other. A scene may give the
// lines the paper folds along, drawn on the open sheet as a statement draws them, so that the folds
// it asks are the only ones: a line drawn on a part laid over moves with it, and is folded along
// where it lies now. A statement's order of the folds is not kept, since the state keeps no count
// of them — but on paper the scene says opens fold by fold, which keeps its folds and is played by
// the rules of unfold.ts. Such paper alone may be folded aslant too, along a line from corner to
// corner of the square it covers once every straight line drawn is folded, so the lines are given.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import {
  drawnNow,
  extentOf,
  type Fold,
  foldAlong,
  foldLinePattern,
  foldsAlong,
  type Lines,
  sides,
  under,
} from "./folds.js";
import { gridLines } from "./line.js";
import type { Beside, Operation, Schema } from "./operation.js";
import { cellAt, cellName, readCell, type Sheet, type State } from "./sheet.js";
import { isSlant, slants } from "./slant.js";
import {
  isOpen,
  type KeptMove,
  keptMoves,
  keptOf,
  keptStart,
  maxFolds,
  maxPunches,
  playKept,
} from "./unfold.js";

export interface PaperOptions extends Lines {
  /**
   * The most punches the paper takes, where the scene says it opens fold by fold; none where the
   * punch opens it whole.
   */
  readonly unfold?: number;
  /**
   * Whether such paper is only shown: a step's view and a fork's option play its moves, and the
   * learner and the search none.
   */
  readonly shown?: true;
  /** The paper such a scene starts with, folded and punched, as its state keeps it. */
  readonly laid?: Json;
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/**
 * Where each cell of the sheet lies now, by index, -1 for a hole; "opened" once punched; or
 * undefined where the member is neither form. A member of "folded" that names no cell of the sheet,
 * or a hole, is left out: a state reported from outside the kind may hold one, and no rule counts it.
 */
function placesOf(sheet: Sheet, state: State): number[] | "opened" | undefined {
  const paper = state.paper;
  if (!isObject(paper)) {
    return undefined;
  }
  if (Object.hasOwn(paper, "punched")) {
    return "opened";
  }
  if (!isObject(paper.folded)) {
    return undefined;
  }
  const places = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) =>
    sheet.holes.has(cell) ? -1 : cell,
  );
  for (const [name, place] of Object.entries(paper.folded)) {
    const cell = cellAt(sheet, name);
    const to = typeof place === "string" ? cellAt(sheet, place) : undefined;
    if (cell !== undefined && to !== undefined && !sheet.holes.has(cell)) {
      places[cell] = to;
    }
  }
  return places;
}

/** Where the cells of paper that opens fold by fold lie while it still folds, before its punch. */
function foldable(sheet: Sheet, state: State): readonly number[] | undefined {
  const kept = keptOf(sheet, state);
  return kept?.punches.length === 0 ? kept.places : undefined;
}

/**
 * The names of the straight lines the paper may be folded along at the state, as the scene draws
 * them and the folds have laid them; undefined where the scene draws none, and every line of the sheet is
 * one, or where the state's paper is no folded paper.
 */
export function foldLines(
  sheet: Sheet,
  options: PaperOptions,
  state: State,
): ReadonlySet<string> | undefined {
  const places = options.unfold === undefined ? placesOf(sheet, state) : foldable(sheet, state);
  return options.drawn === undefined || !Array.isArray(places)
    ? undefined
    : drawnNow(sheet, places, options.drawn);
}

function foldedJson(sheet: Sheet, places: readonly number[]): Json {
  const json: Record<string, Json> = {};
  places.forEach((place, cell) => {
    if (place !== cell && place !== -1) {
      json[cellName(sheet, cell)] = cellName(sheet, place);
    }
  });
  return { folded: json };
}

/** A fold as a move and a state write it: its line and the part laid over. */
const foldMembers = {
  line: {
    description:
      'The line, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1, counted from 1; or a slanting one of the square the paper covers, "d1" from its top left corner, "d2" from its top right.',
    type: "string",
    pattern: foldLinePattern.source,
  },
  lay: {
    description:
      "The part laid over the other: left or right of a vertical line, top or bottom of a horizontal or a slanting one.",
    enum: [...sides.vertical, ...sides.horizontal],
  },
} satisfies Record<string, Schema>;

const closed = (description: string, properties: Record<string, Json>): Json => ({
  description,
  type: "object",
  properties,
  required: Object.keys(properties),
  unevaluatedProperties: false,
});

/** A form of the state that holds just the members named. */
const alone = (members: readonly string[], description: string): Schema => ({
  description,
  properties: Object.fromEntries(
    members.map((member) => [member, { description: `The member ${member}.` }]),
  ),
  required: [...members],
  maxProperties: members.length,
});

/** A move's fold: a member that is no string is no line and no side, so the rules refuse it. */
const foldRead = ({ line, lay }: Readonly<Record<string, unknown>>): Fold => ({
  line: typeof line === "string" ? line : "",
  lay: typeof lay === "string" ? lay : "",
});

/**
 * The paper a scene lays folded and punched from the start, by the folds and the punches of the
 * learner's own moves, or undefined with the error of the first the paper refuses.
 */
function laidFrom(
  sheet: Sheet,
  options: PaperOptions,
  value: unknown,
  path: string,
  errors: SceneError[],
): Json | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["folds", "punches"]);
  let state: State = { marks: {}, paper: keptStart };
  for (const member of ["folds", "punches"] as const) {
    const at = pointer(path, member);
    const items = o === undefined ? undefined : array(o[member], at, errors, 1);
    for (const [i, item] of (items ?? []).entries()) {
      if (errors.length > before) return undefined;
      const move = {
        [member === "folds" ? "fold" : "punch"]: member === "folds" ? item : { cell: item },
      };
      const played = paper.play(sheet, options, state, move as Json);
      if (played.ok) state = played.state;
      else {
        errors.push({
          path: pointer(at, i),
          message: `a move the paper takes, where it refuses ${played.reason}`,
        });
      }
    }
  }
  return errors.length > before ? undefined : state.paper;
}

/** The parameters that give a slanting line, as the kind's schema tells them. */
const slantGiven: Schema = {
  properties: {
    lines: {
      description: "Lines with a slanting one among them.",
      type: "array",
      contains: { description: "A slanting line.", enum: [...slants] },
    },
  },
  required: ["lines"],
};

export const paper: Operation<PaperOptions> = {
  name: "paper",
  schema: {
    options: {
      description:
        "Fold the sheet over in layers along lines of its grid, each fold laying the part on one side over the other, no wider than it; then punch a place through every layer, which opens the sheet. Where the scene says it opens fold by fold, the punch leaves it folded, and each fold is opened by a move of its own, the last first.",
      type: "object",
      properties: {
        unfold: {
          description:
            "Only true: the punch leaves the paper folded, and a move opens the last fold not opened yet, its holes copied across the line, until the sheet lies open. No fold is made after a punch, no punch once a fold is opened, and where the scene draws lines each is folded before the first punch. The state keeps the folds in their order.",
          const: true,
        },
        shown: {
          description:
            "Only true, on paper that opens fold by fold: the paper is only shown, as a lesson's step lays it or a fork's option opens it, with no button under it and no tap on it, and the search plays none of its moves; a goal then stands beside a task's options alone.",
          const: true,
        },
        laid: {
          description:
            "On paper only shown, how it lies at the start, folded and punched, for a scene no step lays and a task's picture shows so: a goal of paper as a statement leaves it then has these folds and punches.",
          type: "object",
          properties: {
            folds: {
              description: "The folds made, in their order.",
              type: "array",
              items: closed("A fold made.", foldMembers),
              minItems: 1,
            },
            punches: {
              description: "The places punched through every layer.",
              type: "array",
              items: { description: "A place punched.", $ref: "#/$defs/cell" },
              minItems: 1,
              maxItems: maxPunches,
              uniqueItems: true,
            },
          },
          required: ["folds", "punches"],
          unevaluatedProperties: false,
        },
        punches: {
          description:
            "The most punches the paper takes before it is opened, 1 where left out; only on paper that opens fold by fold.",
          type: "integer",
          minimum: 1,
          maximum: maxPunches,
        },
        lines: {
          description:
            "The lines the paper may be folded along, as the statement draws them on the open sheet, each moving with a part laid over; every line of the grid, and no slanting one, where the scene gives none. Their order is no order of the folds, but a slanting line is folded along once no straight one is left.",
          type: "array",
          items: {
            description:
              'A line of the sheet, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1, counted from 1; or, on paper that opens fold by fold on a sheet seen flat with no hole, a slanting line of the square the paper covers then, "d1" from its top left corner to its bottom right, "d2" from its top right to its bottom left.',
            type: "string",
            pattern: foldLinePattern.source,
          },
          minItems: 1,
          uniqueItems: true,
        },
      },
      dependentRequired: { punches: ["unfold"], shown: ["unfold"], laid: ["shown"] },
      if: slantGiven,
      // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
      then: {
        properties: { unfold: { description: "Paper that opens fold by fold." } },
        required: ["unfold"],
      },
      unevaluatedProperties: false,
    },
    flatOptions: slantGiven,
    move: {
      description: "A fold of the paper, the punch, folds opened, or an open sheet supposed.",
      type: "object",
      properties: {
        fold: closed("A fold along a line within the paper.", foldMembers),
        suppose: closed(
          "The open sheet laid with holes where an option of a lesson's fork supposes them, on paper only shown, once it is punched: a guess, right or wrong, in place of the one before.",
          {
            holes: {
              description: "The cells the holes are supposed on.",
              type: "array",
              items: { description: "A cell with a hole.", $ref: "#/$defs/cell" },
              minItems: 1,
              uniqueItems: true,
            },
          },
        ),
        unfold: {
          description:
            "The last fold not opened yet opened, on paper that opens fold by fold, once it is punched.",
          type: "object",
          properties: {
            folds: {
              description:
                "So many folds opened in the one move, the last first, as a fork's option opens the sheet; 1 where left out.",
              type: "integer",
              minimum: 1,
              maximum: maxFolds,
            },
          },
          unevaluatedProperties: false,
        },
        punch: closed("A punch through every layer at a place of the paper, which opens it.", {
          cell: {
            description: "The place, by the name of the cell of the sheet it is.",
            $ref: "#/$defs/cell",
          },
        }),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: "paper",
      schema: {
        description:
          "The paper: where its cells lie while it is folded, or the cells punched; on paper that opens fold by fold its folds, the places punched and how many folds are opened.",
        type: "object",
        properties: {
          folded: {
            description:
              "Each cell of the sheet that lies off its own place now, by its name, with the place it lies on; a cell on its own place, and a hole, which is no paper, are left out.",
            type: "object",
            propertyNames: { $ref: "#/$defs/cell" },
            additionalProperties: {
              description: "The place the cell lies on.",
              $ref: "#/$defs/cell",
            },
          },
          punched: {
            description:
              "The cells the punch went through, in reading order, no hole among them: the sheet is open, and nothing is played after it.",
            type: "array",
            items: { description: "A cell punched.", $ref: "#/$defs/cell" },
            minItems: 1,
            uniqueItems: true,
          },
          folds: {
            description: "On paper that opens fold by fold, the folds made, in their order.",
            type: "array",
            items: closed("A fold made.", foldMembers),
          },
          punches: {
            description:
              "On paper that opens fold by fold, the places punched as it lay folded, in reading order; the holes of the sheet are the cells that lay there.",
            type: "array",
            items: { description: "A place punched.", $ref: "#/$defs/cell" },
            maxItems: maxPunches,
            uniqueItems: true,
          },
          opened: {
            description:
              "On paper that opens fold by fold, how many folds are opened, the last first.",
            type: "integer",
            minimum: 0,
          },
          supposed: {
            description:
              "On paper only shown, the holes an option of a fork supposes on the open sheet, in reading order; every fold is then opened.",
            type: "array",
            items: { description: "A cell with a hole supposed.", $ref: "#/$defs/cell" },
            minItems: 1,
            uniqueItems: true,
          },
        },
        oneOf: [
          ["folded", "The paper folded."],
          ["punched", "The paper punched and opened."],
        ]
          .map(([member, description]): Schema => alone([member as string], description as string))
          .concat(
            alone(["folds", "punches", "opened"], "Paper that opens fold by fold."),
            alone(
              ["folds", "punches", "opened", "supposed"],
              "Such paper open, its holes supposed.",
            ),
          ),
        unevaluatedProperties: false,
      },
    },
  },

  // The flat panel lays the paper from straight above: its folds by a tap on a line drawn, its
  // punch by a tap on a cell, the holes of the open sheet in the shape the statement cuts.
  flat: true,

  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["lines", "unfold", "punches", "shown", "laid"]);
    const lines = gridLines(sheet).map(({ name }) => ({
      name,
      vertical: name.startsWith("v"),
      k: Number(name.slice(1)),
    }));
    const opens = o !== undefined && Object.hasOwn(o, "unfold");
    if (opens && o.unfold !== true) {
      errors.push({ path: pointer(path, "unfold"), message: "true, or left out" });
    }
    const most = o !== undefined && Object.hasOwn(o, "punches");
    const punches = most ? integer(o.punches, pointer(path, "punches"), errors, 1, maxPunches) : 1;
    if (most && !opens) {
      errors.push({
        path: pointer(path, "punches"),
        message: "a count of punches on paper that opens at its first, not fold by fold",
      });
    }
    const shown = o !== undefined && Object.hasOwn(o, "shown");
    if (shown && (o.shown !== true || !opens)) {
      errors.push({
        path: pointer(path, "shown"),
        message:
          o.shown === true ? "paper only shown that opens fold by fold" : "true, or left out",
      });
    }
    const lies = o !== undefined && Object.hasOwn(o, "laid");
    if (lies && !shown) {
      errors.push({
        path: pointer(path, "laid"),
        message:
          "paper laid folded that is not only shown: the learner folds it from the open sheet",
      });
    }
    /** The paper's options, with how it lies at the start where the scene says so. */
    const withLaid = (options: PaperOptions): PaperOptions | undefined => {
      if (errors.length > before) return undefined;
      if (!lies) return options;
      const laid = laidFrom(sheet, options, o.laid, pointer(path, "laid"), errors);
      return laid === undefined ? undefined : { ...options, laid };
    };
    const unfold = {
      ...(opens && punches !== undefined ? { unfold: punches } : {}),
      ...(shown ? { shown } : {}),
    };
    if (o?.lines === undefined) {
      return withLaid({ lines, ...unfold });
    }
    const linesPath = pointer(path, "lines");
    const given: string[] = [];
    array(o.lines, linesPath, errors, 1)?.forEach((item, i) => {
      const at = pointer(linesPath, i);
      const name = string(item, at, errors, foldLinePattern, "a line, v<k> or h<k>, d1 or d2");
      if (name === undefined) {
        return;
      }
      if (given.includes(name)) {
        errors.push({ path: at, message: "a line named twice" });
      } else if (isSlant(name)) {
        if (!opens) {
          errors.push({
            path: at,
            message: "a slanting line on paper that opens at its first punch, not fold by fold",
          });
        }
        if (sheet.holes.size > 0 || sheet.quarterHoles !== undefined) {
          errors.push({ path: at, message: "a slanting line on a sheet with a hole" });
        }
      } else if (!lines.some((line) => line.name === name)) {
        errors.push({ path: at, message: "no line of the sheet" });
      }
      given.push(name);
    });
    const aslant = slants.filter((name) => given.includes(name));
    if (
      aslant.length > 0 &&
      aslant.length === given.length &&
      (sheet.rows !== sheet.cols || sheet.rows < 2)
    ) {
      errors.push({
        path: linesPath,
        message: "slanting lines alone on a sheet that is no square: a straight fold makes it one",
      });
    }
    return withLaid({
      lines,
      drawn: lines.filter((line) => given.includes(line.name)),
      ...(aslant.length === 0 ? {} : { slants: aslant }),
      ...unfold,
    });
  },

  // The table lays no fold aslant.
  checkBeside(options: PaperOptions, { flat }: Beside, path: string, errors: SceneError[]) {
    if (options.slants !== undefined && flat !== true) {
      errors.push({
        path: pointer(path, "lines"),
        message: "a slanting line on a sheet on the table: only a scene seen flat lays it",
      });
    }
  },

  // Paper only shown brings no goal closer: the kind gives the search none of its moves.
  shows: (options) => options.shown === true,

  start: (_sheet, options): Json =>
    options.laid ?? (options.unfold === undefined ? { folded: {} } : keptStart),

  play(sheet: Sheet, options: PaperOptions, state: State, move: Json): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, [], ["fold", "punch", "unfold", "suppose"]);
    const named = o === undefined ? [] : Object.keys(o);
    const fold =
      o?.fold === undefined ? undefined : object(o.fold, "/fold", errors, ["line", "lay"]);
    const punch = o?.punch === undefined ? undefined : object(o.punch, "/punch", errors, ["cell"]);
    const opened =
      o?.unfold === undefined ? undefined : object(o.unfold, "/unfold", errors, [], ["folds"]);
    const opens =
      opened?.folds === undefined ? 1 : integer(opened.folds, "/unfold/folds", errors, 1, maxFolds);
    const supposed =
      o?.suppose === undefined ? undefined : object(o.suppose, "/suppose", errors, ["holes"]);
    const holes = supposed === undefined ? [] : array(supposed.holes, "/suppose/holes", errors, 1);
    const { unfold } = options;
    if (
      errors.length > 0 ||
      named.length !== 1 ||
      (unfold === undefined && o?.unfold) ||
      // Holes are supposed by an option of a fork, on paper the learner does not play.
      (options.shown !== true && o?.suppose)
    ) {
      return refuse("not-a-move");
    }
    if (unfold !== undefined) {
      const kept: KeptMove =
        fold !== undefined
          ? { fold: foldRead(fold) }
          : punch !== undefined
            ? { punch: readCell(sheet, punch.cell, "/punch/cell", errors) }
            : supposed !== undefined
              ? { suppose: holes ?? [] }
              : { unfold: opens ?? 1 };
      return playKept(sheet, { ...options, punches: unfold }, state, kept);
    }
    const places = placesOf(sheet, state);
    if (places === undefined) {
      return refuse("no-paper");
    }
    if (places === "opened") {
      return refuse("opened");
    }

    if (fold !== undefined) {
      const after = foldAlong(sheet, options, places, foldRead(fold));
      return typeof after === "string"
        ? refuse(after)
        : { ok: true, state: { ...state, paper: foldedJson(sheet, after) } };
    }

    const place = readCell(sheet, punch?.cell, pointer("/punch", "cell"), errors);
    if (place === undefined) {
      return refuse("no-cell");
    }
    const e = extentOf(sheet, places);
    const [row, col] = [Math.floor(place / sheet.cols), place % sheet.cols];
    if (row < e.r0 || row > e.r1 || col < e.c0 || col > e.c1) {
      return refuse("off-paper");
    }
    const cells = under(places, place);
    if (cells.length === 0) {
      return refuse("hole");
    }
    const punched = cells.map((cell) => cellName(sheet, cell));
    return { ok: true, state: { ...state, paper: { punched } } };
  },

  // A folded state names only the cells off their own places, but every move lays out the whole
  // sheet: each cell left out counts as the pair of names that would write it, "A1":"A1",.
  // Paper kept by its folds names none, and lays out every cell from them.
  implied(sheet: Sheet, options: PaperOptions, state: State) {
    const paper = state.paper;
    const kept = options.unfold === undefined ? undefined : keptOf(sheet, state);
    const named = kept !== undefined && !isOpen(kept) ? {} : isObject(paper) && paper.folded;
    if (!isObject(named)) {
      return 0;
    }
    let implied = 0;
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      const name = cellName(sheet, cell);
      if (!sheet.holes.has(cell) && !Object.hasOwn(named, name)) {
        implied += 2 * name.length + 6;
      }
    }
    return implied;
  },

  moves(sheet: Sheet, options: PaperOptions, state: State) {
    if (options.unfold !== undefined) {
      return keptMoves(sheet, { ...options, punches: options.unfold }, state);
    }
    const places = placesOf(sheet, state);
    if (places === undefined || places === "opened") {
      return [];
    }
    const moves: Json[] = foldsAlong(sheet, options, places).map(({ line, lay }) => ({
      fold: { line, lay },
    }));
    const paperAt = new Set(places);
    for (let place = 0; place < sheet.rows * sheet.cols; place++) {
      if (paperAt.has(place)) {
        moves.push({ punch: { cell: cellName(sheet, place) } });
      }
    }
    return moves;
  },
};
