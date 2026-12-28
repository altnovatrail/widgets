// What the learner's touch and keys mean on the panel of cycle, with no DOM: a touch that starts
// and ends on the same target is a tap there, and each target plays one move. On a dial a clock to
// choose, anywhere in its square, plays choose, which the rules let go at a second tap; a clock's
// buttons play hop, «◀ 1» an hour back and «1 ▶» an hour on, or «◀ 5» and «5 ▶» five minutes, or,
// on a clock that turns by both, each with the minutes of its hop. On a
// wheel a day, where the scene plays choose, plays it alike; «−1», «+1» and «+7» hop the peg a day
// back, a day on and a week on, and so they do under a month's page or a strip of dates, where
// only the buttons take a tap; and on two clocks that part «◀ 1 h» and «1 h ▶» hop both. Beside a
// ring of places each button plays its jump or writes the next digit. On a page
// whose 1st a learner lays each heading, with the cell under it, plays begin. An hour, a gap, a
// hand, a sheet, a date, a heading and the peg take no tap: they are the pen's, or the state's. The
// arrows move a cursor along the targets top down, and Enter or Space taps there. What the panel
// says after a tap is the part it acted on as it stands — the clock, the day, the heading or the
// peg —, or, where the rules refuse the move, why.

import {
  type Button,
  buttonPart,
  clockPart,
  five,
  type HopMinutes,
  hourButtonPart,
  hourMinutes,
} from "../../kinds/cycle/dial.js";
import type { DriftMove } from "../../kinds/cycle/driftPlay.js";
import {
  type DialMove,
  type Move,
  onDrift,
  onPage,
  onRing,
  onWheel,
  type Scene,
  type State,
} from "../../kinds/cycle/kind.js";
import { headPart } from "../../kinds/cycle/page.js";
import type { PageMove } from "../../kinds/cycle/pagePlay.js";
import { jumpPart, roundPart } from "../../kinds/cycle/parts.js";
import type { RingMove } from "../../kinds/cycle/ringPlay.js";
import { dayPart, pegPart, buttonParts as wheelButton } from "../../kinds/cycle/wheel.js";
import type { WheelMove } from "../../kinds/cycle/wheelPlay.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import type { Box } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import type { DriftLayout } from "./drift.js";
import type { Layout } from "./layout.js";
import type { PageLayout } from "./page.js";
import type { RingLayout } from "./ring.js";
import { type Language, type Reach, refusal } from "./text.js";
import type { WheelButton, WheelLayout } from "./wheel.js";

/** What a tap lands on: its part, its box, the part it acts on and the move it plays. */
export interface Target {
  readonly id: string;
  readonly box: Box;
  /** The part the panel says after the tap: the clock, the day, the heading or the peg. */
  readonly acts: string;
  readonly move: DialMove | WheelMove | PageMove | DriftMove | RingMove;
}

/**
 * What a tap may land on a dial, in the keys' order: clock by clock in the order of the rows, a
 * clock to choose, or the buttons of a clock that turns, those of an hour first where it has both.
 */
export function targets(l: Layout): readonly Target[] {
  return l.clocks.flatMap((c): Target[] => {
    const clock = c.clock.id;
    const acts = clockPart(clock);
    if (c.chooses) return [{ id: acts, box: c.box, acts, move: { choose: clock } }];
    if (!c.turns || c.buttons === null) return [];
    const { buttons, hourButtons } = c;
    const pair = (boxes: Readonly<Record<Button, Box>>, minutes?: HopMinutes): Target[] =>
      (["back", "on"] as const).map((button) => {
        const part = minutes === hourMinutes ? hourButtonPart : buttonPart;
        const by = button === "back" ? -1 : 1;
        const hop = { clock, by, ...(minutes === undefined ? {} : { minutes }) };
        return { id: part(clock, button), box: boxes[button], acts, move: { hop } };
      });
    return hourButtons === null
      ? pair(buttons)
      : [...pair(hourButtons, hourMinutes), ...pair(buttons, five)];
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

/** What a tap may land on over a page whose 1st a learner lays: its headings, from the left. */
export const beginTargets = (l: Pick<PageLayout, "heads">): readonly Target[] =>
  l.heads.flatMap(({ day, tile }): Target[] => {
    const id = headPart(day.id);
    return tile === null ? [] : [{ id, box: tile, acts: id, move: { begin: day.id } }];
  });

/** What a tap may land on beside two clocks that part: the buttons, each hopping both an hour. */
export function driftTargets(l: Pick<DriftLayout, "buttons">): readonly Target[] {
  const { buttons } = l;
  if (buttons === null) return [];
  return (["back", "on"] as const).map((button) => ({
    id: button,
    box: buttons[button],
    acts: "wrong",
    move: { hop: { by: HOPS[button] } },
  }));
}

/** What a tap may land on beside a ring, in the keys' order: its buttons, from the top. */
export const ringTargets = (l: Pick<RingLayout, "buttons">): readonly Target[] =>
  l.buttons.map(({ id, move, box }) => ({ id, box, acts: id, move }));

/** The button of a ring a jump lands on first: its size's, the most whole rounds in it, or one on. */
function jumpButton(jump: { readonly by: number } | { readonly rounds: number }, digits: boolean) {
  if ("rounds" in jump) {
    const { rounds } = jump;
    return roundPart(rounds >= 100 ? 100 : rounds >= 10 ? 10 : 1);
  }
  return digits ? "on" : jumpPart(jump.by);
}

/**
 * The parts a move acts on, by their IDs: a lesson's next tap marks them — the clock or the day
 * chosen; on a dial the button that hops the clock the way it turns; on a wheel the button its
 * first tap lands on, «+7» for a week on or more where the scene has it, else the button of a day
 * the way the peg hops; over a page the heading the 1st is laid under. What a fork's option
 * supposes is no tap's, and marks none. Of a ring, the button of its jump, of the next digit or
 * of the most rounds in it.
 */
export function movedParts(
  stage: { readonly move: Move; readonly state?: State },
  week = false,
): readonly string[] {
  const { move } = stage;
  if ("times" in move) return ["times"];
  if ("jump" in move)
    return [jumpButton(move.jump, stage.state !== undefined && "count" in stage.state)];
  if ("choose" in move) return [clockPart(move.choose)];
  if ("begin" in move) return [headPart(move.begin)];
  if ("suppose" in move) return [];
  const { hop } = move;
  if ("clock" in hop) {
    const part = hop.minutes === hourMinutes ? hourButtonPart : buttonPart;
    return [part(hop.clock, hop.by < 0 ? "back" : "on")];
  }
  if (week && hop.by >= HOPS.week) return [wheelButton.week];
  return [hop.by < 0 ? wheelButton.back : wheelButton.on];
}

/**
 * How far a scene lets a clock turn, or two clocks that part go, in hours, or the peg hop, in days
 * or in months; none on a page's dates. A clock that turns by both hops goes as far by each as that
 * one goes: the hours, or an hour of fives.
 */
export function reachIn(scene: Scene, move: Move): Reach | undefined {
  if (onPage(scene)) return undefined;
  if (onDrift(scene)) return { hours: scene.drift.within };
  if (onRing(scene)) {
    return scene.mode === "rests"
      ? { jumps: scene.jump?.within ?? 0 }
      : { taken: scene.ring.taken ?? 0 };
  }
  if (onWheel(scene)) {
    return scene.wheel.unit === "month" ? { months: scene.reach } : { days: scene.reach };
  }
  if (scene.hours === null) return { hours: (scene.reach * scene.hop) / hourMinutes };
  const byHour = "hop" in move && "minutes" in move.hop && move.hop.minutes === hourMinutes;
  return byHour ? { hours: scene.hours } : { fives: scene.reach };
}

/**
 * What the panel says after a tap: why, where the rules refused its move, by how far the scene lets
 * it go; else the part it acted on as it stands now, by its label and its look — a clock's time
 * once turned, a day chosen, the day the peg stands on.
 */
export function tapSaid(
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
  reach?: Reach,
): string {
  if (refused !== undefined) return refusal(refused, lang, reach);
  return cursorSaid(parts.find((part) => part.id === target.acts));
}
