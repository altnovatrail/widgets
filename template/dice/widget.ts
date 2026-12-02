// The test kind as the shell takes it: its name, the version of its scene schema, its rules, its
// drawing, made by the function given so that this module names nothing of the DOM, and its one
// handle beside the shell's.
import type { Drawing, Surface, WidgetKind } from "../../shell/widget.js";
import { dice, type Move, type Scene, type State } from "./kind.js";
import { peek } from "./show.js";

/** The widget of the test kind, with its drawing made by the function given. */
export function diceWidget<D extends Drawing<Scene, State, Move>>(
  drawing: (surface: Surface<Move>) => D,
): WidgetKind<Scene, State, Move, D> {
  return { name: "dice", version: "1.0", rules: dice, drawing, handles: [peek] };
}

/** What the die's part shows of a state: every face rolled, in order. */
export const look = (state: State): string => state.rolls.join(" ");
