// The goals of the kind line. A statement of counting gaps asks a number of a built line — how many
// gaps between six trees, how long a fence of eight posts — or how many moves build it — how many
// cuts make four pieces, how many jumps reach the top —, so one goal names counters: the values a
// state's counters are to have, and, where it asks a number of the state rather than the fewest
// moves, the counter whose greatest or least value it asks. The other asks a post on every place of
// a stretch, as pages read from one to another, both included, or bushes round a flowerbed.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { type Line, lastPlace, placeOn, placesOf, readPlace, type State } from "./line.js";
import type { Count, Goal } from "./operation.js";

/** The greatest value a goal asks a counter to have. */
export const maxValue = 1_000_000_000;

export interface CountersOptions {
  /**
   * The counters a state meets the goal by, each with the value it is to have and its name, which
   * the drawing shows the value beside.
   */
  readonly is: readonly (readonly [Count, number, string])[];
  /** The counter whose greatest or least value the goal asks, by its name too, where it asks one. */
  readonly asks?: { readonly key: "max" | "min"; readonly count: Count; readonly name: string };
}

const counterName = (description: string) => ({ description, $ref: "#/$defs/counter" });

export const counters: Goal<CountersOptions> = {
  name: "counters",
  schema: {
    description:
      "A state whose counters have the values given; the key is the fewest moves to one, or, where max or min names a counter, its greatest or least value over such states. At least one of is, max and min; never both max and min.",
    type: "object",
    properties: {
      is: {
        description: "The counters, each by its name, with the value it is to have.",
        type: "object",
        propertyNames: { $ref: "#/$defs/counter" },
        additionalProperties: {
          description: "The value the counter is to have.",
          type: "integer",
          minimum: 0,
          maximum: maxValue,
        },
        minProperties: 1,
      },
      max: counterName("The counter whose greatest value the key is."),
      min: counterName("The counter whose least value the key is."),
    },
    minProperties: 1,
    // Never both max and min. Both are named again here: a validator in strict mode, as Ajv, takes
    // a required member only where the same schema names it.
    not: {
      properties: {
        max: { description: "Max, never beside min." },
        min: { description: "Min, never beside max." },
      },
      required: ["max", "min"],
    },
    unevaluatedProperties: false,
  },

  read(
    value: unknown,
    _line: Line,
    path: string,
    errors: SceneError[],
    known: ReadonlyMap<string, Count | undefined>,
  ): CountersOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, [], ["is", "max", "min"]);
    if (o === undefined) {
      return undefined;
    }
    const counter = (name: unknown, at: string): Count | undefined => {
      const named = string(name, at, errors, /^[a-z][a-z0-9_]*$/, "a counter's name");
      if (named !== undefined && !known.has(named)) {
        errors.push({ path: at, message: "no counter of the scene has this name" });
      }
      return named === undefined ? undefined : known.get(named);
    };
    const is: (readonly [Count, number, string])[] = [];
    if (o.is !== undefined) {
      const isPath = pointer(path, "is");
      for (const [name, item] of Object.entries(map(o.is, isPath, errors) ?? {})) {
        const at = pointer(isPath, name);
        const count = counter(name, at);
        const wanted = integer(item, at, errors, 0, maxValue);
        if (count !== undefined && wanted !== undefined) {
          is.push([count, wanted, name]);
        }
      }
    }
    const max = o.max === undefined ? undefined : counter(o.max, pointer(path, "max"));
    const min = o.min === undefined ? undefined : counter(o.min, pointer(path, "min"));
    if (o.max !== undefined && o.min !== undefined) {
      errors.push({ path, message: "max or min, never both" });
    }
    const key = o.max !== undefined ? "max" : "min";
    const measured = key === "max" ? max : min;
    if (o[key] === undefined && (!isObject(o.is) || Object.keys(o.is).length === 0)) {
      errors.push({ path, message: "a counter's value to have, or a counter to measure" });
    }
    if (errors.length > before) {
      return undefined;
    }
    return measured === undefined
      ? { is }
      : { is, asks: { key, count: measured, name: String(o[key]) } };
  },

  meets: (_line: Line, goal: CountersOptions, state: State) =>
    goal.is.every(([count, wanted]) => count(state) === wanted),

  asks: (_line: Line, goal: CountersOptions): Ask<State> =>
    goal.asks === undefined ? { key: "fewest" } : { key: goal.asks.key, measure: goal.asks.count },
};

export interface Stretch {
  readonly from: number;
  readonly to: number;
}

export const every: Goal<Stretch> = {
  name: "every",
  schema: {
    description:
      "A post on every place from one to another, both included; the whole line where neither is given.",
    type: "object",
    properties: {
      from: {
        description: "The first place of the stretch; the line's first where left out.",
        $ref: "#/$defs/place",
      },
      to: {
        description:
          "The last place of the stretch, never before from on an open line, and on a ring past the last place round to it where before from; the line's last where left out.",
        $ref: "#/$defs/place",
      },
    },
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): Stretch | undefined {
    const before = errors.length;
    const o = object(value, path, errors, [], ["from", "to"]);
    if (o === undefined) {
      return undefined;
    }
    const from =
      o.from === undefined ? line.first : readPlace(line, o.from, pointer(path, "from"), errors);
    const to =
      o.to === undefined ? lastPlace(line) : readPlace(line, o.to, pointer(path, "to"), errors);
    if (from !== undefined && to !== undefined && to < from && !line.closed) {
      errors.push({ path: pointer(path, "to"), message: "a place no earlier than from" });
    }
    return from === undefined || to === undefined || errors.length > before
      ? undefined
      : { from, to };
  },

  meets(line: Line, stretch: Stretch, state: State): boolean {
    const posts = new Set(placesOf(line, state, "posts"));
    // On a ring the stretch goes forward from its first place, past the last to the first where it
    // ends before it starts.
    const count = line.closed
      ? divideWithRemainder(stretch.to - stretch.from, line.places).remainder + 1
      : stretch.to - stretch.from + 1;
    for (let i = 0; i < count; i++) {
      if (!posts.has(placeOn(line, stretch.from, i))) {
        return false;
      }
    }
    return true;
  },
};
