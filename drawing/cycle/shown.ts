// The solver's showings on the panel of a dial of cycle, worked out with no DOM from the scene's
// goal as the kind reads it, with no search: the way — on the clock the goal counts its hours from,
// each hour the short hand lands on, a hop an hour from the time it shows at its start, ringed and
// numbered in turn out from the rim beside it, as a finger hops from number to number —; and the
// answer — the time asked laid as faded hands in the solver's green on the "?" that closes a row,
// or on the clock the goal counts from where it turns or no clock to choose answers, and the clock
// to choose that shows it, or the clock a goal reads, ringed; of how long, the hands of the time
// counted to on the clock counted from and the hour its last hop lands on ringed with the count.
// The parts under a showing say it. No showing moves a part or asks a height; a wheel's, a page's
// and a strip's scenes have none of these.

import { clockPart, hourPart, landings, type Time, timeShown } from "../../kinds/cycle/dial.js";
import type { DialScene, Scene } from "../../kinds/cycle/kind.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { handFigures, type Layout, onDial, wayFigure } from "./layout.js";
import { answerLook, type Language, wayLook } from "./text.js";

/** An hour of the way: the clock, the hour the short hand lands on, and the hop that lands there, from 1. */
export interface Ring {
  readonly clock: string;
  readonly hour: number;
  readonly hop: number;
}

/** What the tutor shows: the hours of the way ringed, the answer's hands on a clock, the clocks ringed. */
export interface Showing {
  readonly way: readonly Ring[];
  readonly hands: { readonly clock: string; readonly time: Time } | null;
  readonly framed: readonly string[];
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = { way: [], hands: null, framed: [] };

/**
 * The scene's dial and the goal it counts hours by, from the clock it counts from: the hours that
 * clock's start lands on, a hop an hour. A reason in place of it: no dial, `no-dial`; no goal,
 * `no-goal`; a goal that counts no hours — it reads a clock or names a time —, or counts them from
 * a clock to choose, whose hours the panel lays no ring on, `no-hops`.
 */
function counted(scene: Scene): { dial: DialScene; from: string; lands: number[] } | string {
  if (!onDial(scene)) return "no-dial";
  const { goal, by, dial, among } = scene;
  if (goal === null) return "no-goal";
  if (!("from" in goal) || by === null || among?.includes(goal.from) === true) return "no-hops";
  return { dial: scene, from: goal.from, lands: landings(timeShown(dial, goal.from), by) };
}

/** The way the goal counts its hours: each hour the hand lands on, numbered from 1. */
export function wayShown(scene: Scene): Showing | string {
  const found = counted(scene);
  if (typeof found === "string") return found;
  const way = found.lands.map((hour, i) => ({ clock: found.from, hour, hop: i + 1 }));
  return { ...NOTHING, way };
}

/**
 * The goal's answer: the time asked as faded hands on the "?" that closes a row, or on the clock
 * counted from where it turns or no clock to choose answers; the clock to choose that shows it, or
 * else the clock a goal reads, ringed; of how long, the time counted to on the clock counted from
 * and its last hop's hour ringed with the count. Refused with no dial, `no-dial`, and with no goal,
 * `no-goal`.
 */
export function answerShown(scene: Scene): Showing | string {
  if (!onDial(scene)) return "no-dial";
  const { goal, time, answer, turning, dial } = scene;
  if (goal === null) return "no-goal";
  const framed = answer === null ? (goal.asks === "read" ? [goal.clock] : []) : [answer];
  if (goal.asks === "next" && time !== null) {
    return { ...NOTHING, hands: { clock: goal.asked, time }, framed };
  }
  if (goal.asks === "how-long") {
    const found = counted(scene);
    const last = typeof found === "string" ? [] : found.lands.slice(-1);
    return {
      way: last.map((hour) => ({ clock: goal.from, hour, hop: scene.by ?? 0 })),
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

/** Two showings of one version together: each hour and clock once, the answer's hands the last's. */
export function joined(before: Showing, showing: Showing): Showing {
  return {
    way: both(before.way, showing.way, ringKey),
    hands: showing.hands ?? before.hands,
    framed: both(before.framed, showing.framed),
  };
}

/**
 * What a showing lays on a dial: the answer's hands faded on their clock and the number of each hop
 * of the way out from the rim; and its marks, each hour of the way ringed and each clock framed. A
 * clock the dial lacks, or an hour of a clock to choose, which the panel lays none of, lays nothing.
 */
export function shownLaid(
  l: Layout,
  showing: Showing,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const clocks = new Map(l.clocks.map((c) => [c.clock.id, c] as const));
  const hands = showing.hands;
  const on = hands === null ? undefined : clocks.get(hands.clock);
  const figures = [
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
 * The parts with what a showing says of each, after what the state says: an hour of the way "hop
 * shown 2", a clock framed "answer", the clock the answer's hands lie on "answer 1:30".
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
  for (const ring of showing.way) add(ringKey(ring), wayLook(ring.hop, lang));
  for (const clock of showing.framed) add(clockPart(clock), answerLook(null, lang));
  if (showing.hands !== null) {
    add(clockPart(showing.hands.clock), answerLook(showing.hands.time, lang));
  }
  return parts.map((part) => {
    const words = said.get(part.id);
    if (words === undefined) return part;
    return { ...part, look: part.look === "" ? words : `${part.look}, ${words}` };
  });
}
