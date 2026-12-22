// A piece on the sheet: one piece of the operation's kind, standing on a cell, which a move takes to
// another cell by the piece's own way of moving. Each kind of piece is an operation of its own,
// with its own member of the state, "<name>_at", and its own goal, "<name>_on", so a new kind of
// piece is a new operation and leaves the others as they were. Two pieces of a scene know nothing
// of each other: they may stand on one cell, and neither stops the other.
//
// Where the scene asks for it, the state keeps beside the cell whether the piece has made an even
// or an odd count of moves, "<name>_parity", so that a goal may ask for a cell after a count of one
// parity: on a graph whose states are the cells alone, a cell reached after an odd count is the
// same state as after an even one, and no key could say the one is never reached.
//
// A piece that leaves a trail, where the scene asks for it, keeps the cells it has stood on in
// order, "<name>_trail", the start first: a move onto the cell before the last takes the last step
// back, and one onto another cell of the trail is refused, so the trail never crosses itself, a
// slip is mended by a step back, and the states are no more than the board's ways that do not
// cross. On a larger board those ways are too many to list, so a scene may bound the trail, "most"
// steps: a step past them is refused, and the states are the ways no longer than that.
import { integer, type Members, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation } from "./operation.js";
import { thingKey } from "./position.js";
import { cellAt, cellName, isStone, maxSide, readCell, type Sheet, type State } from "./sheet.js";
import { type CellThing, figureSchema, readFigure, thingIn, thingPart } from "./things.js";

export interface Piece {
  /** The operation's name, and the prefix of its members of the state and of its goals. */
  readonly name: string;
  /** What the piece is and how it moves, as the schema of its parameters says it. */
  readonly description: string;
  /**
   * Why the piece cannot go from one cell to the other in one move, as its rules' short code, or
   * undefined where it can. Both are cells of the sheet, the other neither a hole nor the cell the
   * piece stands on: the piece's own rules are only its way of moving.
   */
  refusal(sheet: Sheet, from: number, to: number): string | undefined;
  /**
   * Whether the piece's parameters take how it looks, "figure": the walker of a task, a hedgehog
   * or a penguin, drawn as its picture where another piece is a disc with its glyph, which says
   * how it moves.
   */
  readonly pictured?: true;
  /** Whether a scene seen flat may allow the piece, as an operation says of itself. */
  readonly flat?: true;
  /** Whether the piece's parameters take "trail", a walker's way kept in the state. */
  readonly trail?: true;
}

/** Whether a piece has made an even or an odd count of moves. */
export type Parity = "even" | "odd";

const parities: readonly Parity[] = ["even", "odd"];

/**
 * A piece's parameters: the cell it starts on, whether the state keeps its moves' parity, and how
 * it looks where the scene says. No rule reads the look: it is the drawing's.
 */
export interface Start {
  readonly cell: number;
  readonly parity: boolean;
  readonly figure?: CellThing;
  /** Whether the state keeps the trail, the cells the piece has stood on. */
  readonly trail?: true;
  /** The most steps the trail holds, where the scene bounds it. */
  readonly most?: number;
}

/** A goal of standing on a cell, by its index, after a count of moves of a parity where it names one. */
export interface On {
  readonly cell: number;
  readonly after?: Parity;
}

/**
 * A kind of piece as the registry takes it: its operation, its goal of standing on a cell, and its
 * goal of the cells it reaches, which a count asks.
 */
export interface PieceParts {
  readonly operation: Operation<Start>;
  readonly goal: Goal<On>;
  /** Its parameters are read into the cells it reaches within the moves they give. */
  readonly reach: Goal<Reach>;
  /**
   * Its goal of the one thing it can reach, as a maze's "which toy can the dog get to?": the step's
   * enters the registry, another piece's with a task that asks it.
   */
  readonly thing: Goal<{ readonly reached?: Reached }>;
}

/** The cells a piece reaches from its start within the moves a goal gives, by their indices. */
export interface Reach {
  readonly cells: ReadonlySet<number>;
}

/** The most moves a reach names: no piece needs more to reach a cell of the largest sheet. */
const mostMoves = maxSide * maxSide;

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** The most steps a scene bounds a trail by: its ways past it are more than a search lists. */
const mostTrail = 64;

/**
 * The most steps of the trail that parameters give, or undefined where they give none or one that
 * does not read, its error added: it stands beside a trail alone.
 */
function readMost(o: Members, path: string, errors: SceneError[]): number | undefined {
  if (o.most === undefined) return undefined;
  const at = pointer(path, "most");
  const most = integer(o.most, at, errors, 1, mostTrail);
  if (o.trail === true) return most;
  errors.push({ path: at, message: "the most steps of a trail, beside no trail" });
  return undefined;
}

/** The member "cell" of parameters: a cell of the sheet, no hole, or undefined with its errors. */
function readPlace(
  o: Members,
  sheet: Sheet,
  path: string,
  errors: SceneError[],
): number | undefined {
  const at = pointer(path, "cell");
  const cell = readCell(sheet, o.cell, at, errors);
  if (cell !== undefined && sheet.holes.has(cell)) {
    errors.push({ path: at, message: "a hole: no piece stands on it" });
    return undefined;
  }
  if (cell !== undefined && isStone(sheet, cell)) {
    errors.push({ path: at, message: "a stone: no piece stands on it" });
    return undefined;
  }
  return cell;
}

/**
 * The cell a state puts the piece on, or undefined where its member is no cell of the sheet, a
 * hole or a stone: a state reported from outside the kind may hold one, and then the piece stands
 * nowhere.
 */
function where(sheet: Sheet, state: State, member: string): number | undefined {
  const value = state[member];
  const cell = typeof value === "string" ? cellAt(sheet, value) : undefined;
  return cell === undefined || !open(sheet, cell) ? undefined : cell;
}

/** Whether a piece may stand on a cell of the sheet: neither a hole nor a stone. */
const open = (sheet: Sheet, cell: number): boolean =>
  !sheet.holes.has(cell) && !isStone(sheet, cell);

/**
 * The trail a state keeps, the cells by index from the first, or undefined where its member is no
 * list of open cells, each once, that ends on the cell the piece stands on.
 */
function trailOf(sheet: Sheet, state: State, member: string, on: number): number[] | undefined {
  const value = state[member];
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const cells = value.map((name) => (typeof name === "string" ? cellAt(sheet, name) : undefined));
  const clear = cells.every((cell) => cell !== undefined && !sheet.holes.has(cell));
  return clear && new Set(cells).size === cells.length && cells[cells.length - 1] === on
    ? (cells as number[])
    : undefined;
}

/** The parity a state keeps, or undefined where its member is neither. */
function parityOf(state: State, member: string): Parity | undefined {
  const value = state[member];
  return value === "even" || value === "odd" ? value : undefined;
}

const cellProperty = (description: string) => ({ description, $ref: "#/$defs/cell" });

/**
 * The operation and the goal of a kind of piece. A move names the cell the piece goes to, and is
 * refused where that is no cell of the sheet, "no-cell"; where the state puts the piece on none,
 * "no-piece"; where the scene asks for the parity of its moves and the state keeps none,
 * "no-parity"; a hole, "hole"; a stone, "stone"; the piece's own cell, "not-its-move"; by the
 * piece's own rules; where the scene asks for a trail and the state keeps none that ends on the
 * piece, "no-trail"; a cell of the trail but the one before the last, "on-trail"; or, where the
 * scene bounds the trail, a cell past its most steps, "trail-end".
 */
export function piece(kind: Piece): PieceParts {
  const member = `${kind.name}_at`;
  const parityMember = `${kind.name}_parity`;
  const trailMember = `${kind.name}_trail`;
  const optional = [
    "parity",
    ...(kind.pictured === true ? ["figure"] : []),
    ...(kind.trail === true ? ["trail", "most"] : []),
  ];

  const operation: Operation<Start> = {
    name: kind.name,
    schema: {
      options: {
        description: kind.description,
        type: "object",
        properties: {
          cell: cellProperty(
            "The cell the piece stands on at the scene's start, neither a hole nor a stone.",
          ),
          ...(kind.pictured === true
            ? {
                figure: figureSchema(
                  "How the piece looks, a thing's look that faces no way; where left out, a disc with the piece's glyph.",
                ),
              }
            : {}),
          parity: {
            description: `Whether the state keeps, as ${parityMember}, whether the piece has made an even or an odd count of moves; false where left out.`,
            type: "boolean",
          },
          ...(kind.trail === true
            ? {
                trail: {
                  description: `Whether the state keeps, as ${trailMember}, the cells the piece has stood on in order, the start first: a move onto the cell before the last takes the last step back, one onto another cell of the trail is refused, on-trail. False where left out.`,
                  type: "boolean",
                },
                most: {
                  description:
                    "The most steps the trail holds, only beside a trail: a move that would make it longer is refused, trail-end, so that the ways of a large board stay few enough to list. Any number where left out.",
                  type: "integer",
                  minimum: 1,
                  maximum: mostTrail,
                },
              }
            : {}),
        },
        required: ["cell"],
        ...(kind.trail === true
          ? {
              if: {
                properties: { most: { description: "A trail the scene bounds." } },
                required: ["most"],
              },
              // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
              then: {
                properties: { trail: { description: "The trail it bounds.", const: true } },
                required: ["trail"],
              },
            }
          : {}),
        unevaluatedProperties: false,
      },
      move: {
        description: "A move of the piece to another cell.",
        type: "object",
        properties: { to: cellProperty("The cell the piece goes to.") },
        required: ["to"],
        unevaluatedProperties: false,
      },
      state: {
        member,
        schema: cellProperty(`The cell the piece ${kind.name} stands on.`),
        beside: {
          member: parityMember,
          schema: {
            description: `Whether the piece ${kind.name} has made an even or an odd count of moves; only where the scene's parameters of the piece ask for it.`,
            type: "string",
            enum: [...parities],
          },
        },
        ...(kind.trail === true
          ? {
              more: [
                {
                  member: trailMember,
                  schema: {
                    description: `The cells the piece ${kind.name} has stood on, in order, the start first and the cell it stands on last; only where the scene's parameters of the piece ask for it.`,
                    type: "array",
                    items: { description: "A cell of the trail.", $ref: "#/$defs/cell" },
                    minItems: 1,
                  },
                },
              ],
            }
          : {}),
      },
    },

    ...(kind.flat === true ? { flat: true as const } : {}),

    read(value, sheet, path, errors) {
      const before = errors.length;
      const o = object(value, path, errors, ["cell"], optional);
      if (o === undefined) {
        return undefined;
      }
      const cell = readPlace(o, sheet, path, errors);
      const figure =
        kind.pictured === true && Object.hasOwn(o, "figure")
          ? readFigure(o.figure, pointer(path, "figure"), errors)
          : undefined;
      for (const flag of ["parity", "trail"]) {
        if (o[flag] !== undefined && typeof o[flag] !== "boolean") {
          errors.push({ path: pointer(path, flag), message: "true or false" });
        }
      }
      const most = kind.trail === true ? readMost(o, path, errors) : undefined;
      return errors.length > before || cell === undefined
        ? undefined
        : {
            cell,
            parity: o.parity === true,
            ...(figure === undefined ? {} : { figure }),
            ...(o.trail === true ? { trail: true as const } : {}),
            ...(most === undefined ? {} : { most }),
          };
    },

    start: (sheet: Sheet, options: Start): Json => cellName(sheet, options.cell),

    startBeside: (_sheet: Sheet, options: Start): Json | undefined =>
      options.parity ? "even" : undefined,

    ...(kind.trail === true
      ? {
          startMore: (sheet: Sheet, options: Start): Readonly<Record<string, Json>> =>
            options.trail === true ? { [trailMember]: [cellName(sheet, options.cell)] } : {},
        }
      : {}),

    play(sheet: Sheet, options: Start, state: State, move: Json): Played<State> {
      const errors: SceneError[] = [];
      const o = object(move, "", errors, ["to"]);
      const to = o === undefined ? undefined : readCell(sheet, o.to, "/to", errors);
      // A member besides the cell is no move of a piece: object() names it and still gives the rest.
      if (to === undefined || errors.length > 0) {
        return refuse("no-cell");
      }
      const from = where(sheet, state, member);
      if (from === undefined) {
        return refuse("no-piece");
      }
      const parity = parityOf(state, parityMember);
      if (options.parity && parity === undefined) {
        return refuse("no-parity");
      }
      if (sheet.holes.has(to)) {
        return refuse("hole");
      }
      if (isStone(sheet, to)) {
        return refuse("stone");
      }
      const reason = to === from ? "not-its-move" : kind.refusal(sheet, from, to);
      if (reason !== undefined) {
        return refuse(reason);
      }
      const trail = options.trail === true ? trailOf(sheet, state, trailMember, from) : undefined;
      if (options.trail === true && trail === undefined) {
        return refuse("no-trail");
      }
      // A step onto the cell before the last takes the last step back; onto another, it crosses.
      const back = trail !== undefined && trail[trail.length - 2] === to;
      if (trail !== undefined && !back && trail.includes(to)) {
        return refuse("on-trail");
      }
      if (trail !== undefined && !back && trail.length > (options.most ?? Infinity)) {
        return refuse("trail-end");
      }
      const moved = {
        ...state,
        [member]: cellName(sheet, to),
        ...(trail === undefined
          ? {}
          : {
              [trailMember]: (back ? trail.slice(0, -1) : [...trail, to]).map((cell) =>
                cellName(sheet, cell),
              ),
            }),
      };
      return {
        ok: true,
        state: options.parity
          ? { ...moved, [parityMember]: parity === "even" ? "odd" : "even" }
          : moved,
      };
    },

    moves(sheet: Sheet, options: Start, state: State) {
      const from = where(sheet, state, member);
      const moves: Json[] = [];
      if (from === undefined || (options.parity && parityOf(state, parityMember) === undefined)) {
        return moves;
      }
      const trail = options.trail === true ? trailOf(sheet, state, trailMember, from) : undefined;
      if (options.trail === true && trail === undefined) return moves;
      // Of the trail, only the cell before the last, a step back: alone where the trail is full.
      const crossed = new Set(trail?.slice(0, -2));
      const full = trail !== undefined && trail.length > (options.most ?? Infinity);
      if (full) return [{ to: cellName(sheet, trail[trail.length - 2] as number) }];
      for (let to = 0; to < sheet.rows * sheet.cols; to++) {
        if (
          to !== from &&
          !crossed.has(to) &&
          open(sheet, to) &&
          kind.refusal(sheet, from, to) === undefined
        ) {
          moves.push({ to: cellName(sheet, to) });
        }
      }
      return moves;
    },
  };

  const goal: Goal<On> = {
    name: `${kind.name}_on`,
    schema: {
      description: `The piece ${kind.name} stands on the cell, after a count of moves of the parity given where one is; the scene allows the operation ${kind.name}, which keeps the piece.`,
      type: "object",
      properties: {
        cell: cellProperty("The cell, neither a hole nor a stone."),
        after: {
          description: `Whether the piece has made an even or an odd count of moves; the operation ${kind.name} of the scene then keeps their parity.`,
          type: "string",
          enum: [...parities],
        },
      },
      required: ["cell"],
      unevaluatedProperties: false,
    },
    read(value, sheet, path, errors, operations) {
      const before = errors.length;
      const o = object(value, path, errors, ["cell"], ["after"]);
      const cell = o === undefined ? undefined : readPlace(o, sheet, path, errors);
      const after =
        o?.after === undefined
          ? undefined
          : (string(o.after, pointer(path, "after"), errors, parities, "even or odd") as
              | Parity
              | undefined);
      if (!operations.has(kind.name)) {
        errors.push({
          path,
          message: `the scene allows no operation ${kind.name}, so no piece stands on any cell`,
        });
        return undefined;
      }
      // Where the piece's own parameters do not read, the scene is refused for them alone.
      const start = operations.get(kind.name) as Start | undefined;
      // An after that is no parity has its own error, which a parity of the piece would not mend.
      if (after !== undefined && start !== undefined && !start.parity) {
        errors.push({
          path: pointer(path, "after"),
          message: `the operation ${kind.name} keeps no parity of the piece's moves: give it "parity": true`,
        });
      }
      if (errors.length > before || cell === undefined) {
        return undefined;
      }
      return after === undefined ? { cell } : { cell, after };
    },
    meets: (sheet: Sheet, on: On, state: State) =>
      where(sheet, state, member) === on.cell &&
      (on.after === undefined || parityOf(state, parityMember) === on.after),
  };

  // The fewest moves from the start to each cell, by the piece's own rules, -1 where it never goes,
  // and the cell each was first reached from, layer by layer in reading order.
  const fewest = (sheet: Sheet, start: number): { moves: number[]; from: number[] } => {
    const moves = new Array<number>(sheet.rows * sheet.cols).fill(-1);
    const before = new Array<number>(moves.length).fill(-1);
    moves[start] = 0;
    for (let layer = [start], n = 1; layer.length > 0; n++) {
      const next: number[] = [];
      for (const from of layer) {
        for (let to = 0; to < moves.length; to++) {
          if (moves[to] === -1 && open(sheet, to) && kind.refusal(sheet, from, to) === undefined) {
            moves[to] = n;
            before[to] = from;
            next.push(to);
          }
        }
      }
      layer = next;
    }
    return { moves, from: before };
  };

  const moveCount = (description: string) => ({
    description,
    type: "integer",
    minimum: 0,
    maximum: mostMoves,
  });

  const reach: Goal<Reach> = {
    name: `${kind.name}_reach`,
    schema: {
      description: `The piece ${kind.name} stands on a cell whose fewest moves from the cell it starts on are at least least and at most most; the key counts those cells. The scene allows the operation ${kind.name} alone, keeping no parity of its moves, so that its states are the piece's cells.`,
      type: "object",
      properties: {
        least: moveCount(
          "The fewest moves to a cell counted, 0 by default: the cell it starts on.",
        ),
        most: moveCount("The most moves to a cell counted; any number by default."),
      },
      unevaluatedProperties: false,
    },
    read(value, sheet, path, errors, operations) {
      const before = errors.length;
      const o = object(value, path, errors, [], ["least", "most"]);
      const least =
        o?.least === undefined ? 0 : integer(o.least, pointer(path, "least"), errors, 0, mostMoves);
      const most =
        o?.most === undefined
          ? mostMoves
          : integer(o.most, pointer(path, "most"), errors, 0, mostMoves);
      if (least !== undefined && most !== undefined && least > most) {
        errors.push({ path: pointer(path, "least"), message: "no more than the most moves" });
      }
      if (!operations.has(kind.name)) {
        errors.push({
          path,
          message: `the scene allows no operation ${kind.name}, so no piece reaches any cell`,
        });
      }
      const start = operations.get(kind.name) as Start | undefined;
      // Where the piece's own parameters, or another operation's, do not read, the scene is refused
      // for them alone.
      const others = [...operations]
        .filter(([named, options]) => named !== kind.name && options !== undefined)
        .map(([named]) => named);
      if (start !== undefined && others.length > 0) {
        errors.push({
          path,
          message: `the scene allows ${others.join(", ")} beside ${kind.name}: a count of the cells reached counts the piece's states alone`,
        });
      }
      // A cell reached after counts of both parities would be two states, and counted twice.
      if (start?.parity === true) {
        errors.push({
          path,
          message: `the operation ${kind.name} keeps the parity of its moves: a count of the cells reached counts the piece's cells alone`,
        });
      }
      if (start?.trail === true) {
        errors.push({
          path,
          message: `the operation ${kind.name} keeps the piece's trail: a count of the cells reached counts the piece's cells alone`,
        });
      }
      if (errors.length > before || least === undefined || most === undefined) {
        return undefined;
      }
      const moves = start === undefined ? [] : fewest(sheet, start.cell).moves;
      const cells = new Set<number>();
      moves.forEach((n, cell) => {
        if (n >= least && n <= most) cells.add(cell);
      });
      return { cells };
    },
    meets(sheet: Sheet, goal: Reach, state: State) {
      const cell = where(sheet, state, member);
      return cell !== undefined && goal.cells.has(cell);
    },
    asks: () => ({ key: "count" }),
  };

  const thing: Goal<{ readonly reached?: Reached }> = {
    name: `${kind.name}_reach_thing`,
    schema: {
      description: `The piece ${kind.name} stands on a cell that holds the one thing it can reach from the cell it starts on, by its own rules; the key is the thing's part, thing-<id>, read off the scene. The scene allows the operation ${kind.name}, and the cells it reaches, but the one it starts on, hold one thing, on one cell or more.`,
      type: "object",
      unevaluatedProperties: false,
    },
    key: thingKey,
    read(value, sheet, path, errors, operations) {
      const before = errors.length;
      object(value, path, errors, []);
      if (!operations.has(kind.name)) {
        errors.push({
          path,
          message: `the scene allows no operation ${kind.name}, so no piece reaches any thing`,
        });
      }
      const start = operations.get(kind.name) as Start | undefined;
      // Where the piece's own parameters do not read, the scene is refused for them alone.
      if (errors.length > before) return undefined;
      if (start === undefined) return {};
      const { moves, from } = fewest(sheet, start.cell);
      const most = start.most ?? Infinity;
      // Each thing reached by the cell of the fewest moves that holds it, the first in reading order;
      // one farther than a bounded trail goes is never reached.
      const reached = new Map<string, number>();
      moves.forEach((n, cell) => {
        const id = n > most ? undefined : thingIn(sheet, cell);
        const best = id === undefined ? undefined : reached.get(id);
        if (n > 0 && id !== undefined && (best === undefined || n < (moves[best] as number))) {
          reached.set(id, cell);
        }
      });
      const [found, ...more] = reached;
      if (found === undefined || more.length > 0) {
        errors.push({
          path,
          message:
            found === undefined
              ? `the piece ${kind.name} reaches no cell that holds a thing${start.most === undefined ? "" : ` in the ${start.most} steps of its trail`}, so the goal has no answer`
              : `the piece ${kind.name} reaches ${[...reached.keys()].join(", ")}: the answer is one thing`,
        });
        return undefined;
      }
      const [id, at] = found;
      const way: number[] = [];
      for (let cell = from[at] as number; cell !== -1; cell = from[cell] as number)
        way.unshift(cell);
      return { reached: { id, at, way } };
    },
    meets(sheet: Sheet, { reached }: { readonly reached?: Reached }, state: State) {
      const cell = where(sheet, state, member);
      return cell !== undefined && reached !== undefined && thingIn(sheet, cell) === reached.id;
    },
    // A scene whose piece fails is refused, so the core never asks it with nothing reached.
    asks: (sheet: Sheet, { reached }: { readonly reached?: Reached }) =>
      reached === undefined
        ? { key: "fewest" }
        : {
            key: "parts",
            parts: [thingPart(reached.id)],
            witness: {
              at: cellName(sheet, reached.at),
              way: reached.way.map((cell) => cellName(sheet, cell)),
            },
          },
  };

  return { operation, goal, reach, thing };
}

/**
 * The one thing a piece reaches, by its ID, the cell it first reaches it on and the cells of the
 * fewest moves on the way there, the start first, by their indices.
 */
export interface Reached {
  readonly id: string;
  readonly at: number;
  readonly way: readonly number[];
}
