// The posts of the line — trees in a row, stops of a bus, pages read, flowers, lamps — and the
// operation that puts one on a free place. The line keeps its posts under "posts" whether or not a
// scene allows the operation, so a line only to look at has them too, and its counters: the posts,
// the gaps between neighbouring posts and the length from the first post to the last. A post is
// never taken away by a move: the widget's undo is the shell's, and a post that could go would make
// every graph one of every set of places both ways, with no key shorter.
import { object } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, moveAt, placesOf, type State, withPlace } from "./line.js";
import type { Counter, Operation } from "./operation.js";

const posts = (line: Line, state: State) => placesOf(line, state, "posts");

/** The line's own counters, which every scene has. */
export const lineCounters: Readonly<Record<string, Counter>> = {
  posts: {
    description: "The posts on the line.",
    value: (line, _options, state) => posts(line, state).length,
  },
  gaps: {
    description:
      "The gaps between neighbouring posts, one fewer than the posts, none where there is no post.",
    value: (line, _options, state) => Math.max(posts(line, state).length - 1, 0),
  },
  length: {
    description:
      "The length from the first post to the last, their count of places apart times the spacing; 0 where there are fewer than two posts.",
    value(line, _options, state) {
      const on = posts(line, state);
      return on.length < 2 ? 0 : ((on.at(-1) as number) - (on[0] as number)) * line.spacing;
    },
  },
};

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** The schema of a move that names a place, {"at": <number>}. */
export function placeMove(description: string): Operation["schema"]["move"] {
  return {
    description,
    type: "object",
    properties: { at: { description: "The place, by its number.", $ref: "#/$defs/place" } },
    required: ["at"],
    unevaluatedProperties: false,
  };
}

/** The schema of parameters that are none, {}. */
export function noOptions(description: string): Operation["schema"]["options"] {
  return { description, type: "object", unevaluatedProperties: false };
}

/** Parameters that are none, {}: true, or undefined with their errors added. */
export function readNone(value: unknown, path: string, errors: SceneError[]): true | undefined {
  const before = errors.length;
  return object(value, path, errors, []) === undefined || errors.length > before ? undefined : true;
}

export const post: Operation<true> = {
  name: "post",
  schema: {
    options: noOptions("Put a post on any free place of the line; no parameters."),
    move: placeMove("Put a post on a place."),
  },
  read: (value: unknown, _line: Line, path: string, errors: SceneError[]) =>
    readNone(value, path, errors),

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    const at = moveAt(line, move);
    if (at === undefined) {
      return refuse("no-place");
    }
    const on = posts(line, state);
    if (on.includes(at)) {
      return refuse("taken");
    }
    return { ok: true, state: { ...state, posts: withPlace(on, at) } };
  },

  moves(line: Line, _options: true, state: State) {
    const on = new Set(posts(line, state));
    const moves: Json[] = [];
    for (let place = line.first; place < line.first + line.places; place++) {
      if (!on.has(place)) {
        moves.push({ at: place });
      }
    }
    return moves;
  },
};
