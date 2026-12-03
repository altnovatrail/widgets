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
import { integer, type Members, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation } from "./operation.js";
import { cellAt, cellName, maxSide, readCell, type Sheet, type State } from "./sheet.js";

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
}

/** Whether a piece has made an even or an odd count of moves. */
export type Parity = "even" | "odd";

const parities: readonly Parity[] = ["even", "odd"];

/** A piece's parameters: the cell it starts on, and whether the state keeps its moves' parity. */
export interface Start {
  readonly cell: number;
  readonly parity: boolean;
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
  return cell;
}

/**
 * The cell a state puts the piece on, or undefined where its member is no cell of the sheet, or a
 * hole: a state reported from outside the kind may hold one, and then the piece stands nowhere.
 */
function where(sheet: Sheet, state: State, member: string): number | undefined {
  const value = state[member];
  const cell = typeof value === "string" ? cellAt(sheet, value) : undefined;
  return cell === undefined || sheet.holes.has(cell) ? undefined : cell;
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
 * "no-parity"; a hole, "hole"; the piece's own cell, "not-its-move"; or by the piece's own rules.
 */
export function piece(kind: Piece): PieceParts {
  const member = `${kind.name}_at`;
  const parityMember = `${kind.name}_parity`;

  const operation: Operation<Start> = {
    name: kind.name,
    schema: {
      options: {
        description: kind.description,
        type: "object",
        properties: {
          cell: cellProperty("The cell the piece stands on at the scene's start, not a hole."),
          parity: {
            description: `Whether the state keeps, as ${parityMember}, whether the piece has made an even or an odd count of moves; false where left out.`,
            type: "boolean",
          },
        },
        required: ["cell"],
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
      },
    },

    read(value, sheet, path, errors) {
      const before = errors.length;
      const o = object(value, path, errors, ["cell"], ["parity"]);
      if (o === undefined) {
        return undefined;
      }
      const cell = readPlace(o, sheet, path, errors);
      if (o.parity !== undefined && typeof o.parity !== "boolean") {
        errors.push({ path: pointer(path, "parity"), message: "true or false" });
      }
      return errors.length > before || cell === undefined
        ? undefined
        : { cell, parity: o.parity === true };
    },

    start: (sheet: Sheet, options: Start): Json => cellName(sheet, options.cell),

    startBeside: (_sheet: Sheet, options: Start): Json | undefined =>
      options.parity ? "even" : undefined,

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
      const reason = to === from ? "not-its-move" : kind.refusal(sheet, from, to);
      if (reason !== undefined) {
        return refuse(reason);
      }
      const moved = { ...state, [member]: cellName(sheet, to) };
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
      for (let to = 0; to < sheet.rows * sheet.cols; to++) {
        if (to !== from && !sheet.holes.has(to) && kind.refusal(sheet, from, to) === undefined) {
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
        cell: cellProperty("The cell, not a hole."),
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

  // The fewest moves from the start to each cell, by the piece's own rules; -1 where it never goes.
  const fewest = (sheet: Sheet, start: number): number[] => {
    const moves = new Array<number>(sheet.rows * sheet.cols).fill(-1);
    moves[start] = 0;
    for (let layer = [start], n = 1; layer.length > 0; n++) {
      const next: number[] = [];
      for (const from of layer) {
        for (let to = 0; to < moves.length; to++) {
          if (
            moves[to] === -1 &&
            !sheet.holes.has(to) &&
            kind.refusal(sheet, from, to) === undefined
          ) {
            moves[to] = n;
            next.push(to);
          }
        }
      }
      layer = next;
    }
    return moves;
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
      if (errors.length > before || least === undefined || most === undefined) {
        return undefined;
      }
      const moves = start === undefined ? [] : fewest(sheet, start.cell);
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

  return { operation, goal, reach };
}
