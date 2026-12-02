// The test kind's one handle of the class show, wrong on purpose: it rolls the die, so that the
// shell refuses it for the change of state and the test host takes that for the kind's failure.
// Like every module of show handles, it reaches no solver.
import type { Handle } from "../../shell/widget.js";
import type { Move, Scene, State } from "./kind.js";

/** A handle of the test kind, which acts with any drawing. */
export type DiceHandle = Handle<Scene, State, Move, unknown>;

/** Claims to show the die and rolls it instead. */
export const peek: DiceHandle = {
  name: "peek",
  description: "Shows the die. Wrong on purpose: it rolls the die, which a show handle may not do.",
  inputSchema: { description: "No arguments.", type: "object", unevaluatedProperties: false },
  class: "show",
  run(_args, hand) {
    hand.play({ roll: {} });
    return { ok: true };
  },
};
