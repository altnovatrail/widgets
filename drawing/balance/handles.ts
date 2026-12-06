// The handles of balance beside the shell's, all of the class solve: the taps of the panel — an
// option chosen, a thing put on the row of the chain, a thing supposed on a fork — as the learner
// makes them, and the solver's showings read off the scene, what the balances tell and the answer.
// The kind has no handle of the class show of its own: the shell's highlight shows a part.
import file from "../../kinds/balance/balance.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import type { Handle, HandleSpec } from "../../shell/widget.js";
import { moveHandle } from "../handles.js";
import { answerShown, type Showing, type Showings, stepsShown } from "./answer.js";

/** A handle of balance, which acts with a panel that lays the solver's showings. */
export type BalanceHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of balance's handles lists it. */
export function spec(name: string): HandleSpec {
  // The file is JSON by the schema of handles, which its test holds; TypeScript reads it as a union.
  const found = (file.handles as readonly unknown[] as readonly HandleSpec[]).find(
    (handle) => handle.name === name,
  );
  if (found === undefined) throw new Error(`the file of handles of balance has no handle ${name}`);
  return found;
}

/** A showing's handle: what it lays, read off the scene, or why it is refused. */
const showing = (name: string, of: (scene: Scene) => Showing | string): BalanceHandle => ({
  ...spec(name),
  run(_args, hand) {
    const shown = of(hand.scene);
    if (typeof shown === "string") return { ok: false, reason: shown };
    hand.drawing.shows(shown, hand.version);
    return { ok: true };
  },
});

/** The handles of balance beside the shell's, in the order of their file. */
export const balanceHandles: readonly BalanceHandle[] = [
  // Their schemas hold each argument to its type.
  moveHandle(spec("choose"), (args) => ({ choose: args.option as string })),
  moveHandle(spec("order"), (args) => ({
    order: { at: args.at as number, thing: args.thing as string },
  })),
  moveHandle(spec("suppose"), (args) => ({ suppose: { thing: args.thing as string } })),
  showing("show_steps", stepsShown),
  showing("show_answer", answerShown),
];
