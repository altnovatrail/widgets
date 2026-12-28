// The panel of a job of bars, worked out with no DOM from the scene, the state and the width: a line
// for each who does it, in the look of its parts, with the time it needs alone; the strip, the whole
// job, with its name over it where it has one; its parts once it is cut, those done in the look of
// who did them, an hour's in one frame, and what was undone of the last hour dashed; the number
// asked; the cards that cut the strip; the hours played, between the buttons of one back and one on;
// and the options. Hours supposed fill the strip for so long, by the cut that stands or the fewest
// parts that serve: past its end the strip is drawn shorter, so that what runs over is seen, up to
// four times the strip where its parts stay wide enough to tell apart, and past that its end is
// open, three dots after the last part, so that no two times drawn cut short look like one done.
import { chosenIn } from "../../kinds/bars/choice.js";
import {
  cutOf,
  doneAfter,
  hoursOf,
  hoursSupposed,
  type JobMove,
  type JobScene,
  type JobState,
  maxCuts,
  serves,
} from "../../kinds/bars/job.js";
import { HOUR_BACK_PART, HOUR_PART, HOURS_PART, slicePart } from "../../kinds/bars/jobParts.js";
import { hiddenOptions, optionPart } from "../../kinds/bars/parts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import type { StripColor } from "../../kinds/bars/strips.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type LaidPill, pillsUnder } from "../panel.js";
import { askLine, counterLine, counterWidth, type LaidAsk, type LaidCounter } from "./counter.js";
import { countedText, jobAsked, workerTexts } from "./jobText.js";
import {
  type LaidCard,
  type Line,
  lineIn,
  lineWidth,
  type ModeLook,
  type ModeTarget,
  pillTargets,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { cutShort, cutText } from "./percentText.js";

/** One who does the job, laid: its sample, its words. */
export interface LaidWorker {
  /** The place, from 1. */
  readonly at: number;
  readonly drains: boolean;
  /** The colour it is named by, or null for that of its place. */
  readonly color: StripColor | null;
  readonly swatch: Box;
  /** What it does, and under it, where one line has no room for both, when it starts. */
  readonly words: readonly Line[];
  readonly box: Box;
}

/** Parts done, one or a run of them past the strip's end or under hours supposed. */
export interface LaidDone {
  readonly worker: number;
  readonly box: Box;
}

export interface JobLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly workers: readonly LaidWorker[];
  readonly title: Line | null;
  readonly strip: Box;
  /** The parts of the cut, none on a strip no one has cut. */
  readonly pieces: readonly Box[];
  /** Who did each part of the cut, by the place from 0, as far as they are done. */
  readonly by: readonly number[];
  readonly done: readonly LaidDone[];
  readonly hours: readonly Box[];
  /** What was undone of the last hour. */
  readonly undone: Box | null;
  /** What hours supposed leave over: past the end, or not done. */
  readonly broken: { readonly box: Box; readonly past: boolean; readonly open: boolean } | null;
  readonly asked: LaidAsk | null;
  readonly cutWords: Line | null;
  readonly cards: readonly LaidCard[];
  readonly counter: LaidCounter | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** How many times the strip the parts done are drawn, at least and at most, and the least a part is then. */
const TIMES = { least: 2, most: 4, part: 4 } as const;
/** The room of the dots after the parts that go on past those drawn. */
const ONWARD = 16;
/** The room of the sample before the words of one who does the job. */
const SWATCH = { phone: 14, ipad: 20 } as const;
/** The least room the words before the cards keep. */
const CUT_WORDS = 58;
/** The least type a line keeps its words in full by; past it the short ones are written. */
const LEAST_FULL = 11;

/** The first of two texts that its room takes in a type a child reads, or the second. */
function eitherIn(
  [full, short]: readonly [string, string],
  x: number,
  y: number,
  room: number,
  size: number,
): Line {
  const line = lineIn(full, x, y, room, size);
  return line.size >= LEAST_FULL ? line : lineIn(short, x, y, room, size);
}

/** The strip with what is done on it, by the cut and the hours that stand or are supposed. */
function stripOf(
  scene: JobScene,
  state: JobState,
  { x, y, room, height }: { x: number; y: number; room: number; height: number },
): Pick<JobLayout, "strip" | "pieces" | "by" | "done" | "hours" | "undone" | "broken"> {
  const supposed = hoursSupposed(scene, state);
  const stands = cutOf(scene, state);
  const own = stands !== null && serves(scene, stands) ? stands : null;
  const into = supposed === null ? stands : (own ?? leastCut(scene));
  if (into === null) {
    const strip = { x, y, width: room, height };
    return { strip, pieces: [], by: [], done: [], hours: [], undone: null, broken: null };
  }
  const fit = Math.floor((room - ONWARD) / (TIMES.part * into));
  const most = Math.max(TIMES.least, Math.min(TIMES.most, fit)) * into;
  const hours = supposed ?? hoursOf(scene, state);
  const { done: all, undone } = doneAfter(scene, into, hours, most);
  const done = all.slice(0, most);
  // The count stops with the hour that comes to the most: more parts of it, or more hours, go on.
  const open = all.length > most || (done.length === most && hours > (all.at(-1)?.hour ?? hours));
  const each = (room - (open ? ONWARD : 0)) / Math.max(into, done.length);
  const box = (from: number, to: number): Box => ({
    x: x + from * each,
    y,
    width: (to - from) * each,
    height,
  });
  /** The runs of what is done that are alike, each by where it begins and ends. */
  const runs = (same: (a: number, b: number) => boolean): [number, number][] => {
    const out: [number, number][] = [];
    for (const i of done.keys()) {
      const last = out.at(-1);
      if (last !== undefined && same(i - 1, i)) last[1] = i + 1;
      else out.push([i, i + 1]);
    }
    return out;
  };
  const hourOf = (i: number) => done[i]?.hour;
  const workerOf = (i: number) => (done[i]?.worker ?? 0) as number;
  const past = done.length > into;
  const laid =
    supposed === null
      ? done.map((_, i): [number, number] => [i, i + 1])
      : runs((a, b) => workerOf(a) === workerOf(b) && hourOf(a) === hourOf(b));
  const gone = Math.min(into, done.length + undone);
  return {
    strip: box(0, into),
    pieces: Array.from({ length: into }, (_, i) => box(i, i + 1)),
    by: done.slice(0, into).map(({ worker }) => worker),
    done: laid.map(([from, to]) => ({ worker: workerOf(from), box: box(from, to) })),
    hours: runs((a, b) => hourOf(a) === hourOf(b)).map(([from, to]) => box(from, to)),
    undone: supposed === null && gone > done.length ? box(done.length, gone) : null,
    broken:
      supposed === null || done.length === into
        ? null
        : { box: past ? box(into, done.length) : box(done.length, into), past, open },
  };
}

/** The fewest parts a scene's strip is cut into of which everyone does a whole number in an hour. */
const leastCut = (scene: JobScene): number =>
  scene.into ?? scene.cuts?.find((into) => serves(scene, into)) ?? scene.fewest;

/** The panel of a scene of a job at a state, a width and a language. */
export function jobLayout(
  scene: JobScene,
  state: JobState,
  width: number,
  look: ModeLook,
): JobLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const { card, line } = s;
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const shown = (id: string) => !hidden.includes(id);
  const { goal, unit } = scene;
  const supposed = hoursSupposed(scene, state);

  let y = s.top;
  const side = SWATCH[on];
  const workers = scene.workers.map((worker, i): LaidWorker => {
    const top = y;
    const middle = y + line.room / 2;
    const x = s.edge + side + 7;
    const { does, late } = workerTexts(worker, unit, lang);
    const own = ends.to - x;
    const whole = lineIn(
      late === null ? does[0] : `${does[0]}, ${late}`,
      x,
      middle,
      own,
      line.size,
    );
    const said =
      late === null || whole.size < LEAST_FULL
        ? [eitherIn(does, x, middle, own, line.size)]
        : [whole];
    if (late !== null && whole.size < LEAST_FULL) {
      said.push(lineIn(late, x, middle + line.room, own, line.size));
    }
    y += said.length * line.room;
    const swatch = { x: s.edge + 1, y: middle - side / 2, width: side, height: side };
    const wide = x + Math.max(...said.map(lineWidth)) - s.edge;
    const box = { x: s.edge, y: top, width: wide, height: y - top };
    const { drains, color } = worker;
    return { at: i + 1, drains, color, swatch, words: said, box };
  });
  y += 4;
  let title: Line | null = null;
  if (scene.label !== null) {
    title = lineIn(scene.label, s.edge, y + line.room / 2, room, line.size);
    y += line.room;
  }
  const strip = stripOf(scene, state, { x: s.edge, y, room, height: s.strip });
  y += s.strip;
  let foot = y;

  let asked: LaidAsk | null = null;
  // The "?" of the time stands on the line of the hours, where there is one.
  const together = goal?.of === "together" && scene.hours;
  if (goal !== null && !together) {
    y += 4;
    if (shown(ASKED_PART)) {
      const text = jobAsked(goal, scene, lang);
      asked = askLine(text, supposed, scene.answer, { x: s.edge, y, width: room }, s);
    }
    y += line.room;
    if (asked !== null) foot = y;
  }

  let cutWords: Line | null = null;
  let cards: LaidCard[] = [];
  if (scene.cuts !== null && !hosted) {
    y += card.above;
    const cut = cutOf(scene, state);
    const wide = Math.min(card.width, (room - CUT_WORDS) / maxCuts - card.gap);
    const first = ends.to - scene.cuts.length * (wide + card.gap) + card.gap;
    cards = scene.cuts
      .map((n, i): LaidCard => {
        const box = { x: first + i * (wide + card.gap), y, width: wide, height: card.height };
        return { id: slicePart(n), n, box, on: cut === n };
      })
      .filter(({ id }) => shown(id));
    y += card.height;
    if (cards.length > 0) {
      const middle = y - card.height / 2;
      const texts = [cutText(lang), cutShort(lang)] as const;
      cutWords = eitherIn(texts, ends.from, middle, first - ends.from - card.gap, card.face);
      foot = y;
    }
  }

  let counter: LaidCounter | null = null;
  if (scene.hours) {
    y += card.above;
    if (together && shown(ASKED_PART)) {
      const own = {
        x: s.edge,
        y: y + (card.height - line.room) / 2,
        width: room - counterWidth(s) - card.gap,
      };
      asked = askLine(jobAsked(goal, scene, lang), supposed, scene.answer, own, s);
    }
    // A tap plays on from the learner's own hours, whatever is supposed.
    const own = hoursOf(scene, state);
    const hours = supposed ?? own;
    counter = counterLine(
      together && asked !== null ? null : countedText(unit, lang),
      hours,
      { from: ends.from, to: ends.to, y },
      {
        ids: [HOUR_BACK_PART, HOURS_PART, HOUR_PART],
        spent: [own <= 0, own >= scene.time],
        shown: (id) => shown(id) && (id === HOURS_PART || !hosted),
      },
      s,
    );
    y += card.height;
    if (counter.steps.length > 0 || counter.count !== null || (together && asked !== null)) {
      foot = y;
    }
  }
  const noOption = hiddenOptions(scene, hidden);
  const options = pillsUnder(
    scene.options,
    width,
    s.edge,
    y,
    s.pill,
    (option) => !noOption.has(optionPart(option.id)),
  ).laid;
  return {
    width,
    height: Math.max(foot, ...options.map(({ box }) => box.y + box.height)) + s.top,
    device: on,
    workers,
    title,
    ...strip,
    asked,
    cutWords,
    cards,
    counter,
    options,
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const jobTargets = (l: JobLayout): ModeTarget<JobMove>[] => [
  ...l.cards.map(({ id, n, box }) => ({ id, box, move: { slice: n } })),
  ...(l.counter?.steps ?? []).map(({ id, box, by }) => ({ id, box, move: { hour: by } })),
  ...pillTargets(l.options),
];
