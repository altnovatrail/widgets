// What a state of two clocks that part shows on the panel of cycle, worked out with no DOM and
// moving no clock, line or button: each clock's hands at the time it shows after the hours gone, and
// the table written down to that hour, a line an hour from the start's. A supposition turns the
// wrong clock's hands to the time a fork's option says, and writes it in the table's last line;
// where the hours give another, the rim and that cell are in the paint of a supposition that fails.
// A hop runs both clocks at once, an hour at a time, the wrong one's long hand a little more or
// less than a whole turn, and the line is written as the hour lands. Beside them, what the solver's
// showings lay: the lines of the way, and of the answer its line and the asked clock's hands.
import { hourMinutes, maxTurn, minutesOn, type Time, timeText } from "../../kinds/cycle/dial.js";
import { type DriftClock, driftClocks, driftTime, linePart } from "../../kinds/cycle/drift.js";
import { driftFits, driftHours, driftSupposed } from "../../kinds/cycle/driftPlay.js";
import type { DriftScene } from "../../kinds/cycle/driftScene.js";
import { HOP_MS } from "../line/layout.js";
import { circle, type Drawn, rect } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import type { DaysShowing } from "./daysShown.js";
import {
  type Column,
  cellOf,
  type DriftLayout,
  driftButtonParts,
  driftClockPart,
  driftLinePart,
  driftWords,
  type LaidLine,
  wordsIn,
} from "./drift.js";
import { handFigures, handParts } from "./layout.js";
import { driftHandLabel, type Language, lineLabel, nowLook, said } from "./text.js";

/** What a state holds, as the kind reads it: the hours gone, and what the wrong clock is supposed to show. */
export interface DriftHeld {
  readonly hours: number;
  readonly supposed: { readonly time: Time; readonly fits: boolean } | null;
}

export function driftHeldOf(scene: DriftScene, state: unknown): DriftHeld {
  const time = driftSupposed(scene, state);
  return {
    hours: driftHours(scene, state),
    supposed: time === null ? null : { time, fits: driftFits(scene, state, time) },
  };
}

/**
 * What the panel lays of a state under the solver's showing: a time supposed that does not fit is let
 * go, or the answer's ring would stand round it.
 */
export const heldUnder = (held: DriftHeld, showing: unknown): DriftHeld =>
  showing === undefined || held.supposed?.fits !== false ? held : { ...held, supposed: null };

/** The time a clock shows in a state. */
export function driftNow(l: DriftLayout, held: DriftHeld, clock: DriftClock, hours = held.hours) {
  const supposed = clock === "wrong" && hours === held.hours ? held.supposed : null;
  return supposed === null ? driftTime(l.drift, clock, hours) : supposed.time;
}

/** The three texts of a line of the table, in the look given; a clock's own in another. */
function lineFigures(
  l: DriftLayout,
  line: LaidLine,
  texts: Readonly<Record<Column, string>>,
  look: (column: Column) => string,
): Drawn[] {
  return (["hours", ...driftClocks] as const).map((column) =>
    wordsIn(look(column), cellOf(line.box, column), l.text, texts[column]),
  );
}

/** The texts of the table's line of an hour as a state gives them. */
const textsOf = (l: DriftLayout, held: DriftHeld, hours: number): Record<Column, string> => ({
  hours: String(hours),
  right: timeText(driftNow(l, held, "right", hours)),
  wrong: timeText(driftNow(l, held, "wrong", hours)),
});

/** No hop runs: each clock's hands stand. */
const STILL: Turns = { right: 0, wrong: 0 };

/**
 * What a state lays over the layout, in the order it is drawn: the panel's words; the table's lines
 * down to the hours gone; the wrong clock marked where its time supposed is none of the hours'; and
 * each clock's hands, or while a hop runs their way on, in hours of the face, back below 0.
 */
export function driftLaid(
  l: DriftLayout,
  held: DriftHeld,
  lang: Language,
  turns: Turns = STILL,
): Drawn[] {
  const off = held.supposed !== null && !held.supposed.fits;
  const lines = l.lines.slice(0, held.hours + 1).flatMap((line) => {
    const last = off && line.hours === held.hours;
    const cell = cellOf(line.box, "wrong");
    const mark = last
      ? [rect("off-tag", cell.x + 2, cell.y + 1, cell.width - 4, cell.height - 2, 4)]
      : [];
    const look = (column: Column) => (last && column === "wrong" ? "off-text" : "table-text");
    return [...mark, ...lineFigures(l, line, textsOf(l, held, line.hours), look)];
  });
  const { wrong } = l.clocks;
  const rim = off ? [circle("off-rim", wrong.centre.x, wrong.centre.y, wrong.size / 2)] : [];
  const hands = driftClocks.flatMap((clock) =>
    handFigures(l.clocks[clock], driftNow(l, held, clock), null, turns[clock]),
  );
  return [...driftWords(l, lang), ...lines, ...rim, ...hands];
}

/** How long the motion from one state to the next lasts: a hop's time for each hour. */
export const driftMotionOf = (before: DriftHeld, after: DriftHeld): number =>
  Math.abs(after.hours - before.hours) * HOP_MS;

/** How far each clock's hands have run from the hour landed, in hours of the face, back below 0. */
export type Turns = Readonly<Record<DriftClock, number>>;

/** The hours of the face from one time to another, the shorter way round, back below 0. */
function hoursBetween(from: Time, to: Time): number {
  const on = minutesOn(from, to) / hourMinutes;
  return on > maxTurn / 2 ? on - maxTurn : on;
}

/**
 * A state as a motion lays it at a share of its time, 0 to 1: the hours landed, and how far each
 * clock has run on the next, the wrong one in the last of them to the time a state supposes.
 */
export function driftMovingAt(
  l: DriftLayout,
  before: DriftHeld,
  after: DriftHeld,
  share: number,
): { readonly held: DriftHeld; readonly turns: Turns } {
  const hours = after.hours - before.hours;
  const run = Math.min(1, Math.max(0, share)) * Math.abs(hours);
  const landed = Math.floor(run);
  const way = Math.sign(hours);
  if (landed >= Math.abs(hours)) return { held: after, turns: { right: 0, wrong: 0 } };
  const held = { hours: before.hours + way * landed, supposed: null };
  const next = held.hours + way === after.hours ? after : { ...held, hours: held.hours + way };
  const p = eased(run - landed);
  const wrong = hoursBetween(driftNow(l, held, "wrong"), driftNow(l, next, "wrong"));
  return { held, turns: { right: way * p, wrong: wrong * p } };
}

/**
 * Every part with what it shows of the state: each clock, its time now, and its two hands; each line
 * of the table, its two times once it is written; the buttons.
 */
export function driftShownParts(l: DriftLayout, held: DriftHeld, lang: Language): StagePart[] {
  const w = said(lang);
  const off = held.supposed !== null && !held.supposed.fits;
  return [
    ...driftClocks.flatMap((clock): StagePart[] => {
      const now = driftNow(l, held, clock);
      const look = [nowLook(now, lang), ...(off && clock === "wrong" ? [w.off] : [])].join(", ");
      return [
        { ...driftClockPart(l, clock, lang), look },
        ...handParts(l.clocks[clock], now, lang).map((part, i) => ({
          ...part,
          label: driftHandLabel(clock, i === 0 ? "short" : "long", lang),
          look: "",
        })),
      ];
    }),
    ...l.lines.map((line): StagePart => {
      const { right, wrong } = textsOf(l, held, line.hours);
      const last = line.hours === held.hours;
      const look = [right, wrong, ...(last && off ? [w.off] : [])].join(", ");
      const part = driftLinePart(line, lineLabel(line.hours, lang));
      return { ...part, look: line.hours <= held.hours ? look : "" };
    }),
    ...driftButtonParts(l, lang).map((part) => ({ ...part, look: "" })),
  ];
}

/** The way of a goal: each line of the table down to the hour it counts, or a reason. */
export function driftWay(scene: DriftScene): DaysShowing | string {
  if (scene.hours === null) return "no-goal";
  const landed = Array.from({ length: scene.hours }, (_, i) => ({
    part: linePart(i + 1),
    hop: i + 1,
  }));
  return { landed, framed: [] };
}

/** The answer of a goal: the line of its hour, whole; or a reason. */
export function driftAnswer(scene: DriftScene): DaysShowing | string {
  if (scene.hours === null) return "no-goal";
  return { landed: [], framed: [linePart(scene.hours)] };
}

/**
 * What a showing lays: each line of the way written in the solver's green over the state's own, with
 * no ring, as rings round lines this close would cross each other's times; and the line of the
 * answer ringed, written in that green where the state has not written it yet.
 */
export function driftShownLaid(
  l: DriftLayout,
  held: DriftHeld,
  showing: DaysShowing,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const way = new Set(showing.landed.map((landed) => landed.part));
  const framed = new Set(showing.framed);
  const figures = l.lines.flatMap((line) => {
    const id = linePart(line.hours);
    if (!way.has(id) && !(framed.has(id) && line.hours > held.hours)) return [];
    const b = line.box;
    return [
      rect("way-line", b.x + 1, b.y + 1, b.width - 2, b.height - 1, 0),
      ...lineFigures(l, line, textsOf(l, { ...held, supposed: null }, line.hours), () => "way-hop"),
    ];
  });
  return { figures, marks: showing.framed.map((id) => ({ id, kind: "answer" })) };
}
