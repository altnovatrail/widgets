// The kind cells, assembled from a registry of operations and goals: a scene is a sheet, the
// operations it allows with their parameters, and at most one goal. A move names one operation,
// which plays it by its own rules; the kind only reads the sheet and dispatches.
import { map, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  checkRegistry,
  dispatch,
  inRegistryOrder,
  readGoal,
  readPart,
  takeName,
} from "../../cores/registry.js";
import type { Goal, Operation, Registry } from "./operation.js";
import { marksJson, readSheet, type Sheet, type State } from "./sheet.js";

export interface Scene {
  readonly sheet: Sheet;
  /** The operations the scene allows, with their parameters, in the registry's order. */
  readonly operations: readonly { readonly op: Operation; readonly options: unknown }[];
  readonly goal: { readonly goal: Goal; readonly options: unknown } | null;
}

/** A move: one member, named by its operation, holding what the operation's move holds. */
export type Move = { readonly [operation: string]: Json };

/**
 * Throws where the registry could not make a kind: a name given twice, a state member shared, or
 * an operation apart from itself or from one the registry lacks, with no why, or a pair named apart
 * twice, from either side.
 */
function check(registry: Registry): void {
  checkRegistry("cells", registry.version, [...registry.operations, ...registry.goals]);
  const members = new Set(["marks"]);
  const pairs = new Set<string>();
  for (const op of registry.operations) {
    const state = op.schema.state;
    if ((state === undefined) !== (op.start === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps a member of the state and starts it, or neither`,
      );
    }
    if ((state?.beside === undefined) !== (op.startBeside === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps a second member of the state and starts it, or neither`,
      );
    }
    for (const member of [state?.member, state?.beside?.member]) {
      if (member !== undefined) {
        takeName(members, member, "a member of the state");
      }
    }
    for (const other of op.apart ?? []) {
      const pair = [op.name, other.name]
        .sort((a, b) => Number(a > b) - Number(a < b))
        .join(" and ");
      if (other.name === op.name) {
        throw new Error(`the operation ${op.name} names itself apart`);
      }
      if (!registry.operations.some((o) => o.name === other.name)) {
        throw new Error(
          `the operation ${op.name} is apart from ${other.name}, which the kind lacks`,
        );
      }
      if (other.why === "") {
        throw new Error(`the operation ${op.name} says no why it is apart from ${other.name}`);
      }
      if (pairs.has(pair)) {
        throw new Error(`the operations ${pair} are named apart twice`);
      }
      pairs.add(pair);
    }
  }
}

/**
 * The kind cells with the operations and goals of the registry and the given limits of states and
 * of work, none of work where none is given.
 * Throws where the registry repeats a name or a member of the state, or names operations apart
 * that it cannot: itself, one it lacks, with no why, or a pair twice.
 */
export function cellsKind(
  registry: Registry,
  limit: number,
  workLimit: number = Number.MAX_SAFE_INTEGER,
): Kind<Scene, State, Move> {
  check(registry);
  const operations = new Map(registry.operations.map((op) => [op.name, op]));
  const goals = new Map(registry.goals.map((goal) => [goal.name, goal]));

  return {
    limit,
    workLimit,
    read(input: unknown): Read<Scene> {
      const errors: SceneError[] = [];
      const o = object(input, "", errors, ["sheet", "operations"], ["goal"]);
      if (o === undefined) {
        return { ok: false, errors };
      }
      const sheet = readSheet(o.sheet, "/sheet", errors);

      const chosen = new Map<string, unknown>();
      // The scene's operations the kind has, those whose parameters fail too, so that a goal which
      // needs one of them adds no second error to the operation's own. Where the operations are no
      // map, which ones the scene meant is unknown: the goal reads them as all the kind's, and the
      // map's own error stands alone.
      const allowed = map(o.operations, "/operations", errors);
      const allows = new Map<string, unknown>(
        allowed === undefined ? [...operations.keys()].map((named) => [named, undefined]) : [],
      );
      for (const [named, value] of Object.entries(allowed ?? {})) {
        const at = pointer("/operations", named);
        const op = operations.get(named);
        if (op === undefined) {
          errors.push({ path: at, message: "no operation of the kind has this name" });
          continue;
        }
        allows.set(named, undefined);
        for (const other of op.apart ?? []) {
          if (Object.hasOwn(allowed ?? {}, other.name)) {
            errors.push({
              path: at,
              message: `the scene allows ${other.name} beside ${named}: ${other.why}`,
            });
          }
        }
        if (sheet !== undefined) {
          const read = readPart((v, p, e) => op.read(v, sheet, p, e), value, at, errors);
          if (read !== undefined) {
            chosen.set(named, read.options);
            allows.set(named, read.options);
          }
        }
      }

      const goal: Scene["goal"] = readGoal(
        o.goal,
        goals,
        errors,
        sheet === undefined
          ? undefined
          : (found: Goal, v, p, e) => found.read(v, sheet, p, e, allows),
      );

      if (errors.length > 0 || sheet === undefined) {
        return { ok: false, errors };
      }
      return {
        ok: true,
        scene: {
          sheet,
          operations: inRegistryOrder(registry.operations, chosen),
          goal,
        },
      };
    },

    start(scene: Scene): State {
      // The scene's own marks are copied: the states share their marks with one another alone.
      const marks = new Map([...scene.sheet.marks].map(([cell, mark]) => [cell, { ...mark }]));
      const state: Record<string, Json> = { marks: marksJson(scene.sheet, marks) };
      for (const { op, options } of scene.operations) {
        if (op.schema.state !== undefined && op.start !== undefined) {
          state[op.schema.state.member] = op.start(scene.sheet, options);
        }
        const beside = op.schema.state?.beside;
        const second = beside === undefined ? undefined : op.startBeside?.(scene.sheet, options);
        if (beside !== undefined && second !== undefined) {
          state[beside.member] = second;
        }
      }
      return state;
    },

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      return dispatch(scene.operations, operations, move, (op, options, held) =>
        op.play(scene.sheet, options, state, held),
      );
    },

    moves(scene: Scene, state: State): readonly Move[] {
      return scene.operations.flatMap(({ op, options }) =>
        op.moves(scene.sheet, options, state).map((move): Move => ({ [op.name]: move })),
      );
    },

    leastMoves: (scene: Scene, state: State) =>
      scene.operations.reduce(
        (sum, { op, options }) => sum + (op.leastMoves?.(scene.sheet, options, state) ?? 0),
        0,
      ),

    implied: (scene: Scene, state: State) =>
      scene.operations.reduce(
        (sum, { op, options }) => sum + (op.implied?.(scene.sheet, options, state) ?? 0),
        0,
      ),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State) =>
      scene.goal?.goal.meets(scene.sheet, scene.goal.options, state) ?? false,

    asks: (scene: Scene): Ask<State> =>
      scene.goal?.goal.asks?.(scene.sheet, scene.goal.options) ?? { key: "fewest" },
  };
}
