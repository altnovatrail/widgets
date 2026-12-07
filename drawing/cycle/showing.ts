// What a state of a dial shows on the panel of cycle, worked out with no DOM and moving no hour,
// gap or button: each clock's hands at the time it shows now; on a clock turned from its start,
// the start's hands faded and the number of each hop written out from the rim beside the gap it
// crossed, 1 first, so the page shows the start, the hops counted and the end, never the time in
// digits; the clock chosen ringed; and every part with what it shows.

import { clockPart, landings, type Time, turned } from "../../kinds/cycle/dial.js";
import { chosenOf, type DialScene, hopsOf, type State } from "../../kinds/cycle/kind.js";
import { circle, type Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  buttonParts,
  clockParts,
  handFigures,
  handParts,
  hopFigure,
  type LaidClock,
  type LaidGap,
  type Layout,
} from "./layout.js";
import { type Language, nowLook, said } from "./text.js";

/** What a state holds, as the kind reads it: each clock that turns with its hours, and the choice. */
export interface Held {
  readonly hops: ReadonlyMap<string, number>;
  readonly chosen: string | null;
}

export const heldOf = (scene: DialScene, state: State): Held => ({
  hops: new Map((scene.turning ?? []).map((id) => [id, hopsOf(scene, state, id)])),
  chosen: chosenOf(scene, state),
});

/** How far the ring round the clock chosen lies out from its rim. */
const CHOSEN_OUT = 2;

/** The time a clock shows in a state: its own, turned by its hops; null for a "?". */
export function timeNow(c: LaidClock, held: Held): Time | null {
  const time = c.clock.time;
  return time === null ? null : turned(time, held.hops.get(c.clock.id) ?? 0);
}

/**
 * The gaps a clock turned by whole hours crossed, its first hop's first: on, the gap before each
 * hour it lands on; back, the gap after it.
 */
export function crossed(c: LaidClock, start: Time, by: number): LaidGap[] {
  return landings(start, by).map((hour) => {
    const from = by > 0 ? turned([hour, 0], -1)[0] : hour;
    return c.gaps.find((gap) => gap.from === from) as LaidGap;
  });
}

/**
 * What a state lays over the layout, in the order it is drawn: the ring round the clock chosen; on
 * each clock turned, its start's hands faded and its hops' numbers; each clock's hands as it shows
 * now and its hub over them.
 */
export function stateLaid(l: Layout, held: Held): Drawn[] {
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
            ...handFigures(c, start, true),
            ...crossed(c, start, by).map((gap, i) => hopFigure(c, gap, i + 1)),
          ];
    return [...chosen, ...trail, ...handFigures(c, turned(start, by), false)];
  });
}

/**
 * Every part with what it shows of the state, clock by clock in the order of the rows: the clock
 * whole, "chosen", and a clock turned the time it shows now; its hours and gaps; its hands where
 * they point now; its buttons.
 */
export function shownParts(l: Layout, held: Held, lang: Language): StagePart[] {
  const w = said(lang);
  return l.clocks.flatMap((c) => {
    const now = timeNow(c, held);
    const turnedFrom = (held.hops.get(c.clock.id) ?? 0) !== 0 && now !== null;
    const look = [
      ...(turnedFrom ? [nowLook(now, lang)] : []),
      ...(held.chosen === c.clock.id ? [w.chosen] : []),
    ].join(", ");
    return [
      ...clockParts(c, lang).map((part) => ({
        ...part,
        look: part.id === clockPart(c.clock.id) ? look : "",
      })),
      ...handParts(c, now, lang).map((part) => ({ ...part, look: "" })),
      ...buttonParts(c, lang).map((part) => ({ ...part, look: "" })),
    ];
  });
}
