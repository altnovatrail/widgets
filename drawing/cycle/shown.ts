// The solver's showings on the panel of a dial of cycle, worked out with no DOM from the scene's
// goal as the kind reads it, with no search: the way — on the clock the goal counts from, each
// number a hand lands on from the time it shows at its start, the short hand's an hour a hop, or
// the long hand's five minutes a hop round its first whole turn, ringed and numbered out from the
// rim beside it by the hours or the minutes so far, as a finger hops from number to number —; and
// the answer — the time asked laid as faded hands in the solver's green on the "?" that closes a
// row, or on the clock the goal counts from where it turns or no clock to choose answers, and the
// clock to choose that shows it, or the clock a goal reads, ringed; of how long, the hands of the
// time counted to on the clock counted from and, of whole hours, the hour its last hop lands on
// ringed with the count. On a clock that turns by both hops the way's whole hours are a count
// beside its round, and its rings the fives past them. A wheel's, a page's and a strip's showings
// are daysShown.ts's, and those of two clocks that part driftShowing.ts's, and a ring's
// ringShowing.ts's, held here beside a dial's. The parts under a showing say it. No showing moves a
// part or asks a height.

import {
  clockPart,
  type HopMinutes,
  hourMinutes,
  hourPart,
  landings,
  maxTurn,
  type Time,
  timeShown,
  turned,
} from "../../kinds/cycle/dial.js";
import {
  type DialScene,
  onDrift,
  onPage,
  onRing,
  onWheel,
  type Scene,
} from "../../kinds/cycle/kind.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import {
  type DaysShowing,
  type Landed,
  pageAnswer,
  pageWay,
  wheelAnswer,
  wheelWay,
} from "./daysShown.js";
import { driftAnswer, driftWay } from "./driftShowing.js";
import { counted, handFigures, hoursFigure, type Layout, wayFigure } from "./layout.js";
import { ringAnswered, ringWay } from "./ringShowing.js";
import { answerLook, type Language, wayHoursLook, wayLook } from "./text.js";

/**
 * A number of the way: the clock, the number of its face a hand lands on, the count there — the
 * hours so far, from 1, or the minutes, from 5 — and what it counts.
 */
export interface Ring {
  readonly clock: string;
  readonly hour: number;
  readonly hop: number;
  readonly each: HopMinutes;
}

/**
 * What the tutor shows: on a dial the hours of the way ringed, the whole hours of the way of a clock
 * that turns by both hops, on above 0 and back below, and the answer's hands on a clock; on
 * a wheel, a page or a strip the days or dates the way lands on; and the parts the answer rings, a
 * clock, a day, a date or a heading.
 */
export interface Showing extends DaysShowing {
  readonly way: readonly Ring[];
  readonly hours: { readonly clock: string; readonly by: number } | null;
  readonly hands: { readonly clock: string; readonly time: Time } | null;
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = { way: [], hours: null, hands: null, framed: [], landed: [] };

/** A wheel's or a page's showing, or the reason it is refused, as a showing of the panel. */
const ofDays = (shown: DaysShowing | string): Showing | string =>
  typeof shown === "string" ? shown : { ...NOTHING, ...shown };

/**
 * The clock the scene's goal counts from and the numbers of its face a hand lands on from its start:
 * the short hand's, a hop an hour, or the long hand's, a hop five minutes, round its first whole
 * turn alone, as past it the hand lands on the same numbers again; on a clock that turns by both
 * hops the fives past the whole hours, which are counted apart. A reason in place of it: no goal,
 * `no-goal`; a goal that counts nothing — it reads a clock or names a time —, or counts from a clock
 * to choose, whose hours the panel lays no ring on, `no-hops`.
 */
function landed(scene: DialScene): { from: string; lands: number[] } | string {
  const { goal, by, each, dial, among } = scene;
  if (goal === null) return "no-goal";
  if (!("from" in goal) || by === null || among?.includes(goal.from) === true) return "no-hops";
  const first = Math.max(-maxTurn, Math.min(maxTurn, by));
  const start = turned(timeShown(dial, goal.from), scene.byHours);
  return { from: goal.from, lands: landings(start, first, each) };
}

/** The way the goal counts: each number of a face, day or date it lands on, with the count there. */
export function wayShown(scene: Scene): Showing | string {
  if (onWheel(scene)) return ofDays(wheelWay(scene));
  if (onPage(scene)) return ofDays(pageWay(scene));
  if (onDrift(scene)) return ofDays(driftWay(scene));
  if (onRing(scene)) return ofDays(ringWay(scene));
  const found = landed(scene);
  if (typeof found === "string") return found;
  const { each, byHours } = scene;
  const way = found.lands.map((hour, i) => ({
    clock: found.from,
    hour,
    hop: counted(each, i + 1),
    each,
  }));
  const hours = byHours === 0 ? null : { clock: found.from, by: byHours };
  return { ...NOTHING, way, hours };
}

/**
 * The goal's answer: the time asked as faded hands on the "?" that closes a row, or on the clock
 * counted from where it turns or no clock to choose answers; the clock to choose that shows it, or
 * else the clock a goal reads, ringed; of how long, the time counted to on the clock counted from
 * and, of whole hours, its last hop's hour ringed with the count; on a wheel, a page or a strip the
 * day or the date asked; of two clocks that part the table's line of the hour; of a ring the place.
 * Refused with no goal, `no-goal`.
 */
export function answerShown(scene: Scene): Showing | string {
  if (onWheel(scene)) return ofDays(wheelAnswer(scene));
  if (onPage(scene)) return ofDays(pageAnswer(scene));
  if (onDrift(scene)) return ofDays(driftAnswer(scene));
  if (onRing(scene)) return ofDays(ringAnswered(scene));
  const { goal, time, answer, turning, dial, each } = scene;
  if (goal === null) return "no-goal";
  const framed = answer === null ? (goal.asks === "read" ? [goal.clock] : []) : [answer];
  if (goal.asks === "next" && time !== null) {
    return { ...NOTHING, hands: { clock: goal.asked, time }, framed };
  }
  if (goal.asks === "how-long") {
    // The minutes' end is where the long hand of the time counted to points, with no count beside
    // it: past a whole turn the number would say another.
    const found = each === hourMinutes ? landed(scene) : "";
    const last = typeof found === "string" ? [] : found.lands.slice(-1);
    return {
      ...NOTHING,
      way: last.map((hour) => ({ clock: goal.from, hour, hop: scene.by ?? 0, each })),
      hands: { clock: goal.from, time: timeShown(dial, goal.to) },
      framed,
    };
  }
  const lays = "from" in goal && (turning?.includes(goal.from) === true || answer === null);
  const hands = lays && time !== null ? { clock: goal.from, time } : null;
  return { ...NOTHING, hands, framed };
}

/** The members of two lists, each once, the first's order kept. */
const both = <T>(a: readonly T[], b: readonly T[], key: (one: T) => string = String): T[] => {
  const seen = new Set(a.map(key));
  return [...a, ...b.filter((one) => !seen.has(key(one)))];
};

const ringKey = (ring: Ring): string => hourPart(ring.clock, ring.hour);
const landedKey = (landed: Landed): string => `${landed.part} ${landed.hop}`;

/** Two showings of one version together: each hour, landing and part once, the answer's hands the last's. */
export function joined(before: Showing, showing: Showing): Showing {
  return {
    way: both(before.way, showing.way, ringKey),
    hours: showing.hours ?? before.hours,
    hands: showing.hands ?? before.hands,
    framed: both(before.framed, showing.framed),
    landed: both(before.landed, showing.landed, landedKey),
  };
}

/**
 * What a showing lays on a dial: the answer's hands faded on their clock, the number of each hop
 * of the way out from the rim and the count of its whole hours; and its marks, each hour of the way ringed and each clock framed. A
 * clock the dial lacks, or an hour of a clock to choose, which the panel lays none of, lays nothing.
 */
export function shownLaid(
  l: Layout,
  showing: Showing,
  lang: Language,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const clocks = new Map(l.clocks.map((c) => [c.clock.id, c] as const));
  const { hands, hours } = showing;
  const on = hands === null ? undefined : clocks.get(hands.clock);
  const by = hours === null ? undefined : clocks.get(hours.clock);
  const figures = [
    ...(hours === null || by === undefined ? [] : hoursFigure(by, "way", hours.by, lang)),
    ...(hands === null || on === undefined ? [] : handFigures(on, hands.time, "answer-hand")),
    ...showing.way.flatMap((ring) => {
      const c = clocks.get(ring.clock);
      return c === undefined || c.hours.length === 0 ? [] : [wayFigure(c, ring.hour, ring.hop)];
    }),
  ];
  const marks: Mark[] = [
    ...showing.way.map((ring) => ({ id: ringKey(ring), kind: "way" })),
    ...showing.framed.map((clock) => ({ id: clockPart(clock), kind: "answer" })),
  ];
  return { figures, marks };
}

/**
 * The parts with what a showing says of each, after what the state says: an hour, a day or a date
 * of the way "hop shown 2", a day landed on twice "hop shown 1, hop shown 8", a part framed — a
 * clock, a day, a date, a heading — "answer", the clock the answer's hands lie on "answer 1:30".
 */
export function shownSaid(
  parts: readonly StagePart[],
  showing: Showing,
  lang: Language,
): StagePart[] {
  const said = new Map<string, string>();
  const add = (id: string, words: string) => {
    const had = said.get(id);
    said.set(id, had === undefined ? words : `${had}, ${words}`);
  };
  if (showing.hours !== null) {
    add(clockPart(showing.hours.clock), wayHoursLook(showing.hours.by, lang));
  }
  for (const ring of showing.way) add(ringKey(ring), wayLook(ring.hop, lang, ring.each));
  for (const landed of showing.landed) add(landed.part, wayLook(landed.hop, lang));
  // A part framed is a clock of a dial by its part, or a day, a date or a heading by theirs.
  for (const part of showing.framed) add(part, answerLook(null, lang));
  if (showing.hands !== null) {
    add(clockPart(showing.hands.clock), answerLook(showing.hands.time, lang));
  }
  return parts.map((part) => {
    const words = said.get(part.id);
    if (words === undefined) return part;
    return { ...part, look: part.look === "" ? words : `${part.look}, ${words}` };
  });
}
