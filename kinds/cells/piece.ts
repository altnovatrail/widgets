// A piece on the sheet: one piece of the operation's kind, standing on a cell, which a move takes to
// another cell by the piece's own way of moving. Each kind of piece is an operation of its own,
// with its own member of the state, "<name>_at", and its own goal, "<name>_on", so a new kind of
// piece is a new operation and leaves the others as they were. Two pieces of a scene know nothing
// of each other: they may stand on one cell, and neither stops the other.
import { integer, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation } from "./operation.js";
import { cellAt, cellName, maxSide, readCell, type Sheet, type State } from "./sheet.js";

export interface Piece {
  /** The operation's name, and the prefix of its member of the state and of its goal. */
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

/**
 * A kind of piece as the registry takes it: its operation, its goal of standing on a cell, and its
 * goal of the cells it reaches, which a count asks.
 */
export interface PieceParts {
  /** Its parameters are the cell the piece starts on, by its index. */
  readonly operation: Operation<number>;
  /** Its parameters are the cell the piece is to stand on, by its index. */
  readonly goal: Goal<number>;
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

/** The parameters {"cell": <cell>}: a cell of the sheet, no hole, or undefined with its errors. */
function readPlace(
  value: unknown,
  sheet: Sheet,
  path: string,
  errors: SceneError[],
): number | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["cell"]);
  if (o === undefined) {
    return undefined;
  }
  const at = pointer(path, "cell");
  const cell = readCell(sheet, o.cell, at, errors);
  if (cell !== undefined && sheet.holes.has(cell)) {
    errors.push({ path: at, message: "a hole: no piece stands on it" });
  }
  return errors.length > before ? undefined : cell;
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

const place = (description: string) => ({
  description,
  type: "object",
  properties: { cell: { description: "The cell, not a hole.", $ref: "#/$defs/cell" } },
  required: ["cell"],
  unevaluatedProperties: false,
});

/**
 * The operation and the goal of a kind of piece. A move names the cell the piece goes to, and is
 * refused where that is no cell of the sheet, "no-cell"; where the state puts the piece on none,
 * "no-piece"; a hole, "hole"; the piece's own cell, "not-its-move"; or by the piece's own rules.
 */
export function piece(kind: Piece): PieceParts {
  const member = `${kind.name}_at`;

  const operation: Operation<number> = {
    name: kind.name,
    schema: {
      options: {
        ...place(kind.description),
        properties: {
          cell: {
            description: "The cell the piece stands on at the scene's start, not a hole.",
            $ref: "#/$defs/cell",
          },
        },
      },
      move: {
        description: "A move of the piece to another cell.",
        type: "object",
        properties: { to: { description: "The cell the piece goes to.", $ref: "#/$defs/cell" } },
        required: ["to"],
        unevaluatedProperties: false,
      },
      state: {
        member,
        schema: { description: `The cell the piece ${kind.name} stands on.`, $ref: "#/$defs/cell" },
      },
    },

    read: readPlace,

    start: (sheet: Sheet, cell: number): Json => cellName(sheet, cell),

    play(sheet: Sheet, _start: number, state: State, move: Json): Played<State> {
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
      if (sheet.holes.has(to)) {
        return refuse("hole");
      }
      const reason = to === from ? "not-its-move" : kind.refusal(sheet, from, to);
      return reason === undefined
        ? { ok: true, state: { ...state, [member]: cellName(sheet, to) } }
        : refuse(reason);
    },

    moves(sheet: Sheet, _start: number, state: State) {
      const from = where(sheet, state, member);
      const moves: Json[] = [];
      for (let to = 0; from !== undefined && to < sheet.rows * sheet.cols; to++) {
        if (to !== from && !sheet.holes.has(to) && kind.refusal(sheet, from, to) === undefined) {
          moves.push({ to: cellName(sheet, to) });
        }
      }
      return moves;
    },
  };

  const goal: Goal<number> = {
    name: `${kind.name}_on`,
    schema: place(
      `The piece ${kind.name} stands on the cell; the scene allows the operation ${kind.name}, which keeps the piece.`,
    ),
    read(value, sheet, path, errors, operations) {
      const cell = readPlace(value, sheet, path, errors);
      if (!operations.has(kind.name)) {
        errors.push({
          path,
          message: `the scene allows no operation ${kind.name}, so no piece stands on any cell`,
        });
        return undefined;
      }
      return cell;
    },
    meets: (sheet: Sheet, cell: number, state: State) => where(sheet, state, member) === cell,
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
      description: `The piece ${kind.name} stands on a cell whose fewest moves from the cell it starts on are at least least and at most most; the key counts those cells. The scene allows the operation ${kind.name} alone, so that its states are the piece's cells.`,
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
      const start = operations.get(kind.name);
      // Where the piece's own parameters, or another operation's, do not read, the scene is refused
      // for them alone.
      const others = [...operations]
        .filter(([named, options]) => named !== kind.name && options !== undefined)
        .map(([named]) => named);
      if (typeof start === "number" && others.length > 0) {
        errors.push({
          path,
          message: `the scene allows ${others.join(", ")} beside ${kind.name}: a count of the cells reached counts the piece's states alone`,
        });
      }
      if (errors.length > before || least === undefined || most === undefined) {
        return undefined;
      }
      const moves = typeof start === "number" ? fewest(sheet, start) : [];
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
