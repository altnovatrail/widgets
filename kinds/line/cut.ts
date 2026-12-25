// A cut across the line, as a saw cuts a log or scissors a ribbon: the line is the log from its
// first place to its last, and a cut at an inner place splits the piece there in two, so the pieces
// are always one more than the cuts. A ring — a necklace, a hoop — has no end: a cut at any place
// opens it, the first leaving one piece still, so its pieces are as many as its cuts. The state
// keeps the cuts by their places under "cuts"; a cut is never taken back by a move, as a post is
// not.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, lastPlace, moveAt, placesOf, type State, withPlace } from "./line.js";
import type { Operation } from "./operation.js";
import { noOptions, placeMove, readNone } from "./posts.js";

const isEnd = (line: Line, place: number) =>
  !line.closed && (place === line.first || place === lastPlace(line));

// The cuts at places that may be cut alone: a state reported from outside the kind may name an end.
const cuts = (line: Line, state: State) =>
  placesOf(line, state, "cuts").filter((place) => !isEnd(line, place));

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

export const cut: Operation<true> = {
  name: "cut",
  schema: {
    options: noOptions(
      "Cut the line, a log or a ribbon from its first place to its last, at any inner place, or a ring at any place; no parameters.",
    ),
    move: placeMove("Cut at a place: never at an end of an open line."),
    state: {
      member: "cuts",
      schema: {
        description: "The places cut, by their numbers, in ascending order.",
        type: "array",
        items: { description: "A place cut.", $ref: "#/$defs/place" },
        uniqueItems: true,
      },
    },
  },
  read: (value: unknown, _line: Line, path: string, errors: SceneError[]) =>
    readNone(value, path, errors),
  start: () => [],

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    const at = moveAt(line, move);
    if (at === undefined) {
      return refuse("no-place");
    }
    if (isEnd(line, at)) {
      return refuse("end");
    }
    const made = cuts(line, state);
    if (made.includes(at)) {
      return refuse("cut");
    }
    return { ok: true, state: { ...state, cuts: withPlace(made, at) } };
  },

  moves(line: Line, _options: true, state: State) {
    const made = new Set(cuts(line, state));
    const moves: Json[] = [];
    for (let place = line.first; place <= lastPlace(line); place++) {
      if (!made.has(place) && !isEnd(line, place)) {
        moves.push({ at: place });
      }
    }
    return moves;
  },

  counters: {
    cuts: {
      description: "The cuts made.",
      rows: true,
      value: (line, _options, state) => cuts(line, state).length,
    },
    pieces: {
      description:
        "The pieces the cuts leave: on an open line one more than the cuts; on a ring as many as the cuts, and one where there is none.",
      rows: true,
      value(line, _options, state) {
        const made = cuts(line, state).length;
        return line.closed && made > 0 ? made : made + 1;
      },
    },
  },
};
