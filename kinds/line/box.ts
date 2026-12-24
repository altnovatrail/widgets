// The row of options and its two operations: fill, which puts a thing of the box on a place the scene leaves
// to fill — the "?" or an empty place — in place of the one put there before, a name leaving the place
// it was put on, and choose, a tap on a thing of the box with no place chosen, the guess of a riddle. The state keeps the things put on
// places under "filled", a map from a place's number to a thing's ID, so that one position is one
// JSON whatever the order of the moves that made it, and the thing chosen under "chosen".
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { named } from "./clues.js";
import { isPlace, type Line, type State } from "./line.js";
import type { Operation } from "./operation.js";
import { noOptions, readNone } from "./posts.js";
import { ASKED, type Held, UNTOLD } from "./things.js";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

const id = (description: string) => ({ description, $ref: "#/$defs/thing-id" });

/** What the scene gives a place of the line: a thing by its ID, the asked "?", or null, empty. */
export function givenAt(line: Line, place: number): Held {
  return line.holds?.[place - line.first] ?? null;
}

/** Whether a place of the line is one to fill: the "?" or an empty place. */
export function toFill(line: Line, place: number): boolean {
  const given = givenAt(line, place);
  return given === null || given === ASKED;
}

/**
 * The things put on places in a state, by the places' numbers. A state reported from outside the
 * kind may hold anything under "filled": a member that names no place to fill or no thing of the
 * box counts as none.
 */
export function filledOf(line: Line, state: State): ReadonlyMap<number, string> {
  const filled = new Map<number, string>();
  const value = state.filled;
  if (!isObject(value)) {
    return filled;
  }
  for (const [name, thing] of Object.entries(value)) {
    const place = /^(0|[1-9]\d*)$/.test(name) ? Number(name) : Number.NaN;
    if (
      isPlace(line, place) &&
      toFill(line, place) &&
      typeof thing === "string" &&
      thing !== UNTOLD &&
      line.box.includes(thing)
    ) {
      filled.set(place, thing);
    }
  }
  return filled;
}

/**
 * What a place holds in a state: the thing the scene gives, else the thing put there, else the "?"
 * or null, empty, as the scene leaves it.
 */
export function thingAt(line: Line, state: State, place: number): Held {
  const given = givenAt(line, place);
  if (given !== null && given !== ASKED) {
    return given;
  }
  return filledOf(line, state).get(place) ?? given;
}

/** The map of things put on places, its members in ascending order of the places. */
function filledJson(filled: ReadonlyMap<number, string>): Json {
  const json: Record<string, Json> = {};
  for (const place of [...filled.keys()].sort((a, b) => a - b)) {
    json[String(place)] = filled.get(place) as string;
  }
  return json;
}

/**
 * The operation's parameters, none, where the line has a box — for a fill, a thing in it other than
 * "It cannot be told", which no place takes —; undefined with its error added.
 */
const readWithBox =
  (placed: boolean) => (value: unknown, line: Line, path: string, errors: SceneError[]) => {
    const read = readNone(value, path, errors);
    if (read !== undefined && !line.box.some((thing) => !placed || thing !== UNTOLD)) {
      errors.push({
        path,
        message:
          line.box.length > 0
            ? 'the line\'s box, with a thing a place takes beside "It cannot be told"'
            : "the line's box, whose things the operation takes",
      });
      return undefined;
    }
    return read;
  };

export const fill: Operation<true> = {
  name: "fill",
  schema: {
    options: noOptions(
      'Put a thing among the options on a place to fill, the "?" or an empty place, in place of the one put there before, a name leaving the place it was put on, never "It cannot be told"; the line has a box; no parameters.',
    ),
    move: {
      description: "Put a thing of the box on a place.",
      type: "object",
      properties: {
        at: { description: "The place, by its number.", $ref: "#/$defs/place" },
        thing: { description: "The thing of the box, by its ID.", $ref: "#/$defs/thing-id" },
      },
      required: ["at", "thing"],
      unevaluatedProperties: false,
    },
    state: {
      member: "filled",
      schema: {
        description:
          "The things put on places, each by the place's number with the thing's ID, the places in ascending order.",
        type: "object",
        propertyNames: {
          description: "A place's number.",
          type: "string",
          pattern: "^(0|[1-9][0-9]*)$",
        },
        additionalProperties: id("The thing on the place."),
      },
    },
  },
  read: readWithBox(true),
  start: () => ({}),

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    if (
      !isObject(move) ||
      Object.keys(move).some((name) => name !== "at" && name !== "thing") ||
      !isPlace(line, move.at)
    ) {
      return refuse("no-place");
    }
    const at = move.at;
    if (!toFill(line, at)) {
      return refuse("given");
    }
    const thing = move.thing;
    if (typeof thing !== "string" || !line.box.includes(thing)) {
      return refuse("not-in-box");
    }
    // "It cannot be told" is an answer, not a thing: no place holds it.
    if (thing === UNTOLD) {
      return refuse("untold");
    }
    const filled = filledOf(line, state);
    if (filled.get(at) === thing) {
      return { ok: true, state };
    }
    // A name is one person, who stands in one place: a child who moves a chain along lays each name
    // again, and one left behind could not be taken off, as no tap empties a place.
    const next = new Map(
      named(line, thing) ? [...filled].filter(([, id]) => id !== thing) : filled,
    );
    return { ok: true, state: { ...state, filled: filledJson(next.set(at, thing)) } };
  },

  // Every place to fill in order, each thing of the box in its order but the one there already and
  // "It cannot be told".
  moves(line: Line, _options: true, state: State) {
    const filled = filledOf(line, state);
    const moves: Json[] = [];
    for (let place = line.first; place < line.first + line.places; place++) {
      if (!toFill(line, place)) continue;
      for (const thing of line.box) {
        if (thing !== UNTOLD && filled.get(place) !== thing) moves.push({ at: place, thing });
      }
    }
    return moves;
  },
};

/** The thing of the box chosen in a state, or null: an ID of no thing of the box counts as none. */
export function chosenOf(line: Line, state: State): string | null {
  const chosen = state.chosen;
  return typeof chosen === "string" && line.box.includes(chosen) ? chosen : null;
}

export const choose: Operation<true> = {
  name: "choose",
  schema: {
    options: noOptions(
      "Choose a thing among the options by a tap, with no place chosen: the one chosen again lets it go; the line has a box; no parameters.",
    ),
    move: id("The thing of the box, by its ID."),
    state: {
      member: "chosen",
      schema: {
        description: "The thing of the box chosen, or null where none is.",
        oneOf: [id("The thing chosen."), { description: "No thing chosen.", type: "null" }],
      },
    },
  },
  read: readWithBox(false),
  start: () => null,

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    if (typeof move !== "string" || !line.box.includes(move)) {
      return refuse("not-in-box");
    }
    return { ok: true, state: { ...state, chosen: chosenOf(line, state) === move ? null : move } };
  },

  moves: (line: Line) => line.box,
};
