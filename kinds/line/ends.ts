// The goal of a row counted from both its ends: a thing stands on a place the statement counts
// from each end — the red brick fifth from the top and second from the bottom, Efe with three
// children in front of him and two behind —, and the goal asks how many places the row has. The
// count is read off the scene with no search: the place counted from the first end and the one
// counted from the last are one, so the places are the two counts less the one counted twice. The
// row the scene lays has that many places and the thing on that place, or the scene is refused,
// so the widget never shows a row the statement does not tell. Two goals more count a row from its
// ends: which place a place is counted from the front or the back, and how many places stand
// between two, each read off the scene as well.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { chosenOf } from "./box.js";
import { type Line, lastPlace, maxPlaces, readPlace, type State } from "./line.js";
import type { Goal } from "./operation.js";

export interface EndsOptions {
  /** The thing counted from both ends, by its ID. */
  readonly thing: string;
  /** Its place counted from the line's first place, and from its last, each counting it. */
  readonly from: readonly [number, number];
}

export const ends: Goal<EndsOptions> = {
  name: "ends",
  schema: {
    description:
      "How many places an open row has, where a thing stands on the place counted from its first place and from its last as the statement counts them: the key is the two counts less the one counted twice, read off the scene with no search, and the kind refuses a row of another count of places, or without the thing on that place. A state meets it where the thing among the options chosen is a card of the number.",
    type: "object",
    properties: {
      thing: {
        description: "The thing counted from both ends, given on one place of the row.",
        $ref: "#/$defs/thing-id",
      },
      from: {
        description:
          "The thing's place counted from the row's first place, then from its last, each counting the thing's own: fifth from the top and second from the bottom, of a tower whose first place is at the bottom, is [2, 5]; three children in front of Efe and two behind is [4, 3].",
        type: "array",
        prefixItems: [
          {
            description: "Its place counted from the first place.",
            type: "integer",
            minimum: 1,
            maximum: maxPlaces,
          },
          {
            description: "Its place counted from the last place.",
            type: "integer",
            minimum: 1,
            maximum: maxPlaces,
          },
        ],
        minItems: 2,
        maxItems: 2,
      },
    },
    required: ["thing", "from"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): EndsOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["thing", "from"], []);
    if (o === undefined) return undefined;
    const thing = typeof o.thing === "string" && line.things.has(o.thing) ? o.thing : undefined;
    if (thing === undefined) {
      errors.push({
        path: pointer(path, "thing"),
        message: "the ID of a thing of the line's things",
      });
    }
    const items = array(o.from, pointer(path, "from"), errors, 2, 2);
    const counts = (items ?? []).map((item, i) =>
      integer(item, pointer(pointer(path, "from"), String(i)), errors, 1, maxPlaces),
    );
    openOnly(line, path, errors);
    const [first, last] = counts;
    if (thing === undefined || first === undefined || last === undefined) return undefined;
    if (errors.length > before) return undefined;

    const at = (line.holds ?? []).flatMap((held, i) => (held === thing ? [i] : []));
    if (at.length !== 1 || at[0] !== first - 1 || line.places !== first + last - 1) {
      errors.push({
        path,
        message: `a row of ${first + last - 1} places, the thing given on its place ${line.first + first - 1} alone`,
      });
      return undefined;
    }
    return { thing, from: [first, last] };
  },

  meets: (line: Line, goal: EndsOptions, state: State): boolean =>
    chosenCard(line, state, places(goal)),

  asks: (_line: Line, goal: EndsOptions): Ask<State> => ({
    key: "value",
    value: places(goal),
    witness: { before: goal.from[0] - 1, after: goal.from[1] - 1 },
  }),
};

/** The places of the row: the two counts, less the thing's own place, which both count. */
const places = (goal: EndsOptions) => goal.from[0] + goal.from[1] - 1;

/** The ends a place is counted from: the line's first place, its front, or its last, its back. */
export const endNames = ["front", "back"] as const;

export interface CountedOptions {
  /** The place counted, by its number. */
  readonly at: number;
  /** The end it is counted from. */
  readonly from: (typeof endNames)[number];
}

/** A place counted from an end of the line, counting the place at that end as 1. */
export function countedFrom(line: Line, place: number, from: CountedOptions["from"]): number {
  return from === "front" ? place - line.first + 1 : lastPlace(line) - place + 1;
}

/** Whether the thing chosen among the options is a card of a number. */
export function chosenCard(line: Line, state: State, value: number): boolean {
  const chosen = chosenOf(line, state);
  const card = chosen === null ? undefined : line.things.get(chosen);
  return card !== undefined && "card" in card && card.card === value;
}

/** Adds the error of a goal of ends asked of a ring, which has none. */
function openOnly(line: Line, path: string, errors: SceneError[]): void {
  if (line.closed) errors.push({ path, message: "an open row: a ring has no ends to count from" });
}

export const counted: Goal<CountedOptions> = {
  name: "counted",
  schema: {
    description:
      "Which place a place of an open row is, counted from its front, the line's first place, or from its back, its last, the end's own place counted 1: the smallest duck second from the front is sixth from the back of a line of seven. The key is read off the scene with no search, its witness the place counted from either end. A state meets it where the thing among the options chosen is a card of the number.",
    type: "object",
    properties: {
      at: { description: "The place counted, by its number.", $ref: "#/$defs/place" },
      from: {
        description:
          "The end the place is counted from: front, the first place, or back, the last.",
        enum: [...endNames],
      },
    },
    required: ["at", "from"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): CountedOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["at", "from"], []);
    if (o === undefined) return undefined;
    const at = readPlace(line, o.at, pointer(path, "at"), errors);
    const from = endNames.find((end) => end === o.from);
    if (from === undefined) {
      errors.push({ path: pointer(path, "from"), message: `one of ${endNames.join(", ")}` });
    }
    openOnly(line, path, errors);
    return at === undefined || from === undefined || errors.length > before
      ? undefined
      : { at, from };
  },

  meets: (line: Line, goal: CountedOptions, state: State): boolean =>
    chosenCard(line, state, countedFrom(line, goal.at, goal.from)),

  asks: (line: Line, goal: CountedOptions): Ask<State> => ({
    key: "value",
    value: countedFrom(line, goal.at, goal.from),
    witness: {
      front: countedFrom(line, goal.at, "front"),
      back: countedFrom(line, goal.at, "back"),
    },
  }),
};

export interface BetweenOptions {
  /** The two places, by their numbers, the nearer the front first. */
  readonly places: readonly [number, number];
}

/** How many places stand between two places, neither of the two counted. */
export const placesBetween = (goal: BetweenOptions): number => goal.places[1] - goal.places[0] - 1;

export const between: Goal<BetweenOptions> = {
  name: "between",
  schema: {
    description:
      "How many places of an open row stand between two of its places, neither of the two counted: Leo third and Sam eleventh have seven children between them. The key is read off the scene with no search, its witness how many places apart the two stand. A state meets it where the thing among the options chosen is a card of the number.",
    type: "object",
    properties: {
      places: {
        description: "The two places, each by its number, in either order: two places apart.",
        type: "array",
        items: { description: "A place, by its number.", $ref: "#/$defs/place" },
        minItems: 2,
        maxItems: 2,
        uniqueItems: true,
      },
    },
    required: ["places"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): BetweenOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["places"], []);
    if (o === undefined) return undefined;
    const at = pointer(path, "places");
    const items = array(o.places, at, errors, 2, 2) ?? [];
    const places = items.map((item, i) => readPlace(line, item, pointer(at, String(i)), errors));
    const [a, b] = places;
    if (a !== undefined && a === b) errors.push({ path: at, message: "two places apart" });
    openOnly(line, path, errors);
    return a === undefined || b === undefined || errors.length > before
      ? undefined
      : { places: [Math.min(a, b), Math.max(a, b)] };
  },

  meets: (line: Line, goal: BetweenOptions, state: State): boolean =>
    chosenCard(line, state, placesBetween(goal)),

  asks: (_line: Line, goal: BetweenOptions): Ask<State> => ({
    key: "value",
    value: placesBetween(goal),
    witness: { apart: goal.places[1] - goal.places[0] },
  }),
};
