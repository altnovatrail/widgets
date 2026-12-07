// What the learner's touch and keys mean on the panel of a dial, with no DOM: a touch that starts
// and ends on the same target is a tap there, and each target plays one move. A clock to choose,
// anywhere in its square, plays choose, which the rules let go at a second tap; a clock's buttons
// play hop, «◀ 1» an hour back and «1 ▶» an hour on. An hour, a gap and a hand take no tap: they
// are the pen's. The arrows move a cursor along the targets in the order of the rows, top down,
// and Enter or Space taps there. What the panel says after a tap is the clock it acted on as it
// stands, or, where the rules refuse the move, why.

import { clockPart } from "../../kinds/cycle/dial.js";
import type { DialMove, Move } from "../../kinds/cycle/kind.js";
import type { Box } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import { buttonPart, type Layout } from "./layout.js";
import { type Language, refusal } from "./text.js";

/** What a tap lands on: its part, its box, the clock it acts on and the move it plays. */
export interface Target {
  readonly id: string;
  readonly box: Box;
  readonly clock: string;
  readonly move: DialMove;
}

/**
 * What a tap may land on, in the keys' order: clock by clock in the order of the rows, a clock to
 * choose, or the two buttons of a clock that turns.
 */
export function targets(l: Layout): readonly Target[] {
  return l.clocks.flatMap((c): Target[] => {
    const clock = c.clock.id;
    if (c.chooses) return [{ id: clockPart(clock), box: c.box, clock, move: { choose: clock } }];
    if (!c.turns || c.buttons === null) return [];
    const { back, on } = c.buttons;
    return [
      { id: buttonPart(clock, "back"), box: back, clock, move: { hop: { clock, by: -1 } } },
      { id: buttonPart(clock, "on"), box: on, clock, move: { hop: { clock, by: 1 } } },
    ];
  });
}

/**
 * The parts a move of a dial acts on, by their IDs: a lesson's next tap marks them — the clock
 * chosen, or the button that hops the clock the way it turns; none for a move of a wheel's peg.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("choose" in move) return [clockPart(move.choose)];
  const { hop } = move;
  return "clock" in hop ? [buttonPart(hop.clock, hop.by < 0 ? "back" : "on")] : [];
}

/**
 * What the panel says after a tap: why, where the rules refused its move; else the clock it acted
 * on as it stands now, by its label and its look — the time it shows once turned, or chosen.
 */
export function tapSaid(
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
): string {
  if (refused !== undefined) return refusal(refused, lang);
  return cursorSaid(parts.find((part) => part.id === clockPart(target.clock)));
}
