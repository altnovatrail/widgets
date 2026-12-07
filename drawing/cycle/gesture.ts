// What the learner's touch and keys mean on the panel of cycle, with no DOM: a touch that starts
// and ends on the same target is a tap there, and each target plays one move. On a dial a clock to
// choose, anywhere in its square, plays choose, which the rules let go at a second tap; a clock's
// buttons play hop, «◀ 1» an hour back and «1 ▶» an hour on. On a wheel a day, where the scene
// plays choose, plays it alike; «−1», «+1» and «+7» hop the peg a day back, a day on and a week on,
// and so they do under a month's page or a strip of dates, where only the buttons take a tap. An
// hour, a gap, a hand, a sheet, a date, a heading and the peg take no tap: they are the pen's, or
// the state's. The arrows move a cursor along the targets top down, and Enter or Space taps there.
// What the panel says after a tap is the part it acted on as it stands — the clock, the day or the
// peg —, or, where the rules refuse the move, why.

import { clockPart } from "../../kinds/cycle/dial.js";
import type { DialMove, Move } from "../../kinds/cycle/kind.js";
import { dayPart, pegPart, buttonParts as wheelButton } from "../../kinds/cycle/wheel.js";
import type { WheelMove } from "../../kinds/cycle/wheelPlay.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import type { Box } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import { buttonPart, type Layout } from "./layout.js";
import { type Language, refusal } from "./text.js";
import type { WheelButton, WheelLayout } from "./wheel.js";

/** What a tap lands on: its part, its box, the part it acts on and the move it plays. */
export interface Target {
  readonly id: string;
  readonly box: Box;
  /** The part the panel says after the tap: the clock, the day or the peg. */
  readonly acts: string;
  readonly move: DialMove | WheelMove;
}

/**
 * What a tap may land on a dial, in the keys' order: clock by clock in the order of the rows, a
 * clock to choose, or the two buttons of a clock that turns.
 */
export function targets(l: Layout): readonly Target[] {
  return l.clocks.flatMap((c): Target[] => {
    const clock = c.clock.id;
    const acts = clockPart(clock);
    if (c.chooses) return [{ id: acts, box: c.box, acts, move: { choose: clock } }];
    if (!c.turns || c.buttons === null) return [];
    const { back, on } = c.buttons;
    return [
      { id: buttonPart(clock, "back"), box: back, acts, move: { hop: { clock, by: -1 } } },
      { id: buttonPart(clock, "on"), box: on, acts, move: { hop: { clock, by: 1 } } },
    ];
  });
}

/** The days each button under a wheel hops the peg by. */
const HOPS: Readonly<Record<WheelButton, number>> = { back: -1, on: 1, week: 7 };

/**
 * What a tap may land on a wheel, in the keys' order: the days from the top, clockwise, where the
 * scene plays choose; then the buttons under the wheel, where it plays the hop.
 */
export function wheelTargets(scene: WheelScene, l: WheelLayout): readonly Target[] {
  const days = scene.choose
    ? l.days.map(({ day, box }): Target => {
        const id = dayPart(day.id);
        return { id, box, acts: id, move: { choose: day.id } };
      })
    : [];
  return [...days, ...pageTargets(l)];
}

/**
 * What a tap may land on under a month's page or a strip of dates, or under a wheel, in the keys'
 * order: the buttons, each hopping the peg, where the scene plays the hop.
 */
export const pageTargets = (l: Pick<WheelLayout, "buttons">): readonly Target[] =>
  l.buttons.map(
    ({ button, box }): Target => ({
      id: wheelButton[button],
      box,
      acts: pegPart,
      move: { hop: { by: HOPS[button] } },
    }),
  );

/**
 * The parts a move acts on, by their IDs: a lesson's next tap marks them — the clock or the day
 * chosen; on a dial the button that hops the clock the way it turns; on a wheel the button its
 * first tap lands on, «+7» for a week on or more where the scene has it, else the button of a day
 * the way the peg hops.
 */
export function movedParts(stage: { readonly move: Move }, week = false): readonly string[] {
  const { move } = stage;
  if ("choose" in move) return [clockPart(move.choose)];
  const { hop } = move;
  if ("clock" in hop) return [buttonPart(hop.clock, hop.by < 0 ? "back" : "on")];
  if (week && hop.by >= HOPS.week) return [wheelButton.week];
  return [hop.by < 0 ? wheelButton.back : wheelButton.on];
}

/**
 * What the panel says after a tap: why, where the rules refused its move; else the part it acted
 * on as it stands now, by its label and its look — a clock's time once turned, a day chosen, the
 * day the peg stands on.
 */
export function tapSaid(
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
): string {
  if (refused !== undefined) {
    const peg = "hop" in target.move && !("clock" in target.move.hop);
    return refusal(refused, lang, peg);
  }
  return cursorSaid(parts.find((part) => part.id === target.acts));
}
