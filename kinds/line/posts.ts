// The posts of the line — trees in a row, stops of a bus, pages read, flowers, lamps — and the
// operation that puts one on a free place. The line keeps its posts under "posts" whether or not a
// scene allows the operation, so a line only to look at has them too, and its counters: the posts,
// the gaps between neighbouring posts and their lengths together — on a ring, as many gaps as
// posts, which is what a closed line teaches, and the whole way round. A post is taken away by a
// move only where the scene says so, `down`, and only one a move put: the widget's undo is the
// shell's, and a post that could go would make every graph one of every set of places both ways,
// with no key shorter, so only a lesson's step, whose sheet takes no undo of the widget, asks it,
// on a row whose free places are few.
import { object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, lastPlace, moveAt, placesOf, type State, withPlace } from "./line.js";
import type { Counter, Operation, Registry } from "./operation.js";

const posts = (line: Line, state: State) => placesOf(line, state, "posts");

/** The gaps between neighbouring posts: on a ring as many as the posts, on an open line one fewer. */
function gapsOf(line: Line, state: State): number {
  const on = posts(line, state).length;
  return line.closed ? on : Math.max(on - 1, 0);
}

/** The cuts a state has made, but at an end of an open line, which no cut takes. */
const cutsOf = (line: Line, state: State): number =>
  placesOf(line, state, "cuts").filter(
    (place) => line.closed || (place !== line.first && place !== lastPlace(line)),
  ).length;

/**
 * The line's own counters: every scene has them, but total, which a line with each has, and length,
 * which a line with braces lacks: its spacing is not told, and a length by it would deny them.
 */
export const lineCounters: Readonly<Record<string, Counter>> = {
  posts: {
    description: "The posts on the line.",
    rows: true,
    value: (line, _options, state) => posts(line, state).length,
  },
  gaps: {
    description:
      "The gaps between neighbouring posts: on an open line one fewer than the posts, on a ring as many as the posts, a lone post's gap the way round from it back to it; none where there is no post.",
    rows: true,
    value: (line, _options, state) => gapsOf(line, state),
  },
  length: {
    description:
      "The gaps' lengths together, each its count of places times the spacing: on an open line from the first post to the last, 0 where there are fewer than two posts; on a ring the whole way round where there is a post, 0 where there is none. None on a line with braces, whose spacing is what they tell.",
    value(line, _options, state) {
      const on = posts(line, state);
      if (line.closed) {
        return on.length === 0 ? 0 : line.places * line.spacing;
      }
      return on.length < 2 ? 0 : ((on.at(-1) as number) - (on[0] as number)) * line.spacing;
    },
    has: (line) => line.braces === null,
  },
  total: {
    description:
      "What the cuts made or the gaps between neighbouring posts take together, as the line's each names, each its value: minutes of sawing, minutes of painting panels. Only where the line names each.",
    rows: true,
    value(line, _options, state) {
      if (line.each === null) return 0;
      return (line.each.of === "cut" ? cutsOf(line, state) : gapsOf(line, state)) * line.each.value;
    },
    has: (line) => line.each !== null,
  },
};

/** The line's own counters a scene of it has, by their names. */
export const ownCounters = (line: Line): [string, Counter][] =>
  Object.entries(lineCounters).filter(([, counter]) => counter.has?.(line, undefined) ?? true);

/** The names of the counters that count every row where the statement has several alike. */
export const ofEveryRow = (registry: Registry): string[] =>
  [lineCounters, ...registry.operations.map((op) => op.counters ?? {})].flatMap((counters) =>
    Object.entries(counters).flatMap(([name, counter]) => (counter.rows === true ? [name] : [])),
  );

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

/** The parameters of the operation post. */
export interface PostOptions {
  /** Whether a move on a post a move put takes it down again. */
  readonly down: boolean;
}

function readPost(value: unknown, path: string, errors: SceneError[]): PostOptions | undefined {
  const o = object(value, path, errors, [], ["down"]);
  if (o === undefined) return undefined;
  if (o.down === undefined) return { down: false };
  if (typeof o.down === "boolean") return { down: o.down };
  errors.push({ path: pointer(path, "down"), message: "true or false" });
  return undefined;
}

/** Whether a post on a place is one the move may take down: the scene allows it, and gave none there. */
const comesDown = (line: Line, options: PostOptions, at: number): boolean =>
  options.down && !line.posts.includes(at);

export const post: Operation<PostOptions> = {
  name: "post",
  schema: {
    options: {
      description:
        "Put a post on any free place of the line; with down, take a post a move put down again by the same move, never one the scene gives.",
      type: "object",
      properties: {
        down: {
          description:
            "Whether a move on a post a move put takes it down, as a learner's second tap on a flag; false where left out.",
          type: "boolean",
        },
      },
      unevaluatedProperties: false,
    },
    move: placeMove(
      "Put a post on a place, or where the scene allows it, take down one put there.",
    ),
  },
  read: (value: unknown, _line: Line, path: string, errors: SceneError[]) =>
    readPost(value, path, errors),

  play(line: Line, options: PostOptions, state: State, move: Json): Played<State> {
    const at = moveAt(line, move);
    if (at === undefined) {
      return refuse("no-place");
    }
    const on = posts(line, state);
    if (!on.includes(at)) {
      return { ok: true, state: { ...state, posts: withPlace(on, at) } };
    }
    if (!comesDown(line, options, at)) {
      return refuse("taken");
    }
    return { ok: true, state: { ...state, posts: on.filter((place) => place !== at) } };
  },

  // Every free place in order; where posts come down, every place but those the scene gives, a
  // post put there coming down.
  moves(line: Line, options: PostOptions, state: State) {
    const on = new Set(posts(line, state));
    const moves: Json[] = [];
    for (let place = line.first; place < line.first + line.places; place++) {
      if (!on.has(place) || comesDown(line, options, place)) {
        moves.push({ at: place });
      }
    }
    return moves;
  },
};
