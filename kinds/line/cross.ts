// Places of a ring crossed out, the move of a rhyme that counts a circle out: every third animal
// leaves, and the learner crosses each as it goes, so that the count goes on over those still in. A
// tap crosses a place, and a tap on one crossed takes the cross back. The places crossed change no
// rule of posts, jumps or things: the goal of a count reads them.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, moveAt, placesOf, type State, withPlace } from "./line.js";
import { allows, type Operation } from "./operation.js";
import { noOptions, readNone } from "./posts.js";

/**
 * The most places of a ring whose places are crossed out: each is crossed or not, so the states
 * double with each place, 4,096 of 12, within the limit of states.
 */
export const maxCrossed = 12;

/** The places crossed out in a state, ascending. */
export const crossedOf = (line: Line, state: State): readonly number[] =>
  placesOf(line, state, "out");

export const crossOut: Operation<true> = {
  name: "cross_out",
  schema: {
    options: noOptions(
      `Cross out a place of a ring of at most ${maxCrossed} places, as who leaves a circle counted out; a place crossed and tapped again is in the circle again; no parameters.`,
    ),
    move: {
      description: "Cross out a place, or take its cross back.",
      type: "object",
      properties: { at: { description: "The place, by its number.", $ref: "#/$defs/place" } },
      required: ["at"],
      unevaluatedProperties: false,
    },
    state: {
      member: "out",
      schema: {
        description: "The places crossed out, by their numbers, in ascending order.",
        type: "array",
        items: { description: "A place, by its number.", $ref: "#/$defs/place" },
        maxItems: maxCrossed,
        uniqueItems: true,
      },
    },
  },
  scene: [
    {
      description: `Places crossed out on a ring of at most ${maxCrossed} places alone.`,
      not: {
        properties: {
          operations: allows("cross_out"),
          line: {
            description: "An open line, or a longer ring.",
            not: {
              properties: {
                closed: { description: "A ring.", const: true },
                places: { description: "Few enough.", maximum: maxCrossed },
              },
              required: ["closed"],
            },
          },
        },
        required: ["operations", "line"],
      },
    },
  ],

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    if (readNone(value, path, errors) === undefined) return undefined;
    if (!line.closed || line.places > maxCrossed) {
      errors.push({ path, message: `a ring of at most ${maxCrossed} places` });
      return undefined;
    }
    return true;
  },
  start: () => [],

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    const at = moveAt(line, move);
    if (at === undefined) return { ok: false, reason: "no-place" };
    const out = crossedOf(line, state);
    return {
      ok: true,
      state: {
        ...state,
        out: out.includes(at) ? out.filter((place) => place !== at) : withPlace(out, at),
      },
    };
  },

  moves: (line: Line) =>
    Array.from({ length: line.places }, (_, i): Json => ({ at: line.first + i })),
};
