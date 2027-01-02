// The kind line, assembled from a registry of operations and goals: a scene is a line, the
// operations it allows with their parameters, and at most one goal. A move names one operation,
// which plays it by its own rules; the kind only reads the line and dispatches.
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
import { checkAlone } from "./alone.js";
import type { ChangeOptions } from "./change.js";
import type { CountersOptions } from "./goals.js";
import { underHops } from "./hops.js";
import type { Jumper } from "./jump.js";
import { type Line, lastPlace, readLine, type State } from "./line.js";
import { type Count, countersOf, type Goal, type Operation, type Registry } from "./operation.js";
import { type PatternOptions, pastRow } from "./pattern.js";
import { lineCounters, ofEveryRow, ownCounters } from "./posts.js";
import type { RoundOptions } from "./round.js";
import { onRows, overRows, rowsAsked } from "./rows.js";

export interface Scene {
  readonly line: Line;
  /** The operations the scene allows, with their parameters, in the registry's order. */
  readonly operations: readonly { readonly op: Operation; readonly options: unknown }[];
  readonly goal: { readonly goal: Goal; readonly options: unknown } | null;
}

/** The operations a row laid in lines plays: no post, cut, jumper, queue or gear stands on it. */
const inLines = new Set(["fill", "choose", "suppose"]);

/** The operations a line with braces plays: a jumper's arc would lie where they do, a cut move them. */
const besideBrace = new Set(["post", "fill", "choose", "suppose"]);

/** The operations a row of cards joined in pairs plays, and those lists of numbers do. */
const onPairs = new Set(["pair", "choose", "suppose"]);
const onLists = new Set(["next", "choose", "suppose"]);
/** The operations a row whose steps are written plays. */
const onSteps = new Set(["step", "choose", "suppose"]);

/** The operations a log or a pole plays: it has no room for a post, a jumper or a thing on it. */
const onBody = new Set(["cut", "choose", "suppose"]);

/**
 * The one operation a ring not drawn whole, or drawn again after its turn, plays: nothing is put on
 * its places, which a state would then hold on a ring the learner does not see change.
 */
const besideRing = "choose";

/** A move: one member, named by its operation, holding what the operation's move holds. */
export type Move = { readonly [operation: string]: Json };

/**
 * Throws where the registry could not make a kind: a name given twice, a member of the state or a
 * counter shared.
 */
function check(registry: Registry): void {
  checkRegistry("line", registry.version, [...registry.operations, ...registry.goals]);
  const members = new Set(["posts"]);
  const counted = new Set(Object.keys(lineCounters));
  for (const op of registry.operations) {
    const member = op.schema.state?.member;
    if ((member === undefined) !== (op.start === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps a member of the state and starts it, or neither`,
      );
    }
    if (member !== undefined) {
      takeName(members, member, "a member of the state");
    }
    for (const counter of Object.keys(op.counters ?? {})) {
      takeName(counted, counter, "a counter's name");
    }
  }
}

/**
 * The counters an operation adds to a scene, bound to its line and parameters, by their names: as a
 * goal reads them, of every row where the line stands for several.
 */
function bound(op: Operation, line: Line, options: unknown): [string, Count][] {
  return countersOf(op, line, options).map(([named, counter]) => [
    named,
    overRows(line.rows, counter, (state) => counter.value(line, options, state)),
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
        line === undefined
          ? Object.keys(lineCounters).map((named) => [named, undefined])
          : ownCounters(line).map(([named, counter]) => [
              named,
              overRows(line.rows, counter, (state) => counter.value(line, undefined, state)),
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
        const read =
          line === undefined
            ? undefined
            : readPart((v, p, e) => op.read(v, line, p, e), value, at, errors);
        if (line !== undefined && read !== undefined) {
          chosen.set(named, read.options);
          // A counter this scene of the operation lacks is no counter of the scene.
          for (const counter of Object.keys(op.counters ?? {})) counters.delete(counter);
          for (const [counter, count] of bound(op, line, read.options)) {
            counters.set(counter, count);
          }
        }
      }

      // The counters the bar shows are the scene's own: one an operation brings only where the
      // scene allows it, and of a scene whose operations are no map, any the kind has.
      line?.shown?.forEach((name, i) => {
        if (!counters.has(name)) {
          errors.push({
            path: pointer(pointer("/line", "shown"), i),
            message: "no counter of the scene has this name",
          });
        }
      });

      // One row's count beside a question of them all would be read as its answer.
      if (line !== undefined && line.rows > 1) {
        const ofAll = new Set(ofEveryRow(registry));
        line.shown?.forEach((name, i) => {
          if (!ofAll.has(name)) return;
          errors.push({
            path: pointer(pointer("/line", "shown"), i),
            message: "no counter shown that counts several rows alike together",
          });
        });
        for (const named of chosen.keys()) {
          if (onRows.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation several rows alike play: post, cut, choose or suppose",
          });
        }
      }

      const goal: Scene["goal"] = readGoal(
        o.goal,
        goals,
        errors,
        line === undefined
          ? undefined
          : (found: Goal, v, p, e) => found.read(v, line, p, e, counters, chosen),
      );

      checkAlone(o.line, [...chosen.keys()], goal?.goal.name, errors);

      if (line !== undefined && line.rows > 1) {
        const measures = (goal?.options as CountersOptions | undefined)?.asks !== undefined;
        rowsAsked(goal === null ? null : { name: goal.goal.name, measures }, errors);
      }

      if (line?.lines != null) {
        for (const named of chosen.keys()) {
          if (inLines.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation a row laid in lines plays: fill, choose or suppose",
          });
        }
      }

      if (line != null && line.braces !== null) {
        for (const named of chosen.keys()) {
          if (besideBrace.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation a line with braces plays: post, fill, choose or suppose",
          });
        }
      }

      if (line?.pairs) {
        for (const named of chosen.keys()) {
          if (onPairs.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation a row joined in pairs plays: pair, choose or suppose",
          });
        }
      }

      if (line != null && line.steps !== null) {
        for (const named of chosen.keys()) {
          if (onSteps.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation a row whose steps are written plays: step, choose or suppose",
          });
        }
      }

      if (line?.hops) {
        for (const named of chosen.keys()) {
          if (underHops.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation a row hopped over plays: post, choose or suppose",
          });
        }
      }

      if (line != null && line.lists !== null) {
        for (const named of chosen.keys()) {
          if (onLists.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation lists of numbers play: next, choose or suppose",
          });
        }
        if (goal !== null && goal.goal.name !== "common") {
          errors.push({
            path: pointer("/goal", goal.goal.name),
            message: "the goal lists of numbers ask: common",
          });
        }
      }

      if (line != null && line.body !== null) {
        for (const named of chosen.keys()) {
          if (onBody.has(named)) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "an operation a log or a pole plays: cut, choose or suppose",
          });
        }
      }

      if (line != null && (line.unseen !== null || line.after !== null)) {
        for (const named of chosen.keys()) {
          if (named === besideRing) continue;
          errors.push({
            path: pointer("/operations", named),
            message: "choose alone, on an unseen ring or one drawn again after its turn",
          });
        }
      }

      // The jumper's place answers where a goal asks its landing: one that started elsewhere, or
      // jumps by another step, could stand on the answer before it jumps, or on its way there.
      const jumper = chosen.get("jump") as Jumper | undefined;
      const given = goal?.goal.name === "lands" ? (goal.options as RoundOptions).given : undefined;
      if (jumper !== undefined && given !== undefined) {
        for (const name of ["from", "step"] as const) {
          if (jumper[name] === given[name]) continue;
          errors.push({
            path: pointer("/operations/jump", name),
            message: `the ${name} of the goal lands, ${given[name]}, whose jumps it makes`,
          });
        }
      }

      // Nothing stands on a place past the row but the thing the box chooses: a scene that plays
      // other operations and not the box's choice could never meet the goal that asks it.
      const far = goal?.goal.name === "pattern" ? (goal.options as PatternOptions).at : null;
      // The row that goes on past its last place keeps room for the sign of it, and its figures are
      // smaller: a square of one would be no part for a finger.
      if (line?.squares && goal?.goal.name === "pattern") {
        if (pastRow(line, goal.options as PatternOptions)) {
          errors.push({
            path: "/line/squares",
            message: "squares as parts only where the goal asks nothing past the row",
          });
        }
      }
      // The pairs join a row's ends, which a row that goes on past them has not. Of one with signs they
      // are neighbours, but what they come to is no answer past the row: an option gives it, or, on a
      // row that plays nothing, the learner beside the panel.
      if (line?.pairs && goal?.goal.name === "pattern") {
        const past = pastRow(line, goal.options as PatternOptions);
        if (past && !(line.signs && (line.box.length > 0 || chosen.size === 0))) {
          errors.push({
            path: "/line/pairs",
            message: line.signs
              ? "pairs of a row with signs that the goal asks past only where an option answers, or where the scene plays nothing"
              : "pairs only where the goal asks nothing past the row",
          });
        }
      }
      // Any other goal asks the row as it is drawn, whose end the sign that it goes on would deny.
      if (line?.goesOn && goal !== null) {
        const past = goal.goal.name === "pattern" && pastRow(line, goal.options as PatternOptions);
        if (!past) {
          errors.push({
            path: "/line/goes_on",
            message: "a row that goes on beside no goal, or one that asks past the row",
          });
        }
      }
      const playsChoice = chosen.size === 0 || chosen.has("choose");
      if (line !== undefined && far != null && far > lastPlace(line) && !playsChoice) {
        errors.push({
          path: "/goal/pattern/at",
          message: "a place past the row only where the scene plays choose, or plays nothing",
        });
      }

      // A value of each cut counts the cuts a learner makes, so the scene plays them, or supposes
      // them, where a finger is not to cut; one named whose parameters do not read has its own error
      // alone, as do operations that are no map.
      const lacks = (name: string) => allowed !== undefined && !Object.hasOwn(allowed, name);
      const supposes = chosen.has("suppose") ? chosen.get("suppose") === "cuts" : !lacks("suppose");
      if (line?.each?.of === "cut" && lacks("cut") && !supposes) {
        errors.push({
          path: "/line/each/cut",
          message: "a value of each cut only where the scene allows cut or supposes cuts",
        });
      }

      // An order asked is reached by swaps alone: a name that left and joined again would be no
      // swap, and the fewest moves no count of swaps.
      if (goal?.goal.name === "sorted") {
        const forms = (chosen.get("change") as ChangeOptions | undefined)?.forms;
        const swapsAlone = forms?.every((form) => form === "passes" || form === "swaps");
        if (lacks("change") || swapsAlone === false) {
          errors.push({
            path: "/goal/sorted",
            message: "an order asked where the scene plays change by passes or swaps alone",
          });
        }
      }

      // A row numbered from the back writes the jumper's place by a number it does not draw.
      if (line?.numbers === "back" && chosen.has("jump")) {
        errors.push({
          path: "/line/numbers",
          message: "numbers from the back where the scene plays no jump",
        });
      }

      if (goal !== null) {
        for (const op of registry.operations) {
          if (op.goalless === true && chosen.has(op.name)) {
            errors.push({
              path: pointer("/operations", op.name),
              message:
                "an operation the search lists no move of, which a scene with a goal may not allow",
            });
          }
        }
      }

      if (errors.length > 0 || line === undefined) {
        return { ok: false, errors };
      }
      return {
        ok: true,
        scene: {
          line,
          operations: inRegistryOrder(registry.operations, chosen),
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
      return dispatch(scene.operations, operations, move, (op, options, held) =>
        op.play(scene.line, options, state, held),
      );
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
