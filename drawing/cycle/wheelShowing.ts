// What a state of a wheel shows on the panel of cycle, worked out with no DOM and moving no day,
// gap, sheet or button: the peg beside the day it stands on, and its start faded once it has
// hopped; each hop's number written out from the wheel beside the gap it crossed, the days it lies
// from today, on a ring of its lap — 1 to 7 on the first, 8 to 14 on the second, past them on the
// third —, a hop that lands on today drawn and not numbered; the strip of the days counted, a cell
// for each day from today to the peg, either way, with the day's short name and its count, or its
// date where the wheel writes dates; on a wheel that folds the weeks a tinted cell for each whole
// week, or past a month one for all of them, with how many sevens they are,
// then one for each day left, and the days left alone numbered round it; the day chosen
// ringed; and every part with what it shows. A hop moves the peg from one state to the next along
// its way inside the pills, bent towards the wheel's middle, each hop eased at both ends and its
// number written as it lands: a whole week once round in one motion, its seven numbers at once, a
// day a hop of its own.

import {
  countPart,
  type Day,
  dateAt,
  dayAfter,
  dayOf,
  landings,
  pegPart,
  toToday,
  weekDays,
} from "../../kinds/cycle/wheel.js";
import { dayChosen, pegOf } from "../../kinds/cycle/wheelPlay.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import { reckon } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { HOP_MS } from "../line/layout.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import { countLabel, type Language, wheelSaid } from "./text.js";
import {
  far,
  folds,
  gapCrossed,
  hopBox,
  laidDay,
  pegAround,
  pegBox,
  ringOf,
  STRIP_CELLS,
  type WheelLayout,
  weeksIn,
  wheelButtonParts,
  wheelParts,
} from "./wheel.js";

/** What a state holds, as the kind reads it: the peg's days from its start, and the day chosen. */
export interface WheelHeld {
  readonly hops: number;
  readonly chosen: string | null;
}

export const wheelHeldOf = (scene: WheelScene, state: unknown): WheelHeld => ({
  hops: pegOf(scene, state),
  chosen: dayChosen(scene, state),
});

/** How far the ring round the day chosen lies out from its pill, on the brief's wheel. */
const CHOSEN_OUT = 3;

/** A hop's number, the ring it is written on and its box, beside the gap it crossed. */
export interface HopLaid {
  readonly count: number;
  readonly gap: string;
  readonly ring: number;
  readonly box: Box;
}

/**
 * The days left after the whole weeks from today to the peg, either way, each by its count from
 * today; none before the peg has hopped.
 */
function leftOf(scene: WheelScene, held: WheelHeld): number[] {
  if (held.hops === 0) return [];
  const away = Math.abs(held.hops - toToday(scene.wheel));
  const whole = weeksIn(away) * weekDays;
  return Array.from({ length: away - whole }, (_, i) => whole + i + 1);
}

/**
 * The numbers of the hops a state has made, its first hop's first: each the days its landing lies
 * from today, either way, on the ring of its lap; none for a hop that lands on today. Where the
 * wheel folds the weeks, the numbers of the days left after them alone, from today on: a whole week
 * brings the peg back to the same day, and its cell of the strip counts it.
 */
export function hopsLaid(scene: WheelScene, l: WheelLayout, held: WheelHeld): HopLaid[] {
  const { wheel } = scene;
  const to = toToday(wheel);
  const step = held.hops < 0 ? -1 : 1;
  if (folds(scene)) {
    return leftOf(scene, held).map((count) => {
      const on = held.hops > to;
      const gap = gapCrossed(scene, l, dayAfter(wheel, wheel.today, on ? count : -count), on);
      const box = hopBox(l.centre, l.rings[0] as number, gap.angle, String(count), l.hopSize);
      return { count, gap: gap.from, ring: 0, box };
    });
  }
  return landings(wheel, wheel.start, held.hops).flatMap((landing, i) => {
    const count = Math.abs(step * (i + 1) - to);
    if (count === 0) return [];
    const gap = gapCrossed(scene, l, landing, step > 0);
    const ring = ringOf(l, count);
    const box = hopBox(l.centre, l.rings[ring] as number, gap.angle, String(count), l.hopSize);
    return [{ count, gap: gap.from, ring, box }];
  });
}

/** A cell of the strip: its count from today, the way, the day and its date where the wheel writes dates. */
export interface CellLaid {
  readonly count: number;
  readonly on: boolean;
  readonly day: string;
  readonly date: number | null;
  /** Whether it stands for the whole week that ends at its count, or for all the weeks to it. */
  readonly week: boolean | "all";
  readonly box: Box;
}

/**
 * The strip's cells: one for each day from today to the day the peg stands on, the way it lies
 * from today, at most the strip's twenty — a peg that starts tomorrow and hops on twenty days
 * stands a day past them, its number on the third ring alone —; none before the peg has hopped,
 * so a peg on the sheet of yesterday or tomorrow counts nothing until it moves. Where the wheel
 * folds the weeks, one for each whole week, at its last day, and one for each day left; past a
 * month one for all the whole weeks, whose place stays empty while the count has none.
 */
export function cellsLaid(scene: WheelScene, l: WheelLayout, held: WheelHeld): CellLaid[] {
  if (scene.hop === null || l.cells.length === 0 || held.hops === 0) return [];
  const { wheel } = scene;
  const to = toToday(wheel);
  const away = held.hops - to;
  const on = away > 0;
  const cell = (n: number, place: number, week: CellLaid["week"]): CellLaid => {
    const days = on ? n : -n;
    return {
      count: n,
      on,
      day: dayAfter(wheel, wheel.today, days),
      date: wheel.dates ? dateAt(wheel, to + days) : null,
      week,
      box: l.cells[place] as Box,
    };
  };
  if (!folds(scene)) {
    const days = Math.min(Math.abs(away), STRIP_CELLS);
    return Array.from({ length: days }, (_, i) => cell(i + 1, i, false));
  }
  const weeks = weeksIn(Math.abs(away));
  const left = leftOf(scene, held);
  if (far(scene)) {
    const all = weeks === 0 ? [] : [cell(weeks * weekDays, 0, "all")];
    return [...all, ...left.map((n, i) => cell(n, 1 + i, false))];
  }
  const whole = Array.from({ length: weeks }, (_, i) => cell((i + 1) * weekDays, i, true));
  return [...whole, ...left.map((n, i) => cell(n, weeks + i, false))];
}

/**
 * A cell's figures: its frame, the day's short name and, under it, its count or its date; on the
 * cell of all the whole weeks how many sevens they are, over the day and the count they come to.
 */
function cellFigures(scene: WheelScene, cell: CellLaid): Drawn[] {
  const { box } = cell;
  const short = (dayOf(scene.wheel, cell.day) as Day).short;
  if (cell.week === "all") {
    const middle = box.x + box.width / 2;
    const [sevens, to] = [`${cell.count / weekDays} × ${weekDays}`, `${short} ${cell.count}`];
    const size = (text: string, most: number) => Math.min(most, (box.width - 6) / reckon(text));
    return [
      rect("count week", box.x + 1, box.y + 1, box.width - 2, box.height - 2, 4),
      words("count-weeks", middle, box.y + box.height * 0.3, size(sevens, 12), sevens),
      words("count-day", middle, box.y + box.height * 0.72, size(to, 10), to),
    ];
  }
  const name = Math.min(10, (box.width - 4) / reckon(short));
  const number = cell.date ?? (scene.wheel.dates ? null : cell.count);
  const x = box.x + box.width / 2;
  return [
    rect(
      cell.week ? "count week" : "count",
      box.x + 1,
      box.y + 1,
      box.width - 2,
      box.height - 2,
      4,
    ),
    words("count-day", x, box.y + box.height * 0.3, name, short),
    ...(number === null
      ? []
      : [
          words(
            "count-number",
            x,
            box.y + box.height * 0.7,
            Math.min(12, box.width / 2),
            `${number}`,
          ),
        ]),
  ];
}

/** The ring round the day chosen, out from its pill. */
function chosenRing(l: WheelLayout, day: string): Drawn {
  const box = laidDay(l, day).box;
  const out = CHOSEN_OUT * l.scale;
  const [x, y] = [box.x - out, box.y - out];
  return rect("chosen", x, y, box.width + 2 * out, box.height + 2 * out, box.height / 2 + out);
}

/**
 * What a state lays over the layout, in the order it is drawn: the ring round the day chosen; the
 * start's peg faded where the peg has hopped; the hops' numbers; the peg, and its date where the
 * wheel writes dates; the strip's cells. While a hop runs, the peg is laid where it flies, and its
 * start faded from the first hop's leaving.
 */
export function wheelLaid(
  scene: WheelScene,
  l: WheelLayout,
  held: WheelHeld,
  flying?: Point,
): Drawn[] {
  const { wheel } = scene;
  const chosen = held.chosen === null ? [] : [chosenRing(l, held.chosen)];
  const r = l.peg.across / 2;
  const startPeg = laidDay(l, wheel.start).peg;
  const left = held.hops !== 0 || flying !== undefined;
  const faded = left ? [circle("peg start", startPeg.x, startPeg.y, r)] : [];
  const numbers = hopsLaid(scene, l, held).map((hop) =>
    words(
      "hop",
      hop.box.x + hop.box.width / 2,
      hop.box.y + hop.box.height / 2,
      l.hopSize,
      `${hop.count}`,
    ),
  );
  const at = flying ?? laidDay(l, dayAfter(wheel, wheel.start, held.hops)).peg;
  const date = wheel.dates ? dateAt(wheel, held.hops) : null;
  const peg = [
    circle("peg", at.x, at.y, r),
    ...(date === null ? [] : [words("peg-date", at.x, at.y, l.peg.date, `${date}`)]),
  ];
  const cells = cellsLaid(scene, l, held).flatMap((cell) => cellFigures(scene, cell));
  return [...chosen, ...faded, ...numbers, ...peg, ...cells];
}

/**
 * The legs a peg's motion from one state to the next runs, in turn, each signed: once round for
 * each whole week, or year on a wheel of the months, then a hop for each day left — so «+7» is one
 * motion, and a handle's ten days on a lap and three hops, as a child taps them.
 */
export function legsOf(from: number, to: number, round: number = weekDays): number[] {
  const way = Math.sign(to - from);
  const days = Math.abs(to - from);
  const laps = Math.floor(days / round);
  return [
    ...Array.from({ length: laps }, () => way * round),
    ...Array.from({ length: days - laps * round }, () => way),
  ];
}

/** The most legs a motion takes the time of: more, as a year's fifty-two weeks, run the faster. */
const MOST_LEGS = 12;

/** How long the motion from one state to the next lasts: a hop's time for each leg; none at a choice. */
export const wheelMotionOf = (before: WheelHeld, after: WheelHeld, round?: number): number =>
  Math.min(legsOf(before.hops, after.hops, round).length, MOST_LEGS) * HOP_MS;

/** A state as a motion lays it at a share of its time: the legs landed, and the peg in flight. */
export interface WheelMoving {
  readonly held: WheelHeld;
  /** Where the peg flies now; none once the last leg has landed. */
  readonly peg?: Point;
}

/**
 * What the motion from one state to the next lays at a share of its time, 0 to 1: the hops of the
 * legs landed, and the peg on its way along the leg it runs, eased, lifted towards the wheel's
 * middle by its size across at the leg's half.
 */
export function wheelMovingAt(
  scene: WheelScene,
  l: WheelLayout,
  before: WheelHeld,
  after: WheelHeld,
  share: number,
): WheelMoving {
  const round = scene.wheel.days.length;
  const legs = legsOf(before.hops, after.hops, round);
  const run = Math.min(1, Math.max(0, share)) * legs.length;
  const landed = Math.min(legs.length, Math.floor(run));
  const hops = legs.slice(0, landed).reduce((sum, leg) => sum + leg, before.hops);
  const held = { hops, chosen: after.chosen };
  const leg = legs[landed];
  if (leg === undefined) return { held };
  const p = eased(run - landed);
  const from = laidDay(l, dayAfter(scene.wheel, scene.wheel.start, hops)).angle;
  const angle = from + (p * leg * 2 * Math.PI) / round;
  return { held, peg: pegAround(l, angle, Math.sin(Math.PI * p) * l.peg.across) };
}

/**
 * Every part with what it shows of the state: the days, "chosen" on the one chosen; the gaps; the
 * sheets; the peg, the day it stands on and its date; the buttons; the strip's cells.
 */
export function wheelShownParts(
  scene: WheelScene,
  l: WheelLayout,
  held: WheelHeld,
  lang: Language,
): StagePart[] {
  const { wheel } = scene;
  const on = dayAfter(wheel, wheel.start, held.hops);
  const date = wheel.dates ? dateAt(wheel, held.hops) : null;
  const name = (id: string) => (dayOf(wheel, id) as Day).label;
  return [
    ...wheelParts(scene, l, lang).map((p) => ({
      ...p,
      look: p.id === held.chosen ? wheelSaid(lang).chosen : "",
    })),
    {
      id: pegPart,
      label: wheelSaid(lang).peg,
      look: [name(on), ...(date === null ? [] : [String(date)])].join(", "),
      box: pegBox(l, on),
    },
    ...wheelButtonParts(l, lang, wheel.unit).map((p) => ({ ...p, look: "" })),
    ...cellsLaid(scene, l, held).map((cell) => ({
      id: countPart(cell.count),
      label: countLabel(cell.count, cell.on, name(cell.day), cell.date, lang, {
        week: cell.week,
        unit: wheel.unit,
      }),
      look: "",
      box: cell.box,
    })),
  ];
}
