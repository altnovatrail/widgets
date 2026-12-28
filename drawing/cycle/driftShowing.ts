// What a state of two clocks that part shows on the panel of cycle, worked out with no DOM and
// moving no clock, line or button: each clock's hands at the time it shows after the hours gone, and
// the table written down to that hour, a line an hour from the start's. A supposition turns the
// wrong clock's hands to the time a fork's option says, and writes it in the table's last line;
// where the hours give another, the rim and that cell are in the paint of a supposition that fails.
// Two wrong clocks are supposed so many minutes apart, in the last line's cell of them alone. A hop
// runs both clocks at once, an hour at a time, the wrong one's long hand a little more or less than
// a whole turn, and the line is written as the hour lands. Beside them, what the solver's showings
// lay: the lines of the way, and of the answer its line and the asked clock's hands.
import { hourMinutes, maxTurn, minutesOn, type Time, timeText } from "../../kinds/cycle/dial.js";
import { type DriftClock, driftApart, driftTime, linePart } from "../../kinds/cycle/drift.js";
import {
  apartFits,
  apartSupposed,
  driftFits,
  driftHours,
  driftSupposed,
} from "../../kinds/cycle/driftPlay.js";
import type { DriftScene } from "../../kinds/cycle/driftScene.js";
import { HOP_MS } from "../line/layout.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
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
  laidClock,
} from "./drift.js";
import { handFigures, handParts } from "./layout.js";
import { apartLook, driftHandLabel, type Language, lineLabel, nowLook, said } from "./text.js";

/**
 * What a state holds, as the kind reads it: the hours gone, and what the wrong clock is supposed to
 * show, or the minutes two wrong ones are supposed apart.
 */
export interface DriftHeld {
  readonly hours: number;
  readonly supposed:
    | { readonly time: Time; readonly fits: boolean }
    | { readonly apart: number; readonly fits: boolean }
    | null;
}

export function driftHeldOf(scene: DriftScene, state: unknown): DriftHeld {
  const hours = driftHours(scene, state);
  const time = driftSupposed(scene, state);
  if (time !== null) return { hours, supposed: { time, fits: driftFits(scene, state, time) } };
  const apart = apartSupposed(scene, state);
  if (apart === null) return { hours, supposed: null };
  return { hours, supposed: { apart, fits: apartFits(scene, state, apart) } };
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
  return supposed !== null && "time" in supposed ? supposed.time : driftTime(l.drift, clock, hours);
}

/** The minutes two wrong clocks are apart in a line of the table, or are supposed in the last. */
function apartNow(l: DriftLayout, held: DriftHeld, hours: number): number {
  const supposed = hours === held.hours ? held.supposed : null;
  return supposed !== null && "apart" in supposed ? supposed.apart : driftApart(l.drift, hours);
}

/** The texts of a line of the table, each column's in the look given. */
function lineFigures(
  l: DriftLayout,
  line: LaidLine,
  texts: Readonly<Record<Column, string>>,
  look: (column: Column) => string,
): Drawn[] {
  return l.columns.map((column) => {
    const cell = cellOf(line.box, column, l.columns);
    const middle = { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 };
    return words(look(column), middle.x, middle.y, l.text, texts[column]);
  });
}

/**
 * The texts of the table's line of an hour as a state gives them, the true time a "?" where the
 * goal asks it, but in the line the answer tells.
 */
function textsOf(
  l: DriftLayout,
  held: DriftHeld,
  hours: number,
  told = !l.asksRight,
): Record<Column, string> {
  const time = (clock: DriftClock) => timeText(driftNow(l, held, clock, hours));
  return {
    hours: String(hours),
    right: told ? time("right") : "?",
    wrong: time("wrong"),
    first: time("first"),
    second: time("second"),
    apart: String(apartNow(l, held, hours)),
  };
}

/** No hop runs: each clock's hands stand. */
const STILL: Turns = {};

/** The column a supposition of a state fails in: the wrong clock's, or the minutes apart; or none. */
function failing(held: DriftHeld): Column | null {
  const { supposed } = held;
  if (supposed === null || supposed.fits) return null;
  return "time" in supposed ? "wrong" : "apart";
}

/**
 * What a state lays over the layout, in the order it is drawn: the panel's words; the table's lines
 * down to the hours gone; the wrong clock marked where its time supposed is none of the hours', or
 * the minutes of two wrong ones where they are not; and
 * each clock's hands, or while a hop runs their way on, in hours of the face, back below 0.
 */
export function driftLaid(
  l: DriftLayout,
  held: DriftHeld,
  lang: Language,
  turns: Turns = STILL,
): Drawn[] {
  const fails = failing(held);
  const lines = l.lines.slice(0, held.hours + 1).flatMap((line) => {
    const last = fails !== null && line.hours === held.hours;
    const cell = cellOf(line.box, fails ?? "hours", l.columns);
    const mark = last
      ? [rect("off-tag", cell.x + 2, cell.y + 1, cell.width - 4, cell.height - 2, 4)]
      : [];
    const look = (column: Column) => (last && column === fails ? "off-text" : "table-text");
    return [...mark, ...lineFigures(l, line, textsOf(l, held, line.hours), look)];
  });
  const rim = l.clocks
    .filter((c) => c.clock.id === fails)
    .map((c) => circle("off-rim", c.centre.x, c.centre.y, c.size / 2));
  const hands = l.drift.clocks.flatMap(({ id }) =>
    handFigures(laidClock(l, id), driftNow(l, held, id), null, turns[id] ?? 0),
  );
  return [...driftWords(l, lang), ...lines, ...rim, ...hands];
}

/** How long the motion from one state to the next lasts: a hop's time for each hour. */
export const driftMotionOf = (before: DriftHeld, after: DriftHeld): number =>
  Math.abs(after.hours - before.hours) * HOP_MS;

/** How far each clock's hands have run from the hour landed, in hours of the face, back below 0. */
export type Turns = Readonly<Partial<Record<DriftClock, number>>>;

/** The hours of the face from one time to another, the shorter way round, back below 0. */
function hoursBetween(from: Time, to: Time): number {
  const on = minutesOn(from, to) / hourMinutes;
  return on > maxTurn / 2 ? on - maxTurn : on;
}

/**
 * A state as a motion lays it at a share of its time, 0 to 1: the hours landed, and how far each
 * clock has run on the next, a wrong one in the last of them to the time a state supposes.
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
  const turned = (by: (clock: DriftClock) => number): Turns =>
    Object.fromEntries(l.drift.clocks.map(({ id }) => [id, by(id)]));
  if (landed >= Math.abs(hours)) return { held: after, turns: turned(() => 0) };
  const held = { hours: before.hours + way * landed, supposed: null };
  const next = held.hours + way === after.hours ? after : { ...held, hours: held.hours + way };
  const p = eased(run - landed);
  const turns = turned((id) => hoursBetween(driftNow(l, held, id), driftNow(l, next, id)) * p);
  return { held, turns };
}

/**
 * Every part with what it shows of the state: each clock, its time now, and its two hands; each
 * line of the table, its times once it is written, and of two wrong clocks the minutes they are
 * apart; the buttons. A line the solver's showing writes says what stands there.
 */
export function driftShownParts(
  l: DriftLayout,
  held: DriftHeld,
  lang: Language,
  showing?: DaysShowing,
): StagePart[] {
  const w = said(lang);
  const fails = failing(held);
  return [
    ...l.drift.clocks.flatMap(({ id: clock }): StagePart[] => {
      const now = driftNow(l, held, clock);
      const look = [nowLook(now, lang), ...(fails === clock ? [w.off] : [])].join(", ");
      return [
        { ...driftClockPart(l, clock, lang), look },
        ...handParts(laidClock(l, clock), now, lang).map((part, i) => ({
          ...part,
          label: driftHandLabel(clock, i === 0 ? "short" : "long", lang),
          look: "",
        })),
      ];
    }),
    ...l.lines.map((line): StagePart => {
      const part = driftLinePart(line, lineLabel(line.hours, lang));
      const laid = shownTexts(l, held, line, showing);
      if (laid === null && line.hours > held.hours) return { ...part, look: "" };
      const texts = laid ?? textsOf(l, held, line.hours);
      const looks = l.columns.flatMap((column) => {
        if (column === "hours") return [];
        return column === "apart"
          ? [apartLook(apartNow(l, held, line.hours), lang)]
          : [texts[column]];
      });
      const off = fails !== null && line.hours === held.hours ? [w.off] : [];
      return { ...part, look: [...looks, ...off].join(", ") };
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
 * What a showing writes in a line of the table: the times of a line of the way, and of the answer's
 * where the state has not written it yet or where it tells the true time asked; null of any other.
 */
function shownTexts(
  l: DriftLayout,
  held: DriftHeld,
  line: LaidLine,
  showing: DaysShowing | undefined,
): Record<Column, string> | null {
  const id = linePart(line.hours);
  const tells = showing?.framed.includes(id) === true && (l.asksRight || line.hours > held.hours);
  if (!tells && showing?.landed.some(({ part }) => part === id) !== true) return null;
  return textsOf(l, { ...held, supposed: null }, line.hours, tells || !l.asksRight);
}

/**
 * What a showing lays: each line of the way written in the solver's green over the state's own,
 * with no ring, as rings round lines this close would cross each other's times; and the line of the
 * answer ringed, written in that green where the state has not written it yet, or where it tells
 * the true time asked.
 */
export function driftShownLaid(
  l: DriftLayout,
  held: DriftHeld,
  showing: DaysShowing,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const figures = l.lines.flatMap((line) => {
    const texts = shownTexts(l, held, line, showing);
    if (texts === null) return [];
    const b = line.box;
    return [
      rect("way-line", b.x + 1, b.y + 1, b.width - 2, b.height - 1, 0),
      ...lineFigures(l, line, texts, () => "way-hop"),
    ];
  });
  return { figures, marks: showing.framed.map((id) => ({ id, kind: "answer" })) };
}
