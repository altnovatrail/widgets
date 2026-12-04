// The kind cells, assembled from a registry of operations and goals: a scene is a sheet, the
// operations it allows with their parameters, and at most one goal. A move names one operation,
// which plays it by its own rules; the kind only reads the sheet and dispatches.
import { isObject, map, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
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

const version = /^[1-9][0-9]*\.(0|[1-9][0-9]*)$/;
const name = /^[a-z][a-z0-9_]*$/;

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** Throws where the registry could not make a kind: a name given twice, or a state member shared. */
function check(registry: Registry): void {
  if (!version.test(registry.version)) {
    throw new Error(`the version of cells is "major.minor": ${registry.version}`);
  }
  const names = new Set<string>();
  for (const part of [...registry.operations, ...registry.goals]) {
    if (!name.test(part.name) || names.has(part.name)) {
      throw new Error(`an operation's or a goal's name is new and in snake_case: ${part.name}`);
    }
    names.add(part.name);
  }
  const members = new Set(["marks"]);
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
      if (member !== undefined && (!name.test(member) || members.has(member))) {
        throw new Error(`a member of the state is new and in snake_case: ${member}`);
      }
      if (member !== undefined) {
        members.add(member);
      }
    }
  }
}

/**
 * The kind cells with the operations and goals of the registry and the given limits of states and
 * of work, none of work where none is given.
 * Throws where the registry repeats a name or a member of the state.
 */
export function cellsKind(
  registry: Registry,
  limit: number,
  workLimit: number = Number.MAX_SAFE_INTEGER,
): Kind<Scene, State, Move> {
  check(registry);
  const operations = new Map(registry.operations.map((op) => [op.name, op]));
  const goals = new Map(registry.goals.map((goal) => [goal.name, goal]));

  // Reads one operation's or goal's parameters; the result undefined is an error, named or not.
  const part = <T>(
    read: (value: unknown, sheet: Sheet, path: string, errors: SceneError[]) => T | undefined,
    value: unknown,
    sheet: Sheet,
    path: string,
    errors: SceneError[],
  ): { readonly options: T } | undefined => {
    const before = errors.length;
    const options = read(value, sheet, path, errors);
    if (options === undefined && errors.length === before) {
      errors.push({ path, message: "parameters the kind cannot read" });
    }
    return options === undefined ? undefined : { options };
  };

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
        if (sheet !== undefined) {
          const read = part(op.read.bind(op), value, sheet, at, errors);
          if (read !== undefined) {
            chosen.set(named, read.options);
            allows.set(named, read.options);
          }
        }
      }

      let goal: Scene["goal"] = null;
      const goalMap = o.goal === undefined ? undefined : map(o.goal, "/goal", errors);
      if (goalMap !== undefined) {
        const entries = Object.entries(goalMap);
        const [named, value] = entries[0] ?? ["", undefined];
        const found = goals.get(named);
        if (entries.length !== 1) {
          errors.push({ path: "/goal", message: "one goal, by its name" });
        } else if (found === undefined) {
          errors.push({
            path: pointer("/goal", named),
            message: "no goal of the kind has this name",
          });
        } else if (sheet !== undefined) {
          const reading = (v: unknown, s: Sheet, p: string, e: SceneError[]) =>
            found.read(v, s, p, e, allows);
          const read = part(reading, value, sheet, pointer("/goal", named), errors);
          goal = read === undefined ? null : { goal: found, options: read.options };
        }
      }

      if (errors.length > 0 || sheet === undefined) {
        return { ok: false, errors };
      }
      return {
        ok: true,
        scene: {
          sheet,
          operations: registry.operations
            .filter((op) => chosen.has(op.name))
            .map((op) => ({ op, options: chosen.get(op.name) })),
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
      const named = isObject(move) ? Object.keys(move) : [];
      if (named.length !== 1) {
        return refuse("not-a-move");
      }
      const opName = named[0] as string;
      const chosen = scene.operations.find(({ op }) => op.name === opName);
      if (chosen === undefined) {
        return refuse(operations.has(opName) ? "op-not-in-scene" : "unknown-op");
      }
      return chosen.op.play(scene.sheet, chosen.options, state, move[opName] as Json);
    },

    moves(scene: Scene, state: State): readonly Move[] {
      return scene.operations.flatMap(({ op, options }) =>
        op.moves(scene.sheet, options, state).map((move): Move => ({ [op.name]: move })),
      );
    },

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
