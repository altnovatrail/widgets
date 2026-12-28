// The operation step: the next step of a row written between its two cards, from the left, as a
// child works them out one after another. The solver writes them in that one order too, so a row of
// ten steps is eleven states. A number supposed goes with it, so that the panel shows what the
// learner has written.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, type State, unsupposed } from "./line.js";
import { allows, type Operation } from "./operation.js";
import { noOptions, readNone } from "./posts.js";
import { maxStepped, stepGaps, stepsWritten } from "./steps.js";

/** What a move of the operation holds: the one step there is to write. */
export const NEXT = "next";

export const step: Operation<true> = {
  name: "step",
  schema: {
    options: noOptions(
      "Write the next step between two cards the scene gives, from the left: how much the second is more or less; only on a line whose steps are written, by its member steps; no parameters.",
    ),
    move: { description: "The next step not written yet, from the left.", const: NEXT },
    state: {
      member: "steps",
      schema: {
        description: "How many steps are written, from the left, those the scene gives among them.",
        type: "integer",
        minimum: 0,
        maximum: maxStepped - 1,
      },
    },
  },
  scene: [
    {
      description: "A step written only on a row whose steps are.",
      not: {
        properties: {
          operations: allows("step"),
          line: {
            description: "A line with no steps.",
            not: { properties: { steps: { description: "Steps." } }, required: ["steps"] },
          },
        },
        required: ["operations", "line"],
      },
    },
  ],

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    if (readNone(value, path, errors) === undefined) return undefined;
    if (line.steps !== null) return true;
    errors.push({ path, message: "a line whose steps are written, by its member steps" });
    return undefined;
  },
  start: (line: Line) => line.steps?.given ?? 0,

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    if (move !== NEXT) return { ok: false, reason: "no-step" };
    const written = stepsWritten(line, state);
    if (written >= stepGaps(line).length) return { ok: false, reason: "steps-full" };
    return { ok: true, state: { ...state, ...unsupposed(state), steps: written + 1 } };
  },

  moves: (line: Line, _options: true, state: State) =>
    stepsWritten(line, state) < stepGaps(line).length ? [NEXT] : [],
};
