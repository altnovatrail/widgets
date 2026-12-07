// The gears' operation and goal. The operation turn: the learner marks the way a gear of the line
// turns — clockwise, anticlockwise or still —, saying along the chain how each gear turns, as the
// statements' solutions do; the state keeps the marks under "turns", a map from a place's number to
// a way, so that one position is one JSON whatever the order of the moves that made it. The goal
// gears asks which other gears turn the same way as one, how many, or which way one turns, its key
// read off the scene with no search; a state meets it where every gear is marked as it turns.
import { isObject, object, pointer } from "../../cores/json.js";
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import { type Gears, opposite, turnsOf, type Way, wayPart, ways } from "./gears.js";
import { isPlace, type Line, readPlace, type State } from "./line.js";
import type { Goal, Operation } from "./operation.js";
import { noOptions, readNone } from "./posts.js";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** Whether a place holds the driver whose way the scene gives, which no move marks. */
export function givenWay(line: Line, place: number): boolean {
  return line.gears !== null && line.gears.driver === place && line.gears.way !== null;
}

/**
 * The ways marked on the gears in a state, by their places. A state reported from outside the kind
 * may hold anything under "turns": a member that names no place or no way counts as none, and so
 * does a mark on a driver whose way the scene gives.
 */
export function marksOf(line: Line, state: State): ReadonlyMap<number, Way> {
  const marks = new Map<number, Way>();
  const value = state.turns;
  if (!isObject(value)) return marks;
  for (const [name, way] of Object.entries(value)) {
    const place = /^(0|[1-9]\d*)$/.test(name) ? Number(name) : Number.NaN;
    if (isPlace(line, place) && !givenWay(line, place) && ways.includes(way as Way)) {
      marks.set(place, way as Way);
    }
  }
  return marks;
}

/** The map of marks, its members in ascending order of the places. */
function marksJson(marks: ReadonlyMap<number, Way>): Json {
  const json: Record<string, Json> = {};
  for (const place of [...marks.keys()].sort((a, b) => a - b)) {
    json[String(place)] = marks.get(place) as Way;
  }
  return json;
}

const way = (description: string) => ({ description, type: "string", enum: [...ways] });

export const turn: Operation<true> = {
  name: "turn",
  schema: {
    options: noOptions(
      "Mark the way a gear of the line turns, in place of the way marked before: clockwise, anticlockwise or still; never the driver whose way the scene gives. The line has gears; no parameters.",
    ),
    move: {
      description: "Mark the way a gear turns.",
      type: "object",
      properties: {
        at: { description: "The gear's place, by its number.", $ref: "#/$defs/place" },
        way: way("The way it turns."),
      },
      required: ["at", "way"],
      unevaluatedProperties: false,
    },
    state: {
      member: "turns",
      schema: {
        description:
          "The ways marked on the gears, each by the place's number with its way, the places in ascending order.",
        type: "object",
        propertyNames: {
          description: "A place's number.",
          type: "string",
          pattern: "^(0|[1-9][0-9]*)$",
        },
        additionalProperties: way("The way marked on the gear."),
      },
    },
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    const read = readNone(value, path, errors);
    if (read !== undefined && line.gears === null) {
      errors.push({ path, message: "the line's gears, whose ways the operation marks" });
      return undefined;
    }
    return read;
  },
  start: () => ({}),

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    if (
      !isObject(move) ||
      Object.keys(move).some((name) => name !== "at" && name !== "way") ||
      !isPlace(line, move.at)
    ) {
      return refuse("no-place");
    }
    const at = move.at;
    if (givenWay(line, at)) {
      return refuse("given");
    }
    const to = move.way;
    if (!ways.includes(to as Way)) {
      return refuse("not-a-way");
    }
    const marks = marksOf(line, state);
    if (marks.get(at) === to) {
      return { ok: true, state };
    }
    return { ok: true, state: { ...state, turns: marksJson(new Map(marks).set(at, to as Way)) } };
  },

  // Every gear in order but a driver whose way is given, each way in order but the one marked.
  moves(line: Line, _options: true, state: State) {
    const marks = marksOf(line, state);
    const moves: Json[] = [];
    for (let place = line.first; place < line.first + line.places; place++) {
      if (givenWay(line, place)) continue;
      for (const w of ways) {
        if (marks.get(place) !== w) moves.push({ at: place, way: w });
      }
    }
    return moves;
  },
};

/**
 * Whether a state marks every gear as it turns: the driver its way given, or either way where none
 * is; every gear it turns with the driver's way or against it, as it turns; every other gear still.
 */
export function actedOut(line: Line, state: State): boolean {
  const gears = line.gears;
  if (gears === null) return false;
  const marks = marksOf(line, state);
  const driver = gears.way ?? marks.get(gears.driver);
  if (driver === undefined || driver === "still") return false;
  for (const [place, t] of turnsOf(line, gears)) {
    if (place === gears.driver) continue;
    const wanted = t === 0 ? "still" : t === 1 ? driver : opposite(driver);
    if (marks.get(place) !== wanted) return false;
  }
  return true;
}

/** The goal's question: the other gears that turn like one, or how many, or one gear's way. */
export type GearsOptions =
  | { readonly like: number; readonly count: boolean }
  | { readonly way: number };

/** The witness of a key: the gears that turn with the driver, against it and not at all. */
function witness(line: Line, gears: Gears): { readonly [member: string]: Json } {
  const turns = [...turnsOf(line, gears)];
  const by = (wanted: -1 | 0 | 1) => turns.flatMap(([place, t]) => (t === wanted ? [place] : []));
  return { with: by(1), against: by(-1), still: by(0) };
}

export const gears: Goal<GearsOptions> = {
  name: "gears",
  schema: {
    description:
      "A question of the line's gears, read off the scene with no search: the other gears that turn the same way as the gear on a place, their places the key, or how many they are; or which way the gear on a place turns, its way's part the key, untold where it turns and the driver's way is not told. A state meets it where every gear is marked as it turns.",
    type: "object",
    properties: {
      like: {
        description:
          "The place of a gear that turns: the question asks the other gears that turn the same way.",
        $ref: "#/$defs/place",
      },
      count: {
        description:
          "Whether the question asks how many other gears turn like it, a whole number the key, rather than which, their places the key; false where left out.",
        type: "boolean",
      },
      way: {
        description: "The place of a gear: the question asks which way it turns.",
        $ref: "#/$defs/place",
      },
    },
    oneOf: [
      {
        description: "Which other gears turn like one, or how many.",
        properties: { like: { description: "The gear asked." } },
        required: ["like"],
      },
      {
        description: "Which way a gear turns.",
        properties: { way: { description: "The gear asked." } },
        required: ["way"],
      },
    ],
    dependentRequired: { count: ["like"] },
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): GearsOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, [], ["like", "count", "way"]);
    if (line.gears === null) {
      errors.push({ path, message: "the line's gears, which the question asks of" });
    }
    if (o === undefined) return undefined;
    if ((o.like === undefined) === (o.way === undefined)) {
      errors.push({ path, message: "like or way, one of them" });
      return undefined;
    }
    if (o.way !== undefined) {
      if (o.count !== undefined) {
        errors.push({
          path: pointer(path, "count"),
          message: "a count only of the gears like one",
        });
      }
      const at = readPlace(line, o.way, pointer(path, "way"), errors);
      return at === undefined || errors.length > before ? undefined : { way: at };
    }
    const like = readPlace(line, o.like, pointer(path, "like"), errors);
    if (o.count !== undefined && typeof o.count !== "boolean") {
      errors.push({ path: pointer(path, "count"), message: "true or false" });
    }
    if (like === undefined || line.gears === null || errors.length > before) return undefined;
    if (turnsOf(line, line.gears).get(like) === 0) {
      errors.push({
        path: pointer(path, "like"),
        message: "a gear that turns: nothing turns the gear on this place",
      });
      return undefined;
    }
    return { like, count: o.count === true };
  },

  meets: (line: Line, _goal: GearsOptions, state: State) => actedOut(line, state),

  asks(line: Line, goal: GearsOptions): Ask<State> {
    const told = line.gears as Gears;
    const turns = turnsOf(line, told);
    const shown = witness(line, told);
    if ("way" in goal) {
      const t = turns.get(goal.way);
      const asked =
        t === 0 ? "still" : told.way === null ? null : t === 1 ? told.way : opposite(told.way);
      return asked === null
        ? { key: "untold", witness: shown }
        : { key: "parts", parts: [wayPart(asked)], witness: shown };
    }
    const turn = turns.get(goal.like);
    const like = [...turns].flatMap(([place, t]) =>
      place !== goal.like && t === turn ? [place] : [],
    );
    return goal.count
      ? { key: "value", value: like.length, witness: shown }
      : { key: "parts", parts: like.map(String), witness: shown };
  },
};
