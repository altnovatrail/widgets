// The kind line, assembled from a registry of operations and goals: a scene is a line, the
// operations it allows with their parameters, and at most one goal. A move names one operation,
// which plays it by its own rules; the kind only reads the line and dispatches.
import { isObject, map, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { type Line, readLine, type State } from "./line.js";
import type { Count, Goal, Operation, Registry } from "./operation.js";
import { lineCounters } from "./posts.js";

export interface Scene {
  readonly line: Line;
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

/**
 * Throws where the registry could not make a kind: a name given twice, a member of the state or a
 * counter shared.
 */
function check(registry: Registry): void {
  if (!version.test(registry.version)) {
    throw new Error(`the version of line is "major.minor": ${registry.version}`);
  }
  const names = new Set<string>();
  for (const part of [...registry.operations, ...registry.goals]) {
    if (!name.test(part.name) || names.has(part.name)) {
      throw new Error(`an operation's or a goal's name is new and in snake_case: ${part.name}`);
    }
    names.add(part.name);
  }
  const members = new Set(["posts"]);
  const counted = new Set(Object.keys(lineCounters));
  for (const op of registry.operations) {
    const member = op.schema.state?.member;
    if ((member === undefined) !== (op.start === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps a member of the state and starts it, or neither`,
      );
    }
    if (member !== undefined && (!name.test(member) || members.has(member))) {
      throw new Error(`a member of the state is new and in snake_case: ${member}`);
    }
    if (member !== undefined) {
      members.add(member);
    }
    for (const counter of Object.keys(op.counters ?? {})) {
      if (!name.test(counter) || counted.has(counter)) {
        throw new Error(`a counter's name is new and in snake_case: ${counter}`);
      }
      counted.add(counter);
    }
  }
}

/** The counters of an operation bound to a scene's line and parameters, by their names. */
function bound(op: Operation, line: Line, options: unknown): [string, Count][] {
  return Object.entries(op.counters ?? {}).map(([named, counter]) => [
    named,
    (state: State) => counter.value(line, options, state),
  ]);
}

/**
 * The kind line with the operations and goals of the registry and the given limits of states and
 * of work, none of work where none is given.
 * Throws where the registry repeats a name, a member of the state or a counter.
 */
export function lineKind(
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
      const o = object(input, "", errors, ["line", "operations"], ["goal"]);
      if (o === undefined) {
        return { ok: false, errors };
      }
      const line = readLine(o.line, "/line", errors);

      // The counters the scene has: the line's own, and those of each operation it names that the
      // kind has, a count undefined where the line or the parameters do not read. Where the
      // operations are no map, which ones the scene meant is unknown: the goal reads every
      // operation's counters, and the map's own error stands alone.
      const counters = new Map<string, Count | undefined>(
        Object.entries(lineCounters).map(([named, counter]) => [
          named,
          line === undefined ? undefined : (state: State) => counter.value(line, undefined, state),
        ]),
      );
      const chosen = new Map<string, unknown>();
      const allowed = map(o.operations, "/operations", errors);
      if (allowed === undefined) {
        for (const op of registry.operations) {
          for (const named of Object.keys(op.counters ?? {})) counters.set(named, undefined);
        }
      }
      for (const [named, value] of Object.entries(allowed ?? {})) {
        const at = pointer("/operations", named);
        const op = operations.get(named);
        if (op === undefined) {
          errors.push({ path: at, message: "no operation of the kind has this name" });
          continue;
        }
        for (const counter of Object.keys(op.counters ?? {})) counters.set(counter, undefined);
        if (line !== undefined) {
          const before = errors.length;
          const options = op.read(value, line, at, errors);
          if (options === undefined && errors.length === before) {
            errors.push({ path: at, message: "parameters the kind cannot read" });
          }
          if (options !== undefined) {
            chosen.set(named, options);
            for (const [counter, count] of bound(op, line, options)) counters.set(counter, count);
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
        } else if (line !== undefined) {
          const at = pointer("/goal", named);
          const before = errors.length;
          const options = found.read(value, line, at, errors, counters);
          if (options === undefined && errors.length === before) {
            errors.push({ path: at, message: "parameters the kind cannot read" });
          }
          goal = options === undefined ? null : { goal: found, options };
        }
      }

      if (errors.length > 0 || line === undefined) {
        return { ok: false, errors };
      }
      return {
        ok: true,
        scene: {
          line,
          operations: registry.operations
            .filter((op) => chosen.has(op.name))
            .map((op) => ({ op, options: chosen.get(op.name) })),
          goal,
        },
      };
    },

    start(scene: Scene): State {
      const state: Record<string, Json> = { posts: [...scene.line.posts] };
      for (const { op, options } of scene.operations) {
        if (op.schema.state !== undefined && op.start !== undefined) {
          state[op.schema.state.member] = op.start(scene.line, options);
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
      return chosen.op.play(scene.line, chosen.options, state, move[opName] as Json);
    },

    moves(scene: Scene, state: State): readonly Move[] {
      return scene.operations.flatMap(({ op, options }) =>
        op.moves(scene.line, options, state).map((move): Move => ({ [op.name]: move })),
      );
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State) =>
      scene.goal?.goal.meets(scene.line, scene.goal.options, state) ?? false,

    asks: (scene: Scene): Ask<State> =>
      scene.goal?.goal.asks?.(scene.line, scene.goal.options) ?? { key: "fewest" },
  };
}
