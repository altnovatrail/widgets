// The goals of a ring, which has no end: who sits opposite a place, half the ring away, or how many
// places the ring has where two opposite ones are told; who is next to a place, clockwise or
// anticlockwise; where a jumper lands after so many jumps, the place it starts on not counted; who
// leaves a circle counted out, or is last left, the place the count starts on said "one"; and which
// thing a turned ring puts on the place asked. Each answer is read off the scene with no search, and
// a scene its answer does not fit is refused: an odd ring has no opposite place. The answer is a
// place, by its number, or the thing the ring gives on it, as the scene asks; a state meets the goal
// where the learner chose it, or, with nothing chosen, where the jumper stands on it or the places
// crossed out are those who left.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { chosenOf, givenAt } from "./box.js";
import { named } from "./clues.js";
import { crossedOf } from "./cross.js";
import { chosenCard } from "./ends.js";
import { type Line, placeOn, readPlace, type State } from "./line.js";
import type { Goal, Schema } from "./operation.js";
import { unseenAt } from "./ring.js";
import { ASKED, maxCard, UNTOLD } from "./things.js";

/** The ways round a ring: clockwise, as its places are numbered, and anticlockwise. */
export const roundWays = ["clockwise", "anticlockwise"] as const;
export type RoundWay = (typeof roundWays)[number];

/** The most jumps a goal counts round a ring. */
export const maxJumps = 10_000;

/** What a goal of a ring asks of the place that answers: its number, or the thing on it. */
const askNames = ["place", "thing"] as const;

/** The answer of a goal of a ring. */
export type RoundAnswer =
  | { readonly place: number }
  | { readonly place: number | null; readonly thing: string }
  | { readonly count: number };

export interface RoundOptions {
  readonly answer: RoundAnswer;
  /** What the drawing of the answer reads, and the witness of the proof. */
  readonly witness: Witness;
  /** What the statement gives that the drawing marks: where a count or a pass starts and its way. */
  readonly given?: { readonly from: number; readonly way: RoundWay; readonly step?: number };
  /** Whether a state answers with nothing chosen: a jumper on the place, the places crossed. */
  readonly played?: (line: Line, state: State) => boolean;
}

/** How a goal's answer comes, by the goal's own members. */
export type Witness =
  | { readonly half: number; readonly across: readonly [number, number] }
  | { readonly next: readonly [number, number] }
  | { readonly landed: readonly number[] }
  | { readonly left: readonly number[] }
  | { readonly turn: readonly number[] };

const place = (description: string): Schema => ({ description, $ref: "#/$defs/place" });
const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});
const waySchema = (description: string): Schema => ({
  description: `${description} clockwise, as the places are numbered, or anticlockwise.`,
  enum: [...roundWays],
});
const askSchema: Schema = {
  description:
    "What the goal asks of the place that answers: place, its number, the key a whole number, which a card of the options answers; or thing, the thing the ring gives on it, the key its part of the row of options, which holds it. Place where left out.",
  enum: [...askNames],
};

const MET =
  "A state meets it where the thing among the options chosen is the answer — a card of the number, or the thing";

function readWay(value: unknown, path: string, errors: SceneError[]): RoundWay | undefined {
  const way = roundWays.find((name) => name === value);
  if (way === undefined) errors.push({ path, message: `one of ${roundWays.join(", ")}` });
  return way;
}

/** A goal's own object on a ring, or undefined with its errors added. */
function readRound(
  value: unknown,
  line: Line,
  path: string,
  errors: SceneError[],
  required: readonly string[],
  optional: readonly string[] = [],
): Readonly<Record<string, unknown>> | undefined {
  const o = object(value, path, errors, [...required], [...optional]);
  if (o !== undefined && !line.closed) {
    errors.push({ path, message: "a goal of a ring, a closed line" });
    return undefined;
  }
  return o;
}

/** A place the goal names, one the learner sees, or undefined with its error added. */
function readSeen(
  line: Line,
  value: unknown,
  path: string,
  errors: SceneError[],
): number | undefined {
  const at = readPlace(line, value, path, errors);
  if (at === undefined || !unseenAt(line, at)) return at;
  errors.push({ path, message: "a place the unseen ring shows" });
  return undefined;
}

/** The answer on a place, as the goal's "ask" has it, or undefined with its error added. */
function answerOn(
  line: Line,
  at: number,
  ask: unknown,
  path: string,
  errors: SceneError[],
): RoundAnswer | undefined {
  if (ask === undefined || ask === "place") return { place: at };
  if (ask !== "thing") {
    errors.push({ path: pointer(path, "ask"), message: `one of ${askNames.join(", ")}` });
    return undefined;
  }
  const thing = givenAt(line, at);
  if (thing === null || thing === ASKED || !line.box.includes(thing)) {
    errors.push({
      path: pointer(path, "ask"),
      message: `a thing the ring gives on the place that answers, ${at}, and the row of options holds`,
    });
    return undefined;
  }
  if (line.sides !== null && named(line, thing)) {
    errors.push({
      path: pointer(path, "ask"),
      message: "a thing with no name on a ring with corners, which writes none",
    });
    return undefined;
  }
  return { place: at, thing };
}

const meets = (line: Line, goal: RoundOptions, state: State): boolean => {
  const { answer } = goal;
  const chosen = chosenOf(line, state);
  if (chosen === null) return goal.played?.(line, state) ?? false;
  if ("thing" in answer) return chosen === answer.thing;
  return chosenCard(line, state, "count" in answer ? answer.count : answer.place);
};

const asks = (_line: Line, { answer, witness }: RoundOptions): Ask<State> =>
  "thing" in answer
    ? { key: "parts", parts: [`box-${answer.thing}`], witness: { ...witness } }
    : {
        key: "value",
        value: "count" in answer ? answer.count : answer.place,
        witness: { ...witness },
      };

const steps = (way: RoundWay, by: number): number => (way === "clockwise" ? by : -by);

export const opposite: Goal<RoundOptions> = {
  name: "opposite",
  schema: {
    description: `Which place of a ring, or whose, is opposite a place, half the ring's places away; or, by "pair", how many places a ring has whose two places named are opposite each other: twice the places from one to the other. Read off the scene with no search; a ring of an odd count of places has no opposite place, and one of another count than the pair's is refused. ${MET}.`,
    type: "object",
    oneOf: [
      {
        description: "The place opposite one.",
        type: "object",
        properties: {
          of: place("The place whose opposite the goal asks, one the ring shows."),
          ask: askSchema,
        },
        required: ["of"],
      },
      {
        description: "The count of the ring's places.",
        type: "object",
        properties: {
          pair: {
            description: "Two opposite places, each one the ring shows.",
            type: "array",
            items: place("A place, by its number."),
            minItems: 2,
            maxItems: 2,
            uniqueItems: true,
          },
        },
        required: ["pair"],
      },
    ],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): RoundOptions | undefined {
    const o = readRound(value, line, path, errors, [], ["of", "ask", "pair"]);
    if (o === undefined) return undefined;
    if (
      (o.of === undefined) === (o.pair === undefined) ||
      (o.pair !== undefined && o.ask !== undefined)
    ) {
      errors.push({
        path,
        message: 'what the goal asks: the place opposite "of" one, or the places of a "pair"',
      });
      return undefined;
    }
    const half = line.places / 2;
    if (o.pair !== undefined) {
      const at = pointer(path, "pair");
      const [a, b] = (array(o.pair, at, errors, 2, 2) ?? []).map((item, i) =>
        readSeen(line, item, pointer(at, i), errors),
      );
      if (a === undefined || b === undefined) return undefined;
      if (a === b || 2 * Math.abs(a - b) !== line.places) {
        errors.push({
          path: at,
          message: `two opposite places, half the ring's ${line.places} places apart`,
        });
        return undefined;
      }
      return { answer: { count: line.places }, witness: { half, across: [a, b] } };
    }
    const of = readSeen(line, o.of, pointer(path, "of"), errors);
    if (!Number.isInteger(half)) {
      errors.push({ path, message: "a ring of an even count of places, which has opposite ones" });
      return undefined;
    }
    if (of === undefined) return undefined;
    const at = placeOn(line, of, half);
    const answer = answerOn(line, at, o.ask, path, errors);
    return answer === undefined ? undefined : { answer, witness: { half, across: [of, at] } };
  },
  meets,
  asks,
};

export const nextTo: Goal<RoundOptions> = {
  name: "next_to",
  schema: {
    description: `Which place of a ring, or whose, is next to a place, clockwise or anticlockwise, past the last place the first: read off the scene with no search. ${MET}.`,
    type: "object",
    properties: {
      of: place("The place whose neighbour the goal asks."),
      way: waySchema("Which neighbour:"),
      ask: askSchema,
    },
    required: ["of", "way"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): RoundOptions | undefined {
    const o = readRound(value, line, path, errors, ["of", "way"], ["ask"]);
    if (o === undefined) return undefined;
    const of = readSeen(line, o.of, pointer(path, "of"), errors);
    const way = readWay(o.way, pointer(path, "way"), errors);
    if (of === undefined || way === undefined) return undefined;
    const at = placeOn(line, of, steps(way, 1));
    const answer = answerOn(line, at, o.ask, path, errors);
    return answer === undefined ? undefined : { answer, witness: { next: [of, at] } };
  },
  meets,
  asks,
};

export const lands: Goal<RoundOptions> = {
  name: "lands",
  schema: {
    description: `Where round a ring a jumper lands, or whose place, after so many jumps of a step of places, a ball passed so many times: each jump counts the places after the one it leaves, never that one, and goes on past the last place to the first. Read off the scene with no search, its witness the places landed on, in order. ${MET} —, or, with nothing chosen, where the jumper of the scene stands on the place, away from its start.`,
    type: "object",
    properties: {
      from: place("The place it starts on."),
      step: whole(
        "The places one jump spans, fewer than the ring's, the place it leaves not counted.",
        1,
        maxCard,
      ),
      jumps: whole("The count of jumps.", 1, maxJumps),
      way: {
        ...waySchema("The way it jumps:"),
        description: "The way it jumps: clockwise where left out, or anticlockwise.",
      },
      ask: askSchema,
    },
    required: ["from", "step", "jumps"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): RoundOptions | undefined {
    const o = readRound(value, line, path, errors, ["from", "step", "jumps"], ["way", "ask"]);
    if (o === undefined) return undefined;
    const from = readSeen(line, o.from, pointer(path, "from"), errors);
    const step = integer(o.step, pointer(path, "step"), errors, 1, line.places - 1);
    const jumps = integer(o.jumps, pointer(path, "jumps"), errors, 1, maxJumps);
    const way = o.way === undefined ? "clockwise" : readWay(o.way, pointer(path, "way"), errors);
    if (from === undefined || step === undefined || jumps === undefined || way === undefined) {
      return undefined;
    }
    const landed = Array.from({ length: jumps }, (_, i) =>
      placeOn(line, from, steps(way, step * (i + 1))),
    );
    const at = landed.at(-1) as number;
    const answer = answerOn(line, at, o.ask, path, errors);
    if (answer === undefined) return undefined;
    return {
      answer,
      witness: { landed },
      given: { from, way, step },
      played: (_line, state) => state.at === at && at !== from,
    };
  },
  meets,
  asks,
};

/** The places of a ring in the order they leave, each step-th still in, the first place said "one". */
export function leaving(line: Line, from: number, step: number, way: RoundWay): number[] {
  const circle = Array.from({ length: line.places }, (_, i) => placeOn(line, from, steps(way, i)));
  const left: number[] = [];
  let at = 0;
  while (circle.length > 0) {
    at = (at + step - 1) % circle.length;
    left.push(...circle.splice(at, 1));
  }
  return left;
}

export const countedOut: Goal<RoundOptions> = {
  name: "counted_out",
  schema: {
    description: `Which place of a ring, or whose, leaves a circle counted out: the count starts on a place, said "one", each place on which it says the step leaves, and it goes on from the next place still in with "one" again; the one who leaves by "nth", or the last left where it is left out. Read off the scene with no search, its witness the places in the order they leave. ${MET} —, or, with nothing chosen, where the places crossed out are those who left up to the answer, the last one left never among them.`,
    type: "object",
    properties: {
      from: place('The place the count starts on, said "one".'),
      step: whole("The number on which a place leaves: 3, every third leaves.", 2, maxCard),
      way: {
        ...waySchema("The way the count goes:"),
        description: "The way the count goes: clockwise where left out, or anticlockwise.",
      },
      nth: whole(
        "Which to leave the goal asks, 1 the first, fewer than the ring's places; the last left where left out.",
        1,
        maxCard,
      ),
      ask: askSchema,
    },
    required: ["from", "step"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): RoundOptions | undefined {
    const o = readRound(value, line, path, errors, ["from", "step"], ["way", "nth", "ask"]);
    if (o === undefined) return undefined;
    const from = readSeen(line, o.from, pointer(path, "from"), errors);
    const step = integer(o.step, pointer(path, "step"), errors, 2, maxCard);
    const way = o.way === undefined ? "clockwise" : readWay(o.way, pointer(path, "way"), errors);
    const nth =
      o.nth === undefined
        ? line.places
        : integer(o.nth, pointer(path, "nth"), errors, 1, line.places - 1);
    if (from === undefined || step === undefined || way === undefined || nth === undefined) {
      return undefined;
    }
    const left = leaving(line, from, step, way);
    const answer = answerOn(line, left[nth - 1] as number, o.ask, path, errors);
    if (answer === undefined) return undefined;
    const gone = left.slice(0, o.nth === undefined ? -1 : nth);
    return {
      answer,
      witness: { left: left.slice(0, nth) },
      given: { from, way },
      played: (ring, state) => {
        const out = crossedOf(ring, state);
        return out.length === gone.length && gone.every((at) => out.includes(at));
      },
    };
  },
  meets,
  asks,
};

export const turned: Goal<RoundOptions> = {
  name: "turned",
  schema: {
    description:
      'Which thing a ring turned as a whole puts on the "?" of the line\'s "after": every thing keeps its neighbours and moves on by the same count of places, which the things told after the turn give. Read off the scene with no search, its witness the count of places the ring turned, clockwise; a scene the things told fit no turn, or turns that put two things there, is refused, and so is one whose row of options lacks the thing. A state meets it where the thing among the options chosen is that thing.',
    type: "object",
    properties: {},
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): RoundOptions | undefined {
    if (readRound(value, line, path, errors, []) === undefined) return undefined;
    const after = line.after;
    const asked = after?.indexOf(ASKED) ?? -1;
    if (after === null || asked === -1) {
      errors.push({ path, message: 'a ring drawn again after its turn, one place of it the "?"' });
      return undefined;
    }
    const before = (place: number, turn: number) =>
      givenAt(line, placeOn(line, line.first + place, -turn));
    const fits = Array.from({ length: line.places }, (_, turn) => turn).filter((turn) =>
      after.every((held, i) => held === null || held === ASKED || held === before(i, turn)),
    );
    const things = new Set(fits.map((turn) => before(asked, turn)));
    const [thing] = things;
    if (thing === undefined) {
      errors.push({ path, message: "things after the turn that one turn of the ring puts there" });
      return undefined;
    }
    if (things.size > 1 || thing === null || thing === ASKED) {
      errors.push({
        path,
        message: 'things after the turn that tell the one thing on the "?"',
      });
      return undefined;
    }
    if (!line.box.includes(thing) || thing === UNTOLD) {
      errors.push({
        path,
        message: 'the row of options, holding the thing the turn puts on the "?"',
      });
      return undefined;
    }
    return { answer: { place: null, thing }, witness: { turn: fits } };
  },
  meets,
  asks,
};

/** The goals of a ring, in the registry's order. */
export const round: readonly Goal<RoundOptions>[] = [opposite, nextTo, lands, countedOut, turned];

/** Whether a goal of a scene is a ring's own, by its name. */
export const isRound = (name: string): boolean => round.some((goal) => goal.name === name);
