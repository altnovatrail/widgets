// What a state of a month's page or a strip of dates shows on the panel of cycle, worked out with
// no DOM and moving no date, heading or button: the peg on the date it stands on, and its start
// faded once it has hopped; and the hops' trail, each date from its start to where it stands
// numbered with the days it lies from the date the count starts on — the goal's date where it
// counts from one, else the peg's start —, either way, that date not numbered, as the wheel numbers
// its hops from today. The state holds the days alone, so a week at once and seven days one by one
// lay one trail. A hop moves the peg from one date to the next, bent off the line between them,
// eased at both ends and its number written as it lands: a whole week, one row down a page, in one
// motion, a day a hop of its own.

import { datePart, headPart } from "../../kinds/cycle/page.js";
import { pageHops } from "../../kinds/cycle/pagePlay.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import { pegPart } from "../../kinds/cycle/wheel.js";
import type { Box, Point } from "../frame.js";
import { HOP_MS } from "../line/layout.js";
import { circle, type Drawn, words } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import { dateHopBox, datePegBox, laidDate, type PageLayout, pageParts, shownDate } from "./page.js";
import { countLook, type Language, pageSaid, said, wheelSaid } from "./text.js";
import { wheelButtonParts } from "./wheel.js";
import { legsOf } from "./wheelShowing.js";

/** What a state holds, as the kind reads it: the peg's days from its start. */
export interface PageHeld {
  readonly hops: number;
}

export const pageHeldOf = (scene: PageScene, state: unknown): PageHeld => ({
  hops: pageHops(scene, state),
});

/** The date the trail counts from: the goal's date where it counts from one, else the peg's start. */
export function countsFrom(scene: PageScene): number | null {
  const goal = scene.goal;
  return goal !== null && goal.asks === "date-after" ? goal.from : scene.page.start;
}

/** A date of the trail: its days from the date counted from, the way, and its number's box. */
export interface TrailLaid {
  readonly date: number;
  readonly count: number;
  readonly on: boolean;
  readonly box: Box;
}

/**
 * The trail of a state, the date next to the start first: each date from the peg's start to where
 * it stands, with its days from the date counted from; none on that date, none before a hop.
 */
export function trailLaid(scene: PageScene, l: PageLayout, held: PageHeld): TrailLaid[] {
  const start = scene.page.start;
  const from = countsFrom(scene);
  if (start === null || from === null || held.hops === 0) return [];
  const step = Math.sign(held.hops);
  return Array.from({ length: Math.abs(held.hops) }, (_, i) => start + step * (i + 1)).flatMap(
    (date) => {
      const count = Math.abs(date - from);
      if (count === 0) return [];
      return [{ date, count, on: date > from, box: dateHopBox(l, date, String(count)) }];
    },
  );
}

const middleOf = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/**
 * What a state lays over the layout, in the order it is drawn: the start's peg faded where the peg
 * has hopped; the trail's numbers; the peg. While a hop runs, the peg is laid where it flies, and
 * its start faded from the first hop's leaving. Nothing where the page has no peg.
 */
export function pageLaid(scene: PageScene, l: PageLayout, held: PageHeld, flying?: Point): Drawn[] {
  const start = scene.page.start;
  if (start === null) return [];
  const r = l.peg / 2;
  const peg = (look: string, at: Point): Drawn => circle(look, at.x, at.y, r);
  const left = held.hops !== 0 || flying !== undefined;
  const faded = left ? [peg("peg start", pegAt(l, start))] : [];
  const numbers = trailLaid(scene, l, held).map((t) => {
    const at = middleOf(t.box);
    return words("hop", at.x, at.y, l.hopSize, String(t.count));
  });
  return [...faded, ...numbers, peg("peg", flying ?? pegAt(l, start + held.hops))];
}

/** The middle of the peg where it stands on a date. */
const pegAt = (l: PageLayout, date: number): Point => middleOf(datePegBox(l, date));

/** How long the motion from one state to the next lasts: a hop's time for each leg. */
export const pageMotionOf = (before: PageHeld, after: PageHeld): number =>
  legsOf(before.hops, after.hops).length * HOP_MS;

/** A state as a motion lays it at a share of its time: the legs landed, and the peg in flight. */
export interface PageMoving {
  readonly held: PageHeld;
  /** Where the peg flies now; none once the last leg has landed. */
  readonly peg?: Point;
}

/**
 * What the motion from one state to the next lays at a share of its time, 0 to 1, its legs a
 * wheel's — a week at once for each whole week, then a day a hop —: the hops of the legs landed,
 * and the peg on its way from the date it left to the date it lands on, eased, bent off that line
 * by its size across at the leg's half — up, or for a leg straight down the page, «+7», to the
 * right —, and held within the panel.
 */
export function pageMovingAt(
  scene: PageScene,
  l: PageLayout,
  before: PageHeld,
  after: PageHeld,
  share: number,
): PageMoving {
  const start = scene.page.start;
  const legs = legsOf(before.hops, after.hops);
  const run = Math.min(1, Math.max(0, share)) * legs.length;
  const landed = Math.min(legs.length, Math.floor(run));
  const hops = legs.slice(0, landed).reduce((sum, leg) => sum + leg, before.hops);
  const leg = legs[landed];
  if (leg === undefined || start === null) return { held: { hops } };
  const p = eased(run - landed);
  const from = pegAt(l, start + hops);
  const to = pegAt(l, start + hops + leg);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const long = Math.hypot(dx, dy) || 1;
  // The normal of the line that points up, or right where the line has no rise across it.
  const up = dx === 0 ? { x: 1, y: 0 } : { x: dy / long, y: -dx / long };
  const normal = up.y > 0 ? { x: -up.x, y: -up.y } : up;
  const lift = Math.sin(Math.PI * p) * l.peg;
  const r = l.peg / 2;
  const x = from.x + dx * p + normal.x * lift;
  const y = from.y + dy * p + normal.y * lift;
  return {
    held: { hops },
    peg: {
      x: Math.min(l.width - r, Math.max(r, x)),
      y: Math.min(l.height - r, Math.max(r, y)),
    },
  };
}

/**
 * Every part with what it shows of the state: the dates, each of the trail saying its days from
 * the date counted from; the headings and the rows of weeks; the peg, saying what its date shows,
 * so that a date under a blot stays hidden; the buttons.
 */
export function pageShownParts(
  scene: PageScene,
  l: PageLayout,
  held: PageHeld,
  lang: Language,
): StagePart[] {
  const trail = new Map(trailLaid(scene, l, held).map((t) => [datePart(t.date), t]));
  const start = scene.page.start;
  const peg: StagePart[] =
    start === null
      ? []
      : [
          {
            id: pegPart,
            label: wheelSaid(lang).peg,
            look: shownDate(laidDate(l, start + held.hops), lang),
            box: datePegBox(l, start + held.hops),
          },
        ];
  // What the dates' own laying says: the day the 1st was laid under, a date a month supposed leaves
  // out.
  const laid = new Map([
    ...l.heads.flatMap((h) =>
      h.begun ? [[headPart(h.day.id), pageSaid(lang).first] as const] : [],
    ),
    ...l.dates.flatMap((d) =>
      d.off === null ? [] : [[datePart(d.date), said(lang).off] as const],
    ),
  ]);
  return [
    ...pageParts(l, lang).map((p) => {
      const t = trail.get(p.id);
      return {
        ...p,
        look: t === undefined ? (laid.get(p.id) ?? "") : countLook(t.count, t.on, lang),
      };
    }),
    ...peg,
    ...wheelButtonParts(l, lang).map((p) => ({ ...p, look: "" })),
  ];
}
