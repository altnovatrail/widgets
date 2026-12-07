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
// of them.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { gridLines, linePattern } from "./line.js";
import type { Operation } from "./operation.js";
import { cellAt, cellName, readCell, type Sheet, type State } from "./sheet.js";

/** A line of the grid: vertical between the columns k and k + 1, or horizontal between the rows. */
export interface PaperLine {
  readonly name: string;
  readonly vertical: boolean;
  readonly k: number;
}

export interface PaperOptions {
  /** The sheet's lines, by the order of the moves, read once with the scene. */
  readonly lines: readonly PaperLine[];
  /** The lines drawn on the open sheet, which alone the paper folds along, where the scene gives them. */
  readonly drawn?: readonly PaperLine[];
}

const sides = { vertical: ["left", "right"], horizontal: ["top", "bottom"] } as const;

/** The rows and columns, from first to last and counted from 0, that the paper covers now. */
interface Extent {
  readonly r0: number;
  readonly r1: number;
  readonly c0: number;
  readonly c1: number;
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

/** The rectangle the paper covers: the sheet keeps a cell that is no hole, so it is never empty. */
function extentOf(sheet: Sheet, places: readonly number[]): Extent {
  const paper = places.filter((place) => place !== -1);
  const rows = paper.map((place) => Math.floor(place / sheet.cols));
  const cols = paper.map((place) => place % sheet.cols);
  return {
    r0: Math.min(...rows),
    r1: Math.max(...rows),
    c0: Math.min(...cols),
    c1: Math.max(...cols),
  };
}

/**
 * The places that a fold along the line, laying the given side over the other, gives the cells;
 * or the rules' short reason to refuse it, read in the order of the move's parts, so that the
 * reason named is one a change of that part alone may cure: the line — outside the paper, or where
 * the scene draws lines, one that no drawn line lies along now —, then the side, not the line's,
 * then the two together, a part laid over that is wider than the other. A side or a width named
 * on a line no side of which folds would send the learner to the other side, refused again.
 */
function folded(
  sheet: Sheet,
  places: readonly number[],
  line: PaperLine,
  lay: string,
  drawn: ReadonlySet<string> | undefined,
): number[] | string {
  const e = extentOf(sheet, places);
  const [first, last] = line.vertical ? [e.c0, e.c1] : [e.r0, e.r1];
  if (line.k <= first || line.k > last) {
    return "no-line";
  }
  if (drawn !== undefined && !drawn.has(line.name)) {
    return "not-given";
  }
  const [before, after] = line.vertical ? sides.vertical : sides.horizontal;
  if (lay !== before && lay !== after) {
    return "no-side";
  }
  const near = line.k - first;
  const far = last - line.k + 1;
  if (lay === before ? near > far : far > near) {
    return "overhang";
  }
  return places.map((place) => {
    if (place === -1) {
      return place;
    }
    const [row, col] = [Math.floor(place / sheet.cols), place % sheet.cols];
    const at = line.vertical ? col : row;
    if (lay === before ? at >= line.k : at < line.k) {
      return place;
    }
    const mirrored = 2 * line.k - 1 - at;
    return line.vertical ? row * sheet.cols + mirrored : mirrored * sheet.cols + col;
  });
}

/**
 * The names of the lines the drawn lines lie along now, the paper folded as the places say. A fold
 * mirrors the part laid over, so two cells side by side across a drawn line lie side by side still,
 * across the line it lies along now, or on one place once the paper was folded along it, which
 * leaves it on the paper's edge. A pair with a hole tells nothing, and the next pair is read.
 */
function drawnNow(
  sheet: Sheet,
  places: readonly number[],
  drawn: readonly PaperLine[],
): ReadonlySet<string> {
  const now = new Set<string>();
  for (const line of drawn) {
    for (let i = 0; i < (line.vertical ? sheet.rows : sheet.cols); i++) {
      const [a, b] = line.vertical
        ? [i * sheet.cols + line.k - 1, i * sheet.cols + line.k]
        : [(line.k - 1) * sheet.cols + i, line.k * sheet.cols + i];
      const [pa, pb] = [places[a] as number, places[b] as number];
      if (pa === -1 || pb === -1) {
        continue;
      }
      const [ra, rb] = [Math.floor(pa / sheet.cols), Math.floor(pb / sheet.cols)];
      if (pa !== pb) {
        now.add(
          ra === rb ? `v${Math.max(pa % sheet.cols, pb % sheet.cols)}` : `h${Math.max(ra, rb)}`,
        );
      }
      break;
    }
  }
  return now;
}

/**
 * The names of the lines the paper may be folded along at the state, as the scene draws them and
 * the folds have laid them; undefined where the scene draws none, and every line of the sheet is
 * one, or where the state's paper is no folded paper.
 */
export function foldLines(
  sheet: Sheet,
  options: PaperOptions,
  state: State,
): ReadonlySet<string> | undefined {
  const places = placesOf(sheet, state);
  return options.drawn === undefined || !Array.isArray(places)
    ? undefined
    : drawnNow(sheet, places, options.drawn);
}

/** The cells that lie on the place: those a punch there goes through. */
const under = (places: readonly number[], place: number): number[] =>
  places.flatMap((at, cell) => (at === place ? [cell] : []));

function foldedJson(sheet: Sheet, places: readonly number[]): Json {
  const json: Record<string, Json> = {};
  places.forEach((place, cell) => {
    if (place !== cell && place !== -1) {
      json[cellName(sheet, cell)] = cellName(sheet, place);
    }
  });
  return { folded: json };
}

const closed = (description: string, properties: Record<string, Json>): Json => ({
  description,
  type: "object",
  properties,
  required: Object.keys(properties),
  unevaluatedProperties: false,
});

export const paper: Operation<PaperOptions> = {
  name: "paper",
  schema: {
    options: {
      description:
        "Fold the sheet over in layers along lines of its grid, each fold laying the part on one side over the other, no wider than it; then punch a place through every layer, which opens the sheet.",
      type: "object",
      properties: {
        lines: {
          description:
            "The lines the paper may be folded along, as the statement draws them on the open sheet, each moving with a part laid over; every line of the sheet where the scene gives none. Their order is no order of the folds.",
          type: "array",
          items: {
            description:
              'A line of the sheet, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1, counted from 1.',
            type: "string",
            pattern: linePattern.source,
          },
          minItems: 1,
          uniqueItems: true,
        },
      },
      unevaluatedProperties: false,
    },
    move: {
      description: "A fold of the paper, or the punch.",
      type: "object",
      properties: {
        fold: closed("A fold along a line of the grid within the paper.", {
          line: {
            description:
              'The line, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1, counted from 1.',
            type: "string",
            pattern: linePattern.source,
          },
          lay: {
            description:
              "The part laid over the other: left or right of a vertical line, top or bottom of a horizontal one.",
            enum: [...sides.vertical, ...sides.horizontal],
          },
        }),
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
        description: "The paper: where its cells lie while it is folded, or the cells punched.",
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
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
  },

  // The flat panel lays the paper from straight above: its folds by a tap on a line drawn, its
  // punch by a tap on a cell, the holes of the open sheet in the shape the statement cuts.
  flat: true,

  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["lines"]);
    const lines = gridLines(sheet).map(({ name }) => ({
      name,
      vertical: name.startsWith("v"),
      k: Number(name.slice(1)),
    }));
    if (o?.lines === undefined) {
      return errors.length > before ? undefined : { lines };
    }
    const linesPath = pointer(path, "lines");
    const given: string[] = [];
    array(o.lines, linesPath, errors, 1)?.forEach((item, i) => {
      const at = pointer(linesPath, i);
      const name = string(item, at, errors, linePattern, "a line, v<k> or h<k>");
      if (name === undefined) {
        return;
      }
      if (given.includes(name)) {
        errors.push({ path: at, message: "a line named twice" });
      } else if (!lines.some((line) => line.name === name)) {
        errors.push({ path: at, message: "no line of the sheet" });
      }
      given.push(name);
    });
    return errors.length > before
      ? undefined
      : { lines, drawn: lines.filter((line) => given.includes(line.name)) };
  },

  start: (): Json => ({ folded: {} }),

  play(sheet: Sheet, options: PaperOptions, state: State, move: Json): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, [], ["fold", "punch"]);
    const named = o === undefined ? [] : Object.keys(o);
    const fold =
      o?.fold === undefined ? undefined : object(o.fold, "/fold", errors, ["line", "lay"]);
    const punch = o?.punch === undefined ? undefined : object(o.punch, "/punch", errors, ["cell"]);
    if (errors.length > 0 || named.length !== 1) {
      return refuse("not-a-move");
    }
    const places = placesOf(sheet, state);
    if (places === undefined) {
      return refuse("no-paper");
    }
    if (places === "opened") {
      return refuse("opened");
    }

    if (fold !== undefined) {
      const name = string(fold.line, "/fold/line", errors, linePattern, "");
      const line = options.lines.find((l) => l.name === name);
      const lay = typeof fold.lay === "string" ? fold.lay : "";
      const drawn =
        options.drawn === undefined ? undefined : drawnNow(sheet, places, options.drawn);
      const after = line === undefined ? "no-line" : folded(sheet, places, line, lay, drawn);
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
  implied(sheet: Sheet, _options: PaperOptions, state: State) {
    const paper = state.paper;
    if (!isObject(paper) || !isObject(paper.folded)) {
      return 0;
    }
    let implied = 0;
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      const name = cellName(sheet, cell);
      if (!sheet.holes.has(cell) && !Object.hasOwn(paper.folded, name)) {
        implied += 2 * name.length + 6;
      }
    }
    return implied;
  },

  moves(sheet: Sheet, options: PaperOptions, state: State) {
    const places = placesOf(sheet, state);
    if (places === undefined || places === "opened") {
      return [];
    }
    const moves: Json[] = [];
    const drawn = options.drawn === undefined ? undefined : drawnNow(sheet, places, options.drawn);
    for (const line of options.lines) {
      for (const lay of line.vertical ? sides.vertical : sides.horizontal) {
        if (typeof folded(sheet, places, line, lay, drawn) !== "string") {
          moves.push({ fold: { line: line.name, lay } });
        }
      }
    }
    const paperAt = new Set(places);
    for (let place = 0; place < sheet.rows * sheet.cols; place++) {
      if (paperAt.has(place)) {
        moves.push({ punch: { cell: cellName(sheet, place) } });
      }
    }
    return moves;
  },
};
