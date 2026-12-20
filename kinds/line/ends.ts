// The goal of a row counted from both its ends: a thing stands on a place the statement counts
// from each end — the red brick fifth from the top and second from the bottom, Efe with three
// children in front of him and two behind —, and the goal asks how many places the row has. The
// count is read off the scene with no search: the place counted from the first end and the one
// counted from the last are one, so the places are the two counts less the one counted twice. The
// row the scene lays has that many places and the thing on that place, or the scene is refused,
// so the widget never shows a row the statement does not tell.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { chosenOf } from "./box.js";
import { type Line, maxPlaces, type State } from "./line.js";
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
    if (line.closed) {
      errors.push({ path, message: "an open row: a ring has no ends to count from" });
    }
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

  meets(line: Line, goal: EndsOptions, state: State): boolean {
    const chosen = chosenOf(line, state);
    const card = chosen === null ? undefined : line.things.get(chosen);
    return card !== undefined && "card" in card && card.card === places(goal);
  },

  asks: (_line: Line, goal: EndsOptions): Ask<State> => ({
    key: "value",
    value: places(goal),
    witness: { before: goal.from[0] - 1, after: goal.from[1] - 1 },
  }),
};

/** The places of the row: the two counts, less the thing's own place, which both count. */
const places = (goal: EndsOptions) => goal.from[0] + goal.from[1] - 1;
