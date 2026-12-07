// What a state of a month's page or a strip of dates shows on the panel of cycle, worked out with
// no DOM and moving no date, heading or button: Pip's peg on the date it stands on, and its start
// faded once it has hopped; and the hops' trail, each date from its start to where it stands
// numbered with the days it lies from the date the count starts on — the goal's date where it
// counts from one, else the peg's start —, either way, that date not numbered, as the wheel numbers
// its hops from today. The state holds the days alone, so a week at once and seven days one by one
// lay one trail.

import { datePart } from "../../kinds/cycle/page.js";
import { pageHops } from "../../kinds/cycle/pagePlay.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import { pegPart } from "../../kinds/cycle/wheel.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { dateHopBox, datePegBox, laidDate, type PageLayout, pageParts, shownDate } from "./page.js";
import { countLook, type Language, wheelSaid } from "./text.js";
import { wheelButtonParts } from "./wheel.js";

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
 * has hopped; the trail's numbers; the peg. Nothing where the page has no peg.
 */
export function pageLaid(scene: PageScene, l: PageLayout, held: PageHeld): Drawn[] {
  const start = scene.page.start;
  if (start === null) return [];
  const r = l.peg / 2;
  const peg = (look: string, date: number): Drawn => {
    const at = middleOf(datePegBox(l, date));
    return circle(look, at.x, at.y, r);
  };
  const faded = held.hops === 0 ? [] : [peg("peg start", start)];
  const numbers = trailLaid(scene, l, held).map((t) => {
    const at = middleOf(t.box);
    return words("hop", at.x, at.y, l.hopSize, String(t.count));
  });
  return [...faded, ...numbers, peg("peg", start + held.hops)];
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
  return [
    ...pageParts(l, lang).map((p) => {
      const t = trail.get(p.id);
      return { ...p, look: t === undefined ? "" : countLook(t.count, t.on, lang) };
    }),
    ...peg,
    ...wheelButtonParts(l, lang).map((p) => ({ ...p, look: "" })),
  ];
}
