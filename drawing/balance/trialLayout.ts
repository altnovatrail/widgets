// Where the panel of the learner's own weighing lays each part, in CSS pixels: the things beside the
// balance in the order of their letters, each at a place of its own that stays empty while the thing
// lies on a pan; the balance, its pans with room for as many as either takes, tilted as the last
// weighing answered while its things still lie there, and the button that weighs beside it; and the
// log, a row for each weighing it has room for. Where the scene asks it, under the place of each thing
// what it can still be by the log, and its letter there while it lies on a pan. The room of every part is the scene's alone, so a
// move carries a thing and moves nothing else. Nothing here names the DOM.
import { type Alike, panMost } from "../../kinds/balance/alike.js";
import { logPart, marksShown, trialPart, WEIGH, weighLaid } from "../../kinds/balance/parts.js";
import { stillOf } from "../../kinds/balance/still.js";
import {
  canWeigh,
  type Place,
  shownWeighing,
  type Trial,
  type TrialScene,
  trialOf,
  type Weighing,
} from "../../kinds/balance/trial.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import { type Device, LEADING, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { bar, type Drawn, path, rect, words } from "../line/shapes.js";
import { type LaidBalance, layBalance } from "./hang.js";
import { beamFor, SIZES } from "./sizes.js";
import { type Language, said } from "./text.js";

/** A thing where it lies, with its letter. */
export interface LaidAlike {
  readonly id: string;
  /** Its place among the letters, from 1, by which a move and a state name it. */
  readonly n: number;
  readonly letter: string;
  readonly look: Look<Picture>;
  readonly on: Place;
  readonly box: Box;
}

/** A row of the log: the weighing it holds, or none yet. */
export interface LaidWeighing {
  readonly id: string;
  readonly n: number;
  readonly made: Weighing | null;
  readonly box: Box;
}

export interface LaidTrial {
  /** The room of the things beside the balance, every one's place in it. */
  readonly tray: Box;
  readonly things: readonly LaidAlike[];
  /** What each thing can still be by the log, in the letters' order; none where they are not shown. */
  readonly marks: readonly MarkWord[];
  readonly balance: LaidBalance;
  /** The button that weighs; none while the step hides it, or the host takes every touch. */
  readonly button: {
    readonly id: string;
    readonly box: Box;
    readonly lit: boolean;
    /** Its words' type. */
    readonly size: number;
  } | null;
  readonly log: readonly LaidWeighing[];
  /** The weighing the pans still show; none once a thing is put or taken after it. */
  readonly shown: Weighing | undefined;
  readonly figures: readonly Drawn[];
  readonly height: number;
}

/** What a thing can still be: the one, lighter or heavier alone or either, or none but a true one. */
export type MarkWord = "either" | "lighter" | "heavier" | "cleared";

interface TrialSizes {
  /** A thing beside the balance, the gap to the next, and between two lines of them. */
  readonly thing: number;
  readonly gap: number;
  /** The type of what a thing can still be, under its place. */
  readonly mark: number;
  /** A row of the log, its type, the room of its number, and of the balance drawn small in it. */
  readonly row: number;
  readonly type: number;
  readonly number: number;
  readonly glyph: number;
  /** Between two columns of the log. */
  readonly column: number;
}

/** The sizes beside those of every balance: things a finger tells apart, a log read at a glance. */
export const TRIAL: Readonly<Record<Device, TrialSizes>> = {
  phone: { thing: 28, gap: 4, mark: 11, row: 22, type: 12, number: 14, glyph: 24, column: 8 },
  ipad: { thing: 40, gap: 8, mark: 14, row: 30, type: 16, number: 22, glyph: 34, column: 14 },
};

/** The things in a line of a pan, fewer on a narrow panel, where the button stands beside the balance. */
const IN_LINE = 3;
const LEAST_IN_LINE = 2;

/** The least side and gap to which things alike shrink on a phone for one line of them to fit, still a target. */
const CLOSE = { thing: 26, gap: 2 };

/**
 * How much of the width reckoned for its marks' words a thing's room takes: a word is reckoned wider
 * than any face lays it, and the room is a guess of the widest word under every thing at once.
 */
const MARK_ROOM = 0.85;

/** The least room between the button and the panel's edge, within which its ring is drawn. */
const EDGE = 2;

/** The things' letters as a row of the log writes them. */
export const lettersOf = (alike: Alike, pan: readonly number[]): string =>
  pan.map((n) => alike.letters[n - 1]).join(" ");

/** A thing's room beside the balance: its own square, or with the words of what it can still be under it. */
interface Cell {
  readonly width: number;
  readonly height: number;
}

/** The words a scene's marks may take: a thing that differs one way is never marked the other. */
function markWords({ odd }: Alike): readonly MarkWord[] {
  if (odd === "unknown") return ["either", "lighter", "heavier", "cleared"];
  return [odd, "cleared"];
}

/** The room of a thing, the same whatever the log and whether a step hides the words. */
function cellOf(alike: Alike, t: TrialSizes, lang: Language): Cell {
  if (!alike.marks) return { width: t.thing, height: t.thing };
  const said = markSaid(lang);
  const widest = Math.max(...markWords(alike).map((word) => reckon(said[word])));
  const words = widest * t.mark * MARK_ROOM;
  return { width: Math.max(t.thing, words), height: t.thing + t.mark * LEADING };
}

/** The sizes of a scene's things on a phone: a little closer where that alone keeps them in one line. */
function closeSizes({ letters, marks }: Alike, t: TrialSizes, inner: number): TrialSizes {
  const lineOf = (s: { readonly thing: number; readonly gap: number }) =>
    letters.length * (s.thing + s.gap) - s.gap;
  return !marks && lineOf(t) > inner && lineOf(CLOSE) <= inner ? { ...t, ...CLOSE } : t;
}

const markSaid = (lang: Language) => said(lang).marks;

/**
 * The places of the things beside the balance, each in the middle of its room's top: one line where
 * they fit, else as few as hold them, as even as can be.
 */
function placesFor(
  count: number,
  t: TrialSizes,
  cell: Cell,
  { width, inner, top }: { readonly width: number; readonly inner: number; readonly top: number },
): Box[] {
  const [across, down] = [cell.width + t.gap, cell.height + t.gap];
  const lines = Math.max(1, Math.ceil(count / Math.max(1, Math.floor((inner + t.gap) / across))));
  const inLine = Math.ceil(count / lines);
  return Array.from({ length: count }, (_, i) => {
    const line = Math.floor(i / inLine);
    const here = Math.min(inLine, count - line * inLine);
    const x0 = (width - (here * across - t.gap)) / 2;
    return {
      x: x0 + (i % inLine) * across + (cell.width - t.thing) / 2,
      y: top + line * down,
      width: t.thing,
      height: t.thing,
    };
  });
}

/** What each thing can still be by a log, in the letters' order. */
function marksBy(alike: Alike, log: readonly Weighing[]): MarkWord[] {
  const { light, heavy } = stillOf(alike, log);
  return alike.letters.map((_, i): MarkWord => {
    const [l, h] = [light.includes(i + 1), heavy.includes(i + 1)];
    if (l && h) return "either";
    if (l) return "lighter";
    return h ? "heavier" : "cleared";
  });
}

/** How the log's rows stand: the room of a pan's letters, and whether the answer has its own line. */
function logShape(alike: Alike, t: TrialSizes, inner: number, answers: readonly string[]) {
  const widest = [...alike.letters].sort((a, b) => reckon(b) - reckon(a)).slice(0, panMost(alike));
  const words = Math.max(...answers.map(reckon)) * t.type;
  const beside = t.number + t.glyph + 2 * t.column;
  const letters = reckon(widest.join(" ")) * t.type;
  const under = beside + 2 * letters + t.column + words > inner;
  const pan = Math.min(letters, (inner - beside) / 2);
  const total = beside + 2 * pan + (under ? 0 : t.column + words);
  return { pan, type: (t.type * pan) / letters, words, under, total };
}

/** The balance of a row of the log, drawn small: its beam level or tilted, on its post. */
function smallBalance(made: Weighing, cx: number, cy: number, width: number): Drawn[] {
  const down = { level: 0, left: width / 8, right: -width / 8 }[made.tilt];
  const arm = width / 2;
  const foot = width / 6;
  return [
    path("stand", `M${cx} ${cy} L${cx + foot} ${cy + 2 * foot} L${cx - foot} ${cy + 2 * foot} Z`),
    bar("beam", cx - arm, cy + down, cx + arm, cy - down, width / 10),
  ];
}

/** The log under the balance, past a hairline: each weighing made, and an empty row for each to come. */
function layLog(
  alike: Alike,
  trial: Trial,
  t: TrialSizes,
  room: { readonly side: number; readonly inner: number; readonly top: number },
  lang: Language,
) {
  const answers = said(lang).tilts;
  const {
    pan,
    type,
    words: wide,
    under,
    total,
  } = logShape(alike, t, room.inner, Object.values(answers));
  const height = t.row + (under ? t.type * LEADING : 0);
  const x0 = room.side + (room.inner - total) / 2;
  const left = x0 + t.number;
  const middle = left + pan + t.column + t.glyph / 2;
  const right = middle + t.glyph / 2 + t.column;
  const figures: Drawn[] = [];
  const log = Array.from({ length: alike.log }, (_, i): LaidWeighing => {
    const y = room.top + i * height;
    const line = y + t.row / 2;
    const made = trial.log[i] ?? null;
    if (i > 0) figures.push(rect("hair", x0, y, total, 1));
    figures.push(words("row-label", x0 + t.number / 2, line, t.type, String(i + 1)));
    if (made !== null) {
      const at = under
        ? { x: middle, y: line + t.type * LEADING }
        : { x: right + pan + t.column + wide / 2, y: line };
      figures.push(
        words("log-letters", left + pan / 2, line, type, lettersOf(alike, made.left)),
        ...smallBalance(made, middle, line - t.glyph / 8, t.glyph),
        words("log-letters", right + pan / 2, line, type, lettersOf(alike, made.right)),
        words("log-words", at.x, at.y, t.type, answers[made.tilt]),
      );
    }
    return { id: logPart(i + 1), n: i + 1, made, box: { x: x0, y, width: total, height } };
  });
  return { log, figures, bottom: room.top + alike.log * height };
}

const looks = (lit: boolean): string => (lit ? "" : " cannot");

/** The words on the button, drawn over it: none where it is not laid. */
export function buttonWords({ button }: Pick<LaidTrial, "button">, lang: Language): Drawn[] {
  if (button === null) return [];
  const { box, lit, size } = button;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  return [words(`halve-words${looks(lit)}`, x, y, size, said(lang).weigh)];
}

/**
 * The panel of the learner's weighing at a width, its words in the text language. A button the
 * step hides leaves its room, so nothing moves as a later step shows it; on a child's task whose
 * touches the host takes, `hosted`, it has none.
 */
export function layTrial(
  scene: TrialScene,
  width: number,
  on: Device,
  lang: Language,
  hidden: readonly string[],
  state: unknown,
  hosted: boolean,
): LaidTrial {
  const { alike } = scene;
  const s = SIZES[on];
  const inner = width - 2 * s.side;
  const t = on === "phone" ? closeSizes(alike, TRIAL[on], inner) : TRIAL[on];
  const trial = trialOf(scene, state);
  const shown = shownWeighing(trial);
  const cell = cellOf(alike, t, lang);
  const places = placesFor(alike.letters.length, t, cell, { width, inner, top: s.top });
  const [first, last] = [places[0] as Box, places.at(-1) as Box];
  const left = first.x - (cell.width - t.thing) / 2;
  const tray = {
    x: left,
    y: s.top,
    width: width - 2 * left,
    height: last.y + cell.height - s.top,
  };
  const marks = marksShown(scene, hidden) ? marksBy(alike, trial.log) : [];

  const most = panMost(alike);
  const o = s.option;
  const roomFor = (beam: number) => inner - beam - s.section - 2 * EDGE;
  const fits = roomFor(beamFor(s, IN_LINE)) >= o.least;
  const perLine = most > LEAST_IN_LINE && fits ? IN_LINE : LEAST_IN_LINE;
  const beam = beamFor(s, perLine);
  const text = said(lang).weigh;
  // A text is reckoned wider than its face lays it: the button gives the balance its room first.
  const wide = Math.max(o.least, Math.min(2 * o.pad + reckon(text) * o.size, roomFor(beam)));
  const total = beam + (hosted ? 0 : s.section + wide);
  const x0 = (width - total) / 2;
  const items = (pan: readonly number[]) => pan.map((n) => ({ thing: trialPart(n), count: 1 }));
  const hung = layBalance(
    { things: new Map(alike.letters.map((_, i) => [trialPart(i + 1), alike.look])) },
    {
      left: items(trial.left),
      right: items(trial.right),
      tilt: shown?.tilt ?? "level",
    },
    { id: "b1", n: 0, asked: false, shares: false, sign: false },
    s,
    { beam, perLine, lines: Math.ceil(most / perLine) },
    x0 + beam / 2,
    tray.y + tray.height + s.section,
    lang,
  );

  const figures: Drawn[] = [...hung.figures];
  let button: LaidTrial["button"] = null;
  if (!hosted && weighLaid(hidden)) {
    const y = hung.box.y + (hung.box.height - o.height) / 2;
    const box = { x: x0 + beam + s.section, y, width: wide, height: o.height };
    const lit = canWeigh(scene, trial);
    button = { id: WEIGH, box, lit, size: o.size };
    figures.push(
      rect(`pill halve${looks(lit)}`, box.x, box.y, box.width, box.height, o.height / 2),
    );
  }

  const onPan = new Map(
    hung.pans.flatMap((pan) =>
      pan.things.map((thing) => [thing.thing, { on: pan.side, box: thing.box }] as const),
    ),
  );
  const things = alike.letters.map((letter, i): LaidAlike => {
    const id = trialPart(i + 1);
    const place = places[i] as Box;
    const lies = onPan.get(id);
    if (lies !== undefined) {
      figures.push(rect("place", place.x, place.y, place.width, place.height, t.thing / 2));
    }
    const mark = marks[i];
    if (mark !== undefined) {
      const x = place.x + t.thing / 2;
      if (lies !== undefined) {
        figures.push(words("place-letter", x, place.y + t.thing / 2, t.type, letter));
      }
      const y = place.y + t.thing + (t.mark * LEADING) / 2;
      figures.push(words(`mark-words ${mark}`, x, y, t.mark, markSaid(lang)[mark]));
    }
    const { on, box } = lies ?? { on: "beside" as const, box: place };
    return { id, n: i + 1, letter, look: alike.look, on, box };
  });

  const hair = hung.box.y + hung.box.height + s.section;
  figures.push(rect("hair", s.side, hair, inner, 1));
  const log = layLog(alike, trial, t, { side: s.side, inner, top: hair + 1 }, lang);
  return {
    tray,
    things,
    marks,
    balance: hung,
    button,
    log: log.log,
    shown,
    figures: [...figures, ...log.figures],
    height: log.bottom + s.bottom,
  };
}
