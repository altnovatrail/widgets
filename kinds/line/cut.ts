// A cut across the line, as a saw cuts a log or scissors a ribbon: the line is the log from its
// first place to its last, and a cut at an inner place splits the piece there in two, so the pieces
// are always one more than the cuts. The state keeps the cuts by their places under "cuts"; a cut
// is never taken back by a move, as a post is not.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, lastPlace, moveAt, placesOf, type State, withPlace } from "./line.js";
import type { Operation } from "./operation.js";
import { noOptions, placeMove, readNone } from "./posts.js";

// The cuts at inner places alone: a state reported from outside the kind may name an end.
const cuts = (line: Line, state: State) =>
  placesOf(line, state, "cuts").filter(
    (place) => place !== line.first && place !== lastPlace(line),
  );

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

export const cut: Operation<true> = {
  name: "cut",
  schema: {
    options: noOptions(
      "Cut the line, a log or a ribbon from its first place to its last, at any inner place; no parameters.",
    ),
    move: placeMove("Cut at an inner place: never at an end of the line."),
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
    if (at === line.first || at === lastPlace(line)) {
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
    for (let place = line.first + 1; place < lastPlace(line); place++) {
      if (!made.has(place)) {
        moves.push({ at: place });
      }
    }
    return moves;
  },

  counters: {
    cuts: {
      description: "The cuts made.",
      value: (line, _options, state) => cuts(line, state).length,
    },
    pieces: {
      description: "The pieces the cuts leave, one more than the cuts.",
      value: (line, _options, state) => cuts(line, state).length + 1,
    },
  },
};
