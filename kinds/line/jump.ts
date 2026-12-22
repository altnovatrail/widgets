// A jumper on the line — a frog on stones, a boy on slabs, a girl going up floor by floor — that
// stands on a place and jumps a step of places at a time: forward, towards greater numbers, and
// back where the scene allows it, never off an open line; on a ring it goes on round it, past the
// last place to the first. A move may be several jumps forward in a row, as an option of a lesson's
// fork counts them, which is one move of the kind. The state keeps the jumper's place under "at":
// round a ring, where the scene draws the jumps made, "trail", they are told from its start and
// that place alone, up to one time round, as such a jumper never jumps back.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import {
  type Line,
  lastPlace,
  maxPlaces,
  placeOn,
  readBoolean,
  readPlace,
  type State,
} from "./line.js";
import { holding, type Operation, type Schema } from "./operation.js";

export interface Jumper {
  /** The place it starts on. */
  readonly from: number;
  /** The places one jump spans. */
  readonly step: number;
  /** Whether it may jump back too. */
  readonly back: boolean;
  /** Whether the drawing numbers the jumps it has made, round a ring; the jump to come is then not drawn. */
  readonly trail: boolean;
}

const directions = ["forward", "back"] as const;

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** The jumper's place in a state; its start where the state holds no place of the line. */
function placeOf(line: Line, jumper: Jumper, state: State): number {
  const at = state.at;
  return Number.isInteger(at) && (at as number) >= line.first && (at as number) <= lastPlace(line)
    ? (at as number)
    : jumper.from;
}

/**
 * The places the jumper has landed on from its start to where it stands, in order, one for each
 * jump, the fewest that bring it there: round a ring a whole time round counts as none. None where
 * its jumps never come there, as on a place of a state from outside the kind.
 */
export function jumpsMade(line: Line, jumper: Jumper, at: number): readonly number[] {
  const landed: number[] = [];
  let place = jumper.from;
  while (place !== at) {
    place = placeOn(line, place, jumper.step);
    if (place === jumper.from || place > lastPlace(line)) return [];
    landed.push(place);
  }
  return landed;
}

/** The jumps in a row a move names, 1 to one fewer than the line's places, or undefined. */
function timesOf(line: Line, move: Json): number | undefined {
  if (!isObject(move) || Object.keys(move).some((name) => name !== "times")) return undefined;
  const times = move.times;
  return Number.isInteger(times) && (times as number) >= 1 && (times as number) < line.places
    ? (times as number)
    : undefined;
}

/**
 * Whether jumps in a row bring a jumper round a ring to its start again, past which the place it
 * stands on no longer tells how many it has made: drawn, five jumps would be fewer.
 */
function roundAgain(line: Line, jumper: Jumper, at: number, times: number): boolean {
  return Array.from({ length: times }, (_, i) => placeOn(line, at, jumper.step * (i + 1))).includes(
    jumper.from,
  );
}

/** A scene's schema part that refuses a trail, by what the jumper or the line beside it holds. */
const noTrail = (description: string, refused: Json): Schema => ({
  description,
  not: { properties: refused, required: Object.keys(refused as object) },
});
/** The operations of a scene that draws its jumper's jumps, beside another member of it where given. */
const trailing = (beside?: Schema): Schema => {
  const trail = holding("Its jumps drawn.", "trail", { description: "Drawn.", const: true });
  return {
    description: "Allowing a jumper whose jumps are drawn.",
    allOf: [trail, ...(beside === undefined ? [] : [beside])].map((of) =>
      holding("Allowing jump.", "jump", of),
    ),
  };
};

export const jump: Operation<Jumper> = {
  name: "jump",
  schema: {
    options: {
      description:
        "A jumper that starts on a place and jumps a step of places at a time, forward and, where the scene allows it, back, never off an open line and round a ring.",
      type: "object",
      properties: {
        from: { description: "The place it starts on, by its number.", $ref: "#/$defs/place" },
        step: {
          description: "The places one jump spans, fewer than the line's places.",
          type: "integer",
          minimum: 1,
          maximum: maxPlaces - 1,
        },
        back: {
          description:
            "Whether it may jump back, towards smaller numbers, too; false where left out.",
          type: "boolean",
        },
        trail: {
          description:
            "Round a ring, whether the jumps it has made are drawn, each numbered in turn, and the jump to come is not, for a jumper that never jumps back; false where left out. They are told from where it started and where it stands, so a whole time round draws none.",
          type: "boolean",
        },
      },
      required: ["from", "step"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "A jump: forward, towards greater numbers, or back; or several forward in a row, as an option of a lesson's fork counts them.",
      oneOf: [
        { description: "One jump, its way.", enum: [...directions] },
        {
          description: "Jumps forward in a row.",
          type: "object",
          properties: {
            times: {
              description:
                "How many, fewer than the line's places, and where the jumps made are drawn, too few to bring the jumper to its start again.",
              type: "integer",
              minimum: 1,
              maximum: maxPlaces - 1,
            },
          },
          required: ["times"],
        },
      ],
      unevaluatedProperties: false,
    },
    state: {
      member: "at",
      schema: { description: "The place the jumper stands on.", $ref: "#/$defs/place" },
    },
  },

  scene: [
    noTrail("Jumps drawn only of a jumper that never jumps back.", {
      operations: trailing(
        holding("Jumping back.", "back", { description: "Back too.", const: true }),
      ),
    }),
    noTrail("Jumps drawn only round a ring.", {
      operations: trailing(),
      line: {
        description: "An open line.",
        not: {
          properties: { closed: { description: "A ring.", const: true } },
          required: ["closed"],
        },
      },
    }),
  ],

  read(value: unknown, line: Line, path: string, errors: SceneError[]): Jumper | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["from", "step"], ["back", "trail"]);
    if (o === undefined) {
      return undefined;
    }
    const from = readPlace(line, o.from, pointer(path, "from"), errors);
    const step = integer(o.step, pointer(path, "step"), errors, 1, line.places - 1);
    const back = o.back === undefined ? false : readBoolean(o.back, pointer(path, "back"), errors);
    const trail =
      o.trail === undefined ? false : readBoolean(o.trail, pointer(path, "trail"), errors);
    if (trail === true && (back === true || !line.closed)) {
      errors.push({
        path: pointer(path, "trail"),
        message: "the jumps drawn round a ring, of a jumper that never jumps back",
      });
    }
    return from === undefined ||
      step === undefined ||
      back === undefined ||
      trail === undefined ||
      errors.length > before
      ? undefined
      : { from, step, back, trail };
  },
  start: (_line: Line, jumper: Jumper) => jumper.from,

  play(line: Line, jumper: Jumper, state: State, move: Json): Played<State> {
    const times = move === "forward" || move === "back" ? 1 : timesOf(line, move);
    if (times === undefined) {
      return refuse("not-a-jump");
    }
    if (move === "back" && !jumper.back) {
      return refuse("no-back");
    }
    const at = placeOf(line, jumper, state);
    if (move !== "forward" && jumper.trail && roundAgain(line, jumper, at, times)) {
      return refuse("not-a-jump");
    }
    const to = placeOn(line, at, move === "back" ? -jumper.step : jumper.step * times);
    if (to < line.first || to > lastPlace(line)) {
      return refuse("off-line");
    }
    return { ok: true, state: { ...state, at: to } };
  },

  moves: (_line: Line, jumper: Jumper) => (jumper.back ? directions : ["forward"]),

  counters: {
    at: {
      description: "The number of the place the jumper stands on.",
      value: (line, jumper, state) => placeOf(line, jumper, state),
    },
    distance: {
      description:
        "The length from the jumper's start to where it stands, their count of places apart times the spacing; on a ring, the shorter way round.",
      value(line, jumper, state) {
        const apart = placeOf(line, jumper, state) - jumper.from;
        if (!line.closed) {
          return Math.abs(apart) * line.spacing;
        }
        const on = divideWithRemainder(apart, line.places).remainder;
        return Math.min(on, line.places - on) * line.spacing;
      },
    },
    landed: {
      description:
        "The places the jumper has landed on, its start included: those a step apart from its start to where it stands. Only a jumper that never jumps back, on an open line, has it.",
      value: (line, jumper, state) => landedOn(line, jumper, state),
      has: onlyForward,
      named: true,
    },
    missed: {
      description:
        "The places of the line the jumper has not landed on, those behind its start included: the line's places but those it has landed on. Only a jumper that never jumps back, on an open line, has it.",
      value: (line, jumper, state) => line.places - landedOn(line, jumper, state),
      has: onlyForward,
      named: true,
    },
  },
};

/**
 * Whether the places a jumper has landed on follow from where it stands: on an open line, jumping
 * forward only, it has landed on every place a step apart from its start to there and on no other.
 * A jumper that may jump back, or that goes on round a ring, may have landed past where it stands.
 */
function onlyForward(line: Line, jumper: Jumper): boolean {
  return !line.closed && !jumper.back;
}

/** The places a step apart from the jumper's start to where it stands, both included. */
function landedOn(line: Line, jumper: Jumper, state: State): number {
  const apart = Math.abs(placeOf(line, jumper, state) - jumper.from);
  return divideWithRemainder(apart, jumper.step).quotient + 1;
}
