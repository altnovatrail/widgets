// A card on the table: the whole sheet, square, turned by quarters the way clock hands go or seen
// in a mirror at one of its edges, where the scene may stand one, and the goal of the card as a
// turn or a mirror shows it, or as an option's picture does. The state keeps how the card lies, one
// of its eight ways, so the cells keep the names written on the card and its marks, quarters,
// holes, nodes and sides move with it. Beside a task's options, each a picture of the card, an
// option fits where its sheet shows what the card shows so laid.
import { isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { isOptionId } from "./options.js";
import { isQuarterHole, quarterColor, quarterName } from "./quarter.js";
import { cellName, type PlaceMark, type Sheet, type State, signShown } from "./sheet.js";
import { gridSides, sideName } from "./side.js";

/** The edges of the card, where a mirror stands, clockwise from the top. */
export const edges = ["top", "right", "bottom", "left"] as const;
export type Edge = (typeof edges)[number];

/** The member of the state the card keeps, and its operation's name. */
export const CARD = "card";

/**
 * How the card lies: its picture mirrored, left and right changed, where mirrored, then turned so
 * many quarters clockwise, 0 to 3.
 */
export interface Lie {
  readonly turn: number;
  readonly mirrored: boolean;
}

/** The card as the scene gives it. */
export const upright: Lie = { turn: 0, mirrored: false };

/** A place of the card, doubled so that nodes, sides' middles and cells' centres are whole. */
type Point = readonly [number, number];

/** Where a point of an n × n card goes as the card lies. */
function laidPoint(n: number, lie: Lie, [x, y]: Point): Point {
  let p: Point = lie.mirrored ? [2 * n - x, y] : [x, y];
  for (let i = 0; i < lie.turn; i++) p = [2 * n - p[1], p[0]];
  return p;
}

/** Where a side of a cell faces, clockwise from the top, as the card lies. */
export function laidSide(lie: Lie, side: number): number {
  const mirrored = lie.mirrored && side % 2 === 1 ? (side + 2) % 4 : side;
  return (mirrored + lie.turn) % 4;
}

/** Where a cell of an n × n card lies as the card lies, by its index. */
export function laidCell(n: number, lie: Lie, cell: number): number {
  const [x, y] = laidPoint(n, lie, [2 * (cell % n) + 1, 2 * Math.floor(cell / n) + 1]);
  return ((y - 1) / 2) * n + (x - 1) / 2;
}

/**
 * Where a node or a side of an n × n card lies as the card lies, by its name: its point in half
 * cells from the card's top left corner, x across and y down, a node's whole, a side's middle
 * half way along it.
 */
export function laidPlace(n: number, lie: Lie, name: string): readonly [number, number] {
  return laidPoint(n, lie, placePoint(name));
}

/** A move of the card: so many quarter turns clockwise, 1 to 3, or a mirror at an edge. */
export type CardMove = { readonly turn: number } | { readonly mirror: Edge };

/** The card after a move, as it lay before. */
export function afterMove(lie: Lie, move: CardMove): Lie {
  if ("turn" in move) return { ...lie, turn: (lie.turn + move.turn) % 4 };
  // A mirror at the left or the right changes left and right; at the top or the bottom, top and
  // bottom, a half turn of the card mirrored left and right.
  const across = move.mirror === "left" || move.mirror === "right" ? 0 : 2;
  return { turn: (across + 4 - lie.turn) % 4, mirrored: !lie.mirrored };
}

/**
 * A sign's or a letter's mark as the card lies, or as a layer of paper folded so lies: its own
 * mirror and turn after the card's.
 */
export function laidMark<M extends PlaceMark>(lie: Lie, mark: M): M {
  if (mark.sign === undefined && mark.letter === undefined) return mark;
  const turned = (lie.turn + (lie.mirrored ? 4 - (mark.turned ?? 0) : (mark.turned ?? 0))) % 4;
  const mirrored = lie.mirrored !== (mark.mirrored === true);
  const { turned: _t, mirrored: _m, ...rest } = mark;
  return { ...rest, ...(turned === 0 ? {} : { turned }), ...(mirrored ? { mirrored } : {}) } as M;
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The name of the node, the side or the cell at a doubled point. */
function placeName(sheet: Sheet, [x, y]: Point): string {
  if (x % 2 === 0 && y % 2 === 0) return `v${x / 2}:h${y / 2}`;
  if (x % 2 === 0) return sideName({ vertical: true, k: x / 2, at: (y - 1) / 2 });
  if (y % 2 === 0) return sideName({ vertical: false, k: y / 2, at: (x - 1) / 2 });
  return cellName(sheet, ((y - 1) / 2) * sheet.cols + (x - 1) / 2);
}

/** The doubled point of a node's or a side's name. */
function placePoint(name: string): Point {
  const [line, at] = name.split(":") as [string, string];
  const k = 2 * Number(line.slice(1));
  if (at.startsWith("h")) return [k, 2 * Number(at.slice(1))];
  return line.startsWith("v") ? [k, 2 * letters.indexOf(at) + 1] : [2 * Number(at) - 1, k];
}

/**
 * What the card shows, by place: each quarter of paper's colour, or a hole; each cell's number;
 * each node's and side's mark. A quarter with no colour and a place with no mark are left out.
 */
type Picture = ReadonlyMap<string, string>;

const markText = (mark: PlaceMark): string =>
  [mark.color, mark.number, signShown(mark)].map((v) => v ?? "").join("|");

/** What the sheet shows as the card lies. */
function picture(sheet: Sheet, lie: Lie): Picture {
  const n = sheet.cols;
  const shown = new Map<string, string>();
  for (let cell = 0; cell < n * n; cell++) {
    const to = laidCell(n, lie, cell);
    for (let side = 0; side < 4; side++) {
      const q = cell * 4 + side;
      const what = isQuarterHole(sheet, q) ? "hole" : quarterColor(sheet, q);
      if (what !== undefined) shown.set(quarterName(sheet, to * 4 + laidSide(lie, side)), what);
    }
    const number = sheet.marks.get(cell)?.number;
    if (number !== undefined) shown.set(cellName(sheet, to), String(number));
  }
  for (const marks of [sheet.nodeMarks, sheet.sideMarks]) {
    for (const [name, mark] of marks ?? []) {
      shown.set(
        placeName(sheet, laidPoint(n, lie, placePoint(name))),
        markText(laidMark(lie, mark)),
      );
    }
  }
  return shown;
}

/**
 * The places where two pictures of the sheet differ: each cell whose number or every quarter
 * differs, else each quarter that does, in reading order; then the nodes, row by row; then the
 * sides, the vertical lines first.
 */
function differences(sheet: Sheet, a: Picture, b: Picture): string[] {
  const differs = (name: string) => a.get(name) !== b.get(name);
  const found: string[] = [];
  const n = sheet.cols;
  for (let cell = 0; cell < n * n; cell++) {
    const name = cellName(sheet, cell);
    const quarters = [0, 1, 2, 3].map((side) => quarterName(sheet, cell * 4 + side));
    const apart = quarters.filter(differs);
    if (differs(name) || apart.length === 4) found.push(name);
    else found.push(...apart);
  }
  for (let h = 0; h <= n; h++) {
    for (let v = 0; v <= n; v++) if (differs(`v${v}:h${h}`)) found.push(`v${v}:h${h}`);
  }
  for (const side of gridSides(sheet)) {
    if (differs(sideName(side))) found.push(sideName(side));
  }
  return found;
}

/** How the state's card lies, or undefined where the member is no such card. */
export function lieOf(state: State): Lie | undefined {
  const value = state[CARD];
  if (!isObject(value) || Object.keys(value).length !== 2) return undefined;
  const { turn, mirrored } = value;
  return typeof turn === "number" && Number.isInteger(turn) && turn >= 0 && turn <= 3
    ? typeof mirrored === "boolean"
      ? { turn, mirrored }
      : undefined
    : undefined;
}

const lieJson = (lie: Lie): Json => ({ turn: lie.turn, mirrored: lie.mirrored });

/** What the card may not show, with why: the reading refuses a sheet that has it. */
const notOnCard = (sheet: Sheet): string | undefined => {
  if (sheet.rows !== sheet.cols)
    return `a sheet of ${sheet.rows} × ${sheet.cols}: a card is square, so a quarter turn lays it on itself`;
  if (sheet.walls.size > 0)
    return "walls on the sheet: a card shows colours, numbers, signs and holes";
  if (sheet.things !== undefined)
    return "things on the sheet: a card shows colours, numbers, signs and holes";
  if (sheet.first !== undefined)
    return "a table of numbers: a turn would lay its numbers out of order";
  if (sheet.punches !== undefined)
    return "holes punched in the sheet: a card shows colours, numbers, signs and holes";
  if (sheet.signs !== undefined)
    return "shapes in squares, a clear card's: a card shows colours, numbers, signs and holes";
  if (sheet.asked !== undefined)
    return "a cell asked on the sheet: a card shows colours, numbers, signs and holes";
  return undefined;
};

const edgeSchema = (description: string): Schema => ({ description, enum: [...edges] });

/** The card's parameters: the edge the scene's mirror stands at, where the statement places one. */
export interface CardOptions {
  readonly mirror?: Edge;
}

/** The quarter turns one move may make; a move that leaves them out makes one. */
const quarterTurns: readonly unknown[] = [1, 2, 3];

/** A move as the rules read it, or undefined where it is neither one turn nor one mirror. */
function readMove(move: Json): CardMove | undefined {
  if (!isObject(move)) return undefined;
  const members = Object.keys(move);
  if (move.turn === "clockwise" && members.every((m) => m === "turn" || m === "quarters")) {
    const quarters = "quarters" in move ? move.quarters : 1;
    return quarterTurns.includes(quarters) ? { turn: quarters as number } : undefined;
  }
  return members.length === 1 && edges.includes(move.mirror as Edge)
    ? { mirror: move.mirror as Edge }
    : undefined;
}

/** The operations that play on the sheet's cells, nodes or sides, none of which a card stands beside. */
const played = [
  "fold",
  "paint",
  "step",
  "knight",
  "bishop",
  "paper",
  "counter",
  "sieve",
  "path",
  "cut",
  "polyomino",
  "rectangle",
  "choose",
  "strip",
  "tangram",
  "overlay",
  "pile",
  "fill",
  "candidates",
  "count_from",
  "lay_on",
];

/**
 * The moves tried from every state: a quarter turn, as the learner turns the card, and the mirrors
 * — one at the left shows what one at the right does, and one at the top what one at the bottom
 * does —, or the scene's own mirror alone where it stands one.
 */
const tried = (options: CardOptions): readonly Json[] => [
  { turn: "clockwise" },
  ...(options.mirror === undefined
    ? [{ mirror: "right" }, { mirror: "bottom" }]
    : [{ mirror: options.mirror }]),
];

export const card: Operation<CardOptions> = {
  name: CARD,
  schema: {
    options: {
      description:
        "The whole sheet as a square card on the table, turned by quarters the way clock hands go or seen in a mirror at an edge; its cells keep their names, and its marks, quarters, holes, nodes and sides move with it. The sheet holds no wall, thing or table of numbers.",
      type: "object",
      properties: {
        mirror: edgeSchema(
          "The edge of the card the scene's mirror stands at, as the statement places it: the card is seen in that mirror alone. Where left out, it may be seen in a mirror at any edge.",
        ),
      },
      unevaluatedProperties: false,
    },
    move: {
      description: "The card turned clockwise by quarters, or seen in a mirror at an edge.",
      oneOf: [
        {
          description: "A turn the way clock hands go.",
          type: "object",
          properties: {
            turn: { description: "The way the card turns, as clock hands go.", const: "clockwise" },
            quarters: {
              description:
                "Quarter turns in the one move, 2 a half turn, as a fork's option plays it; 1 where left out.",
              type: "integer",
              minimum: 1,
              maximum: 3,
            },
          },
          required: ["turn"],
        },
        {
          description: "The card as a mirror at an edge shows it.",
          type: "object",
          properties: {
            mirror: edgeSchema(
              "The edge a mirror stands at: at the left or the right, left and right change; at the top or the bottom, top and bottom. Where the scene stands its own mirror, its edge alone.",
            ),
          },
          required: ["mirror"],
        },
      ],
      unevaluatedProperties: false,
    },
    state: {
      member: CARD,
      schema: {
        description:
          "How the card lies: the scene's card mirrored, left and right changed, where mirrored, then turned so many quarters clockwise.",
        type: "object",
        properties: {
          turn: {
            description: "Quarter turns clockwise, after the mirror.",
            type: "integer",
            minimum: 0,
            maximum: 3,
          },
          mirrored: {
            description: "Whether the card is mirrored, left and right changed.",
            type: "boolean",
          },
        },
        required: ["turn", "mirrored"],
        unevaluatedProperties: false,
      },
    },
  },

  apart: played.map((name) => ({
    name,
    why: "it plays on the cells by the names they have upright, and a card turned would lay them elsewhere than its moves and its member of the state say",
  })),

  flat: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["mirror"]);
    const mirror =
      o?.mirror === undefined
        ? undefined
        : string(o.mirror, pointer(path, "mirror"), errors, edges, `one of ${edges.join(", ")}`);
    const not = notOnCard(sheet);
    if (not !== undefined) errors.push({ path, message: not });
    if (errors.length > before) return undefined;
    return mirror === undefined ? {} : { mirror: mirror as Edge };
  },

  start: (): Json => lieJson(upright),

  play(_sheet, options, state, move): Played<State> {
    const valid = readMove(move);
    if (valid === undefined) return { ok: false, reason: "not-a-move" };
    if ("mirror" in valid && options.mirror !== undefined && valid.mirror !== options.mirror) {
      return { ok: false, reason: "no-mirror" };
    }
    const lie = lieOf(state);
    if (lie === undefined) return { ok: false, reason: "no-card" };
    return { ok: true, state: { ...state, [CARD]: lieJson(afterMove(lie, valid)) } };
  },

  // A turn of two or three quarters in one move is a fork's option: the search turns a quarter at
  // a time, as the learner taps, so the fewest moves count quarters.
  moves: (_sheet, options, state) => (lieOf(state) === undefined ? [] : tried(options)),
};

/**
 * The card as the goal asks it to lie: as a turn or a mirror lays it; or as the option it names
 * shows it, in each way that shows that picture — none where the goal was read with another
 * option's picture or with none.
 */
export type CardAs =
  { readonly lie: Lie } | { readonly option: string; readonly lies: readonly Lie[] };

/** The eight ways the card may lie. */
const lies: readonly Lie[] = [false, true].flatMap((mirrored) =>
  [0, 1, 2, 3].map((turn) => ({ turn, mirrored })),
);

export const cardAs: Goal<CardAs> = {
  name: "card_as",
  schema: {
    description:
      "The card lies as a turn the way clock hands go, or a mirror at an edge, shows it, or as the two show it one after the other, the mirror first and then the turn; or as the picture of a task's option it names shows it, which stands alone. Beside a task's options, each a picture of the card by the sheet it shows, the option that shows the card so laid is the key; a named option is the key, and a state meets the goal where the card lies as its picture shows, whichever option is chosen. The scene allows the operation card.",
    type: "object",
    properties: {
      turn: {
        description: "Quarter turns clockwise: 1 a quarter, 2 a half, 3 three quarters.",
        type: "integer",
        minimum: 1,
        maximum: 3,
      },
      mirror: edgeSchema("The edge of the card a mirror stands at."),
      option: {
        description:
          "The ID of the option whose picture shows the card as it is to lie, an option of the scene; beside options alone.",
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
    },
    minProperties: 1,
    not: {
      description: "An option named beside a turn or a mirror.",
      properties: { option: { description: "The option named." } },
      required: ["option"],
      minProperties: 2,
    },
    unevaluatedProperties: false,
  },

  read(value, sheet, path, errors, operations, shown) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["turn", "mirror", "option"]);
    const asked = o === undefined ? [] : Object.keys(o);
    if (o !== undefined && (asked.length === 0 || (asked.length > 1 && asked.includes("option")))) {
      errors.push({
        path,
        message: "a turn, a mirror, a mirror and then a turn, or an option alone",
      });
    }
    if (o?.option !== undefined && !(typeof o.option === "string" && isOptionId(o.option))) {
      errors.push({ path: pointer(path, "option"), message: "an option's ID" });
    }
    if (o?.turn !== undefined && ![1, 2, 3].includes(o.turn as number)) {
      errors.push({ path: pointer(path, "turn"), message: "1, 2 or 3 quarter turns" });
    }
    const mirror =
      o?.mirror === undefined
        ? undefined
        : string(o.mirror, pointer(path, "mirror"), errors, edges, `one of ${edges.join(", ")}`);
    if (!operations.has(CARD)) {
      errors.push({ path, message: "the scene allows no operation card, so the card never moves" });
    }
    const stands = (operations.get(CARD) as CardOptions | undefined)?.mirror;
    if (mirror !== undefined && stands !== undefined && mirror !== stands) {
      errors.push({
        path: pointer(path, "mirror"),
        message: `the scene's mirror stands at the ${stands}, and the card is seen in it alone`,
      });
    }
    if (errors.length > before || o === undefined) return undefined;
    if (typeof o.option === "string") {
      // Read with the option it names, it keeps each way the card lies as that picture shows it; a
      // sheet no card shows is refused at the option, by fitsSheet.
      if (shown?.id !== o.option || notOnCard(shown.sheet) !== undefined) {
        return { option: o.option, lies: [] };
      }
      const asShown = picture(shown.sheet, upright);
      const showing = lies.filter(
        (lie) => differences(sheet, picture(sheet, lie), asShown).length === 0,
      );
      if (showing.length === 0) {
        errors.push({
          path: pointer(path, "option"),
          message:
            "the option's picture shows the card in none of the ways it lies, so no state meets the goal",
        });
        return undefined;
      }
      return { option: o.option, lies: showing };
    }
    const seen = mirror === undefined ? upright : afterMove(upright, { mirror: mirror as Edge });
    return { lie: o.turn === undefined ? seen : afterMove(seen, { turn: o.turn as number }) };
  },

  meets(_sheet, goal, state) {
    const lie = lieOf(state);
    const same = (asked: Lie) =>
      lie !== undefined && lie.turn === asked.turn && lie.mirrored === asked.mirrored;
    return "lie" in goal ? same(goal.lie) : goal.lies.some(same);
  },

  alone: (goal) =>
    "option" in goal ? "the goal names a task's option, and the scene gives none" : undefined,

  names: (goal) => ("option" in goal ? goal.option : undefined),

  // A goal that names its option is told by the ID; its picture still tells another option that
  // shows the card as it does, which leaves the scene no one answer.
  fitsSheet(sheet, goal, shown) {
    const not = notOnCard(shown);
    if (not !== undefined) return { refused: not };
    const lie = "lie" in goal ? goal.lie : goal.lies[0];
    if (lie === undefined) return { fits: false, witness: { differs: [] } };
    const differs = differences(sheet, picture(sheet, lie), picture(shown, upright));
    return { fits: differs.length === 0, witness: { differs } };
  },
};
