// A jumper on the line — a frog on stones, a boy on slabs, a girl going up floor by floor — that
// stands on a place and jumps a step of places at a time: forward, towards greater numbers, and
// back where the scene allows it, never off an open line; on a ring it goes on round it, past the
// last place to the first. The state keeps its place under "at".
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, object, pointer } from "../../cores/json.js";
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
import type { Operation } from "./operation.js";

export interface Jumper {
  /** The place it starts on. */
  readonly from: number;
  /** The places one jump spans. */
  readonly step: number;
  /** Whether it may jump back too. */
  readonly back: boolean;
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
      },
      required: ["from", "step"],
      unevaluatedProperties: false,
    },
    move: {
      description: "A jump: forward, towards greater numbers, or back.",
      enum: [...directions],
    },
    state: {
      member: "at",
      schema: { description: "The place the jumper stands on.", $ref: "#/$defs/place" },
    },
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): Jumper | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["from", "step"], ["back"]);
    if (o === undefined) {
      return undefined;
    }
    const from = readPlace(line, o.from, pointer(path, "from"), errors);
    const step = integer(o.step, pointer(path, "step"), errors, 1, line.places - 1);
    const back = o.back === undefined ? false : readBoolean(o.back, pointer(path, "back"), errors);
    return from === undefined || step === undefined || back === undefined || errors.length > before
      ? undefined
      : { from, step, back };
  },
  start: (_line: Line, jumper: Jumper) => jumper.from,

  play(line: Line, jumper: Jumper, state: State, move: Json): Played<State> {
    if (move !== "forward" && move !== "back") {
      return refuse("not-a-jump");
    }
    if (move === "back" && !jumper.back) {
      return refuse("no-back");
    }
    const to = placeOn(
      line,
      placeOf(line, jumper, state),
      move === "forward" ? jumper.step : -jumper.step,
    );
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
