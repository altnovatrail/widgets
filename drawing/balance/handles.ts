// The handles of balance beside the shell's, all of the class solve: the taps of the panel — an
// option or a number of Pip's box chosen, a thing put on the row of the chain, a number written in
// a shape — as the learner makes them, and the moves a lesson's fork makes by its options — a thing
// supposed, a shape taken off both sides of a row, a shape or a number supposed off one side —; and
// the solver's showings read off the scene: what the balances tell, the shapes' numbers and the
// answer. The kind has no handle of the class show of its own: the shell's highlight shows a part.
import file from "../../kinds/balance/balance.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import { isRows, placePart } from "../../kinds/balance/parts.js";
import type { Hand, Handle } from "../../shell/widget.js";
import { moveHandle, specIn } from "../handles.js";
import { answerShown, type Showing, type Showings, stepsShown, valuesShown } from "./answer.js";

/** A handle of balance, which acts with a panel that lays the solver's showings. */
export type BalanceHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of balance's handles lists it. */
export const spec = specIn("balance", file);

/**
 * Whether the lesson's step hides the row of the chain: the scene lays one on balances, and the
 * widget's parts, once laid, name no place of it. Parts not laid yet leave it shown.
 */
const rowHidden = (hand: Hand<Scene, State, Move, Showings>): boolean =>
  hand.scene.places > 0 &&
  !isRows(hand.scene) &&
  hand.parts.length > 0 &&
  !hand.parts.includes(placePart(1));

/**
 * A showing's handle: what it lays, read off the scene, or why it is refused. While the step hides
 * the row, what lies on the row is no part of the widget, so the showing lays none of it, and an
 * answer that is the chain alone, with nothing else to lay, is refused `row-hidden`.
 */
const showing = (name: string, of: (scene: Scene) => Showing | string): BalanceHandle => ({
  ...spec(name),
  run(_args, hand) {
    const laid = of(hand.scene);
    if (typeof laid === "string") return { ok: false, reason: laid };
    if (!rowHidden(hand) || laid.row.length === 0) {
      hand.drawing.shows(laid, hand.version);
      return { ok: true };
    }
    if (laid.pans.length === 0 && laid.options.length === 0) {
      return { ok: false, reason: "row-hidden" };
    }
    hand.drawing.shows({ ...laid, row: [] }, hand.version);
    return { ok: true };
  },
});

/**
 * Puts a thing on a place of the row, as the learner's two taps do; refused as `bad-arguments`
 * while the lesson's step hides the row, whose places are none of the widget's parts.
 */
const order: BalanceHandle = {
  ...spec("order"),
  run(args, hand) {
    if (rowHidden(hand)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ order: { at: args.at as number, thing: args.thing as string } });
    return taken.ok ? { ok: true } : taken;
  },
};

/** The handles of balance beside the shell's, in the order of their file. */
export const balanceHandles: readonly BalanceHandle[] = [
  // Their schemas hold each argument to its type, and each of two forms to its members.
  moveHandle(spec("choose"), (args) =>
    args.number === undefined
      ? { choose: args.option as string }
      : { choose: args.number as number },
  ),
  order,
  moveHandle(spec("swap"), (args) => ({
    swap: { shape: args.shape as string, number: args.number as number },
  })),
  moveHandle(spec("take"), (args) => ({
    take: { thing: args.thing as string, row: args.row as number },
  })),
  moveHandle(
    spec("suppose"),
    (args): Move =>
      args.thing === undefined
        ? {
            suppose: {
              take: args.take as string | number,
              from: args.from as "left" | "right",
              row: args.row as number,
            },
          }
        : { suppose: { thing: args.thing as string } },
  ),
  showing("show_steps", stepsShown),
  showing("show_values", valuesShown),
  showing("show_answer", answerShown),
];
