// What a state of a dial shows on the panel of cycle, worked out with no DOM and moving no hour,
// gap or button: each clock's hands at the time it shows now; on a clock turned from its start,
// the start's hands faded and the number of each hop written out from the rim beside the gap it
// crossed — the hours, 1 first, or the minutes, 5 first, of the first whole turn of the hand —, so
// the page shows the start, the hops counted and the end, never the time in digits; the clock
// chosen ringed; a clock supposed turned with its hour kept, its short hand left where it stood, in
// the paint of a supposition that fails, with a tag that says so; and every part with what it
// shows. A hop moves the hands from one state to the next, a hop at a time: by an hour the long hand
// runs a whole turn and the short one steps to the next number, by five minutes the long hand steps
// to the next number and the short one a twelfth as far, each hop eased at both ends, and its
// number is written as it lands.

import {
  clockPart,
  hourMinutes,
  landings,
  maxTurn,
  type Time,
  turned,
} from "../../kinds/cycle/dial.js";
import {
  chosenOf,
  type DialScene,
  hopsOf,
  type State,
  supposedOf,
} from "../../kinds/cycle/kind.js";
import { HOP_MS } from "../line/layout.js";
import { circle, type Drawn } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import {
  buttonParts,
  clockParts,
  handFigures,
  handParts,
  hopFigure,
  type LaidClock,
  type LaidGap,
  type Layout,
  offFigures,
} from "./layout.js";
import { type Language, nowLook, said } from "./text.js";

/**
 * What a state holds, as the kind reads it: each clock that turns with its hops, those it is
 * supposed turned by among them; the clock whose hour the supposition keeps; and the choice.
 */
export interface Held {
  readonly hops: ReadonlyMap<string, number>;
  readonly kept: string | null;
  readonly chosen: string | null;
}

export function heldOf(scene: DialScene, state: State): Held {
  const supposed = supposedOf(scene, state);
  const by = (id: string) => (supposed?.clock === id ? supposed.by : hopsOf(scene, state, id));
  return {
    hops: new Map((scene.turning ?? []).map((id) => [id, by(id)])),
    kept: supposed?.clock ?? null,
    chosen: chosenOf(scene, state),
  };
}

/** How far the ring round the clock chosen lies out from its rim. */
const CHOSEN_OUT = 2;

/**
 * The time a clock shows in a state: its own, turned by its hops, and on a clock supposed to keep
 * its hour the minutes alone turned; null for a "?".
 */
export function timeNow(c: LaidClock, held: Held): Time | null {
  const time = c.clock.time;
  if (time === null) return null;
  const now = turned(time, held.hops.get(c.clock.id) ?? 0, c.hop);
  return held.kept === c.clock.id ? [time[0], now[1]] : now;
}

/**
 * The gaps a clock turned crossed, its first hop's first, by its short hand where it turns by whole
 * hours and by its long one where by five minutes: on, the gap before each number it lands on;
 * back, the gap after it. They are the first whole turn's: past it the hand crosses the same gaps
 * again, where the first numbers stand.
 */
export function crossed(c: LaidClock, start: Time, by: number): LaidGap[] {
  const first = Math.max(-maxTurn, Math.min(maxTurn, by));
  return landings(start, first, c.hop).map((hour) => {
    const from = by > 0 ? turned([hour, 0], -1)[0] : hour;
    return c.gaps.find((gap) => gap.from === from) as LaidGap;
  });
}

/**
 * A state as a motion lays it at a share of its time: the hops each clock that turns has landed, and
 * the share of a hop its hands have run on their way to the next, eased, back below 0.
 */
export interface Moving {
  readonly held: Held;
  readonly turn: ReadonlyMap<string, number>;
}

/**
 * The hops a motion starts a clock from: those it stood turned, or none where a supposition of its
 * hour comes or goes, as each is played from the clock's start.
 */
const hopsFrom = (before: Held, after: Held, id: string): number =>
  (before.kept === id) === (after.kept === id) ? (before.hops.get(id) ?? 0) : 0;

/**
 * How long the motion from one state to the next lasts: a hop of `HOP_MS` for each hop a clock
 * turned, one after another, as a handle or a fork turns a clock by several, and never longer than
 * a whole turn's twelve, in which more run the faster; none where no clock turned, as at a choice.
 */
export function motionOf(before: Held, after: Held): number {
  let most = 0;
  for (const [id, hops] of after.hops) {
    most = Math.max(most, Math.abs(hops - hopsFrom(before, after, id)));
  }
  return Math.min(most, maxTurn) * HOP_MS;
}

/** What the motion from one state to the next lays at a share of its time, 0 to 1. */
export function movingAt(before: Held, after: Held, share: number): Moving {
  const hops = new Map<string, number>();
  const turn = new Map<string, number>();
  for (const [id, to] of after.hops) {
    const from = hopsFrom(before, after, id);
    const way = Math.sign(to - from);
    const count = Math.abs(to - from);
    const run = Math.min(1, Math.max(0, share)) * count;
    const landed = Math.min(count, Math.floor(run));
    hops.set(id, from + way * landed);
    turn.set(id, landed === count ? 0 : way * eased(run - landed));
  }
  return { held: { hops, kept: after.kept, chosen: after.chosen }, turn };
}

/**
 * What a state lays over the layout, in the order it is drawn: the ring round the clock chosen; on
 * each clock turned, its start's hands faded and its hops' numbers; a clock supposed to keep its
 * hour marked as one that shows no time, once its hops have landed; each clock's hands as it shows
 * now, or on their way to the next number while a hop runs, and its hub over them.
 */
export function stateLaid(
  l: Layout,
  held: Held,
  lang: Language,
  turn?: ReadonlyMap<string, number>,
): Drawn[] {
  return l.clocks.flatMap((c) => {
    const start = c.clock.time;
    const chosen =
      held.chosen === c.clock.id
        ? [circle("chosen", c.centre.x, c.centre.y, c.size / 2 + CHOSEN_OUT)]
        : [];
    if (start === null) return chosen;
    const by = held.hops.get(c.clock.id) ?? 0;
    const trail =
      by === 0
        ? []
        : [
            ...handFigures(c, start, "start"),
            ...crossed(c, start, by).map((gap, i) => hopFigure(c, gap, i + 1)),
          ];
    const on = turn?.get(c.clock.id) ?? 0;
    if (held.kept !== c.clock.id) {
      const hands = handFigures(c, turned(start, by, c.hop), null, (on * c.hop) / hourMinutes);
      return [...chosen, ...trail, ...hands];
    }
    const hands = handFigures(c, start, null, ((by + on) * c.hop) / hourMinutes, 0);
    const off = turn === undefined ? offFigures(c, said(lang).off) : [];
    return [...chosen, ...trail, ...off, ...hands];
  });
}

/**
 * Every part with what it shows of the state, clock by clock in the order of the rows: the clock
 * whole, "chosen", and a clock turned the time it shows now, one supposed to keep its hour that no
 * clock shows it; its hours and gaps; its hands where
 * they point now; its buttons.
 */
export function shownParts(l: Layout, held: Held, lang: Language): StagePart[] {
  const w = said(lang);
  return l.clocks.flatMap((c) => {
    const now = timeNow(c, held);
    const turnedFrom = (held.hops.get(c.clock.id) ?? 0) !== 0 && now !== null;
    const look = [
      ...(turnedFrom ? [nowLook(now, lang)] : []),
      ...(held.kept === c.clock.id ? [w.off] : []),
      ...(held.chosen === c.clock.id ? [w.chosen] : []),
    ].join(", ");
    return [
      ...clockParts(c, lang).map((part) => ({
        ...part,
        look: part.id === clockPart(c.clock.id) ? look : "",
      })),
      ...handParts(c, now, lang, held.kept === c.clock.id ? c.clock.time : now).map((part) => ({
        ...part,
        look: "",
      })),
      ...buttonParts(c, lang).map((part) => ({ ...part, look: "" })),
    ];
  });
}
