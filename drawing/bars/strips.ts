// The panel of bars over strips, worked out with no DOM from the scene, the state and the width:
// each strip under its name, all to one scale, equal units as wide in every strip, a part of its
// own number beside them; a whole with the parts its cuts have made so far, those taken crossed
// out; a strip cut by a size with the pieces cut off so far; the braces with their numbers, over a
// strip those of its runs, of its difference and of what is taken and left, the shorter nearer it,
// under it the one of the whole of it, and at the right the one by all the strips; under a strip
// the learner cuts its button, and beside the last of them the one that takes a move back; the
// numbers to write; and the options. A strip lies where it lies with every cut made, so that
// nothing moves as the learner cuts. Every strip keeps to scale, and so do its parts, but for what is
// left over: too thin to be seen, it is drawn wider, its fellows as much narrower.
import { isWhole, leftAfter, type Supposed, type Tried, tried } from "../../kinds/bars/amounts.js";
import { hiddenOptions } from "../../kinds/bars/parts.js";
import type { Option } from "../../kinds/bars/scene.js";
import {
  askedAt,
  type Brace,
  fourFigures,
  type Over,
  SHARE,
  type Strip,
  shareOf,
} from "../../kinds/bars/strips.js";
import {
  cutOff,
  pickedOf,
  piecesIn,
  type StripsScene,
  type StripsState,
  supposedIn,
  takenOf,
  writtenOf,
} from "../../kinds/bars/stripsKind.js";
import {
  bracePart,
  cutButton,
  cutPiece,
  cutStrips,
  hiddenBraces,
  hiddenCuts,
  hiddenNumbers,
  morePart,
  numberPart,
  piecePart,
  restPart,
  UNDO_CUT,
} from "../../kinds/bars/stripsParts.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type LaidPill, type PillSizes, pillsUnder } from "../panel.js";
import { cutFace, type Language } from "./stripsText.js";

/** What a phone's panel and an iPad's are measured by, in CSS px. */
interface Sizes {
  /** The room at the panel's sides, and above and below what it lays. */
  readonly edge: number;
  readonly top: number;
  /** A strip's name: its type, and the room it takes. */
  readonly name: { readonly size: number; readonly room: number };
  readonly height: number;
  /** Between a strip with all that is under it and the next one. */
  readonly between: number;
  /** A brace: how deep it is, its number's type, and the room of both. */
  readonly brace: { readonly deep: number; readonly size: number; readonly room: number };
  /** A share on a brace, one number over the other: their type, and the room with the brace. */
  readonly share: { readonly size: number; readonly room: number };
  /** The type of a number in a part, at most. */
  readonly face: number;
  readonly button: { readonly above: number; readonly height: number; readonly gap: number };
  readonly pill: PillSizes;
}

export const STRIP_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 5,
    top: 8,
    name: { size: 13, room: 19 },
    height: 38,
    between: 14,
    brace: { deep: 9, size: 16, room: 31 },
    share: { size: 14, room: 46 },
    face: 15,
    button: { above: 8, height: 36, gap: 8 },
    pill: { above: 10, height: 36, least: 44, pad: 10, size: 15, gap: 8 },
  },
  ipad: {
    edge: 12,
    top: 12,
    name: { size: 16, room: 24 },
    height: 52,
    between: 20,
    brace: { deep: 12, size: 20, room: 38 },
    share: { size: 18, room: 58 },
    face: 20,
    button: { above: 10, height: 44, gap: 10 },
    pill: { above: 14, height: 44, least: 56, pad: 14, size: 18, gap: 12 },
  },
};

/**
 * The room between a strip's name and the strip where no brace stands between them, past the room of
 * the name: a ring round a part of the strip then clears the foot of the name.
 */
const UNDER_NAME = 4;

/** The least width of a target, a finger's. */
export const LEAST = 24;

/** The width a piece keeps for its number, of three figures, beside what is left over. */
const PIECE = 32;

/**
 * The room right of a whole whose parts a tap takes: the thinnest part, at the end of the strip,
 * takes its tap there too, so that its target is a finger's.
 */
const BESIDE_THIN = 13;

/** The room between the brace by all the strips and its number, for the ring round it. */
const BESIDE_NUMBER = 7;

/** How wide a figure of a number is reckoned, in its type's size, in the widest of the faces. */
const FIGURE = 0.66;

const numberWidth = (text: string, size: number): number => text.length * FIGURE * size;

/** What a part of a strip is, as the panel lays it. */
export type PieceIs = "unit" | "more" | "same" | "part" | "taken" | "piece" | "rest";

export interface LaidPiece {
  readonly id: string;
  readonly is: PieceIs;
  readonly box: Box;
  /** The number written in it, with its type, or null; `trying` where it is one supposed. */
  readonly number: string | null;
  readonly size: number;
  readonly trying: boolean;
}

/** The parts of a whole's last cut as a tap takes them: those left, and those crossed out. */
export interface LaidTaps {
  /** The next part a tap crosses out, over every part still left; null where none is. */
  readonly next: { readonly id: string; readonly box: Box } | null;
  /** The last part crossed out, over every one of the cut; null where none is. */
  readonly last: { readonly id: string; readonly box: Box } | null;
}

export interface LaidStrip {
  readonly strip: Strip;
  /** Its place among the scene's, from 0. */
  readonly at: number;
  readonly box: Box;
  /** Where its name is written: its middle, its foot's line above the braces. */
  readonly name: { readonly x: number; readonly y: number; readonly size: number } | null;
  readonly pieces: readonly LaidPiece[];
  readonly taps: LaidTaps | null;
}

/** A brace as laid: its two ends along the strip, or by all the strips; its number and where. */
export interface LaidBrace {
  readonly at: number;
  readonly brace: Brace;
  readonly side: "over" | "under" | "beside";
  /** The box of its curve, the point in the middle of its far side. */
  readonly curve: Box;
  readonly number: { readonly x: number; readonly y: number; readonly size: number };
  /** The number and the curve together. */
  readonly box: Box;
  /** What it says: its number, "?", a number supposed, or a share as `3/8`. */
  readonly text: string;
  /** The share it says, drawn with one number over the other; null for any other. */
  readonly share: Share | null;
  readonly trying: boolean;
  /** Whether a number supposed breaks it. */
  readonly broken: boolean;
  /**
   * Whether it stands: over a whole's parts once they are there, or while a number is supposed. One
   * that does not is drawn with the answer alone.
   */
  readonly stands: boolean;
}

/** So many parts of so many. */
export interface Share {
  readonly num: number;
  readonly den: number;
}

export interface LaidCut {
  readonly id: string;
  readonly box: Box;
  /** The strip it cuts, or null for the button that takes a move back. */
  readonly strip: string | null;
  readonly face: string;
  /** Whether nothing is left to cut. */
  readonly done: boolean;
}

export interface StripsLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly strips: readonly LaidStrip[];
  readonly braces: readonly LaidBrace[];
  readonly buttons: readonly LaidCut[];
  readonly numbers: readonly LaidPill<{ readonly n: number }>[];
  readonly options: readonly LaidPill<Option>[];
  readonly written: number | null;
  readonly chosen: string | null;
}

/** What the panel is laid for beside its scene, its state and its width. */
export interface Around {
  readonly lang: Language;
  /** The parts a lesson's step hides, by their IDs. */
  readonly hidden?: readonly string[];
  /** Whether the host takes every touch of a child's task: no button and no number is laid. */
  readonly hosted?: boolean;
}

/** The width of an amount, by the scale that fills a room with the longest strip. */
type Scale = (amount: number) => number;

export function scaleOf(scene: StripsScene, room: number): Scale {
  const longest = Math.max(...scene.amounts.whole.values());
  return (amount) => (amount * room) / longest;
}

/** A strip's parts now, and the width it has with every cut made. */
interface Drawn {
  readonly width: number;
  readonly pieces: readonly LaidPiece[];
  readonly taps: LaidTaps | null;
}

/** The type of a number in a part: the panel's, smaller where the part is narrower. */
const faceSize = (text: string, width: number, most: number): number =>
  Math.min(most, (width - 3) / (FIGURE * text.length));

const numberIn = (n: string | null, width: number, most: number, trying = false) => ({
  number: n,
  size: n === null ? 0 : faceSize(n, width, most),
  trying,
});

function unitsDrawn(
  scene: StripsScene,
  strip: Extract<Strip, { readonly form: "units" }>,
  at: { readonly x: number; readonly y: number; readonly height: number },
  scale: Scale,
  face: number,
  unit: { readonly text: string | null; readonly trying: boolean },
): Drawn {
  const each = scene.amounts.unit === null ? 0 : scale(scene.amounts.unit);
  const box = (x: number, width: number): Box => ({ x, y: at.y, width, height: at.height });
  const units = Array.from(
    { length: strip.units },
    (_, i): LaidPiece => ({
      id: piecePart(strip.id, i + 1),
      is: "unit",
      box: box(at.x + i * each, each),
      ...numberIn(unit.text, each, face, unit.trying),
    }),
  );
  const x = at.x + strip.units * each;
  if (strip.same) {
    const width = scale(scene.amounts.same as number);
    const same: LaidPiece = {
      id: morePart(strip.id),
      is: "same",
      box: box(x, width),
      ...numberIn(null, width, face),
    };
    return { width: x + width - at.x, pieces: [...units, same], taps: null };
  }
  if (strip.more === 0) return { width: x - at.x, pieces: units, taps: null };
  const width = scale(strip.more);
  const more: LaidPiece = {
    id: morePart(strip.id),
    is: "more",
    box: box(x, width),
    ...numberIn(String(strip.more), width, face),
  };
  return { width: x + width - at.x, pieces: [...units, more], taps: null };
}

function piecesDrawn(
  scene: StripsScene,
  state: StripsState,
  strip: Extract<Strip, { readonly form: "by" }>,
  at: { readonly x: number; readonly y: number; readonly height: number },
  scale: Scale,
  face: number,
): Drawn {
  const { full, rest } = piecesIn(scene, strip);
  const width = scale(scene.amounts.whole.get(strip.id) as number);
  // What is left over is a finger's width while the pieces keep room for their number, and never
  // less than half a piece.
  const least = Math.min(LEAST, Math.max(width / (2 * full + 1), width - full * PIECE));
  const last = rest === 0 ? 0 : Math.max(scale(rest), least);
  const each = (width - last) / full;
  const off = cutOff(scene, state, strip);
  const pieces = Array.from(
    { length: off },
    (_, i): LaidPiece => ({
      id: piecePart(strip.id, i + 1),
      is: "piece",
      box: { x: at.x + i * each, y: at.y, width: each, height: at.height },
      ...numberIn(String(strip.size), each, face),
    }),
  );
  if (off < full || rest === 0) return { width, pieces, taps: null };
  const over: LaidPiece = {
    id: restPart(strip.id),
    is: "rest",
    box: { x: at.x + full * each, y: at.y, width: last, height: at.height },
    ...numberIn(null, 0, face),
  };
  return { width, pieces: [...pieces, over], taps: null };
}

/**
 * The parts of a last cut as two targets side by side, those crossed out and those left, each a
 * finger wide at least and none past the panel's left edge.
 */
function runsOf(parts: readonly LaidPiece[], count: number): LaidTaps {
  const [next, gone] = [parts[count], count === 0 ? undefined : parts[count - 1]];
  const finger = LEAST + 0.5;
  const from = parts[0]?.box.x ?? 0;
  const end = (one: LaidPiece) => one.box.x + one.box.width;
  const left = gone === undefined ? from : Math.max(0, Math.min(from, end(gone) - finger));
  const middle = gone === undefined ? from : Math.max(end(gone), left + finger);
  const right = Math.max(...parts.map(end), middle + finger);
  const run = (one: LaidPiece | undefined, x: number, to: number) =>
    one === undefined ? null : { id: one.id, box: { ...one.box, x, width: to - x } };
  return { next: run(next, middle, right), last: run(gone, left, middle) };
}

/**
 * A whole with the parts of its cuts so far: those taken at each cut from the left, crossed out,
 * then what is left, in the parts of the last cut.
 */
function wholeDrawn(
  scene: StripsScene,
  state: StripsState,
  strip: Extract<Strip, { readonly form: "into" }>,
  at: { readonly x: number; readonly y: number; readonly height: number },
  scale: Scale,
): Drawn {
  const width = scale(scene.amounts.whole.get(strip.id) as number);
  const taken = takenOf(scene, state, strip);
  const pieces: LaidPiece[] = [];
  let [x, left] = [at.x, width];
  let last: LaidPiece[] = [];
  taken.forEach((count, k) => {
    const parts = strip.cuts[k]?.parts ?? 1;
    const each = left / parts;
    const shown = k === taken.length - 1 ? parts : count;
    last = Array.from(
      { length: shown },
      (_, i): LaidPiece => ({
        id: cutPiece(strip.id, k + 1, i + 1),
        is: i < count ? "taken" : "part",
        box: { x: x + i * each, y: at.y, width: each, height: at.height },
        ...numberIn(null, 0, 0),
      }),
    );
    pieces.push(...last);
    x += count * each;
    left -= count * each;
  });
  const taps = scene.take && last.length > 0 ? runsOf(last, taken.at(-1) ?? 0) : null;
  return { width, pieces, taps };
}

/** Where a brace stands along its strip with every cut made as the scene tells: its two ends. */
function endsOf(scene: StripsScene, over: Over, widths: Widths, x: number): [number, number] {
  if (over.of === "all") return [x, x];
  if (over.of === "difference") {
    return [x + widths.whole(over.than), x + widths.whole(over.more)];
  }
  if (over.of === "strip") return [x, x + widths.whole(over.strip)];
  if (over.of === "units") return [x + (over.from - 1) * widths.unit, x + over.to * widths.unit];
  if (over.of === "same")
    return [x + widths.whole(over.strip) - widths.same, x + widths.whole(over.strip)];
  const strip = scene.strips.find((one) => one.id === over.strip) as Extract<
    Strip,
    { readonly form: "into" }
  >;
  const whole = widths.whole(over.strip);
  const from = (cuts: number) => {
    const share = leftAfter(strip, cuts);
    return x + whole - (whole * share.num) / share.den;
  };
  if (over.of === "left") return [from(over.after), x + whole];
  const start = from(over.cut - 1);
  if (over.of === "taken") return [start, from(over.cut)];
  // One part of a cut is the first, which a tap crosses out first.
  return [start, start + (x + whole - start) / (strip.cuts[over.cut - 1]?.parts ?? 1)];
}

interface Widths {
  whole(strip: string): number;
  readonly unit: number;
  /** The part that is the same in several strips. */
  readonly same: number;
}

/** The strip a brace is laid at; null for the one by all of them. */
const stripAt = (over: Over): string | null =>
  over.of === "all" ? null : over.of === "difference" ? over.more : over.strip;

/** Whether a brace stands under its strip: the one of the whole of it, which is always there. */
const isUnder = (over: Over): boolean => over.of === "strip";

/**
 * Whether a brace over a whole's parts has them to stand over: its cut made, its parts taken; over
 * one part, however many are.
 */
export function stands(scene: StripsScene, state: StripsState, over: Over): boolean {
  if (over.of !== "left" && over.of !== "taken" && over.of !== "one") return true;
  const strip = scene.strips.find((one) => one.id === over.strip);
  if (strip?.form !== "into") return true;
  const taken = takenOf(scene, state, strip);
  if (over.of === "one" && taken.length < over.cut) return false;
  const cuts = over.of === "left" ? over.after : over.of === "one" ? over.cut - 1 : over.cut;
  return strip.cuts.slice(0, cuts).every((cut, k) => taken[k] === cut.taken);
}

/**
 * What a brace says now: its number, its share, "?", or the number supposed for the "?". What a unit
 * supposed would make of the "?" is the learner's to find, so the "?" stands.
 */
function saysNow(
  scene: StripsScene,
  { over, number }: Brace,
  supposed: Supposed | null,
): Pick<LaidBrace, "text" | "trying" | "share"> {
  const plain = { trying: false, share: null };
  if (number === SHARE) {
    const share = shareOf(scene.strips, over) as Share;
    return { text: `${share.num}/${share.den}`, trying: false, share };
  }
  if (number !== null) return { ...plain, text: String(number) };
  if (supposed === null || !("asked" in supposed)) return { ...plain, text: "?" };
  return { ...plain, text: String(supposed.asked), trying: true };
}

/**
 * The widest a brace's number gets, in figures: its own, or at the "?" any number supposed, of four
 * figures. The greatest, of five, is written smaller there, so that the strips lose no width to it.
 */
const widest = (scene: StripsScene, i: number): string => {
  const { number, over } = scene.braces[i] as Brace;
  if (number === SHARE) return String(shareOf(scene.strips, over)?.den ?? 1);
  const own = scene.amounts.braces[i] as number;
  return String(i === askedAt(scene) && scene.suppose ? Math.max(own, fourFigures) : own);
};

/** The type of what a brace says now, no wider than the room its number has. */
const braceSize = (scene: StripsScene, i: number, text: string, size: number): number =>
  Math.min(size, (size * widest(scene, i).length) / text.length);

/** Where the middle of a number stands beside the brace by all the strips. */
export const besideAt = (curve: Box, text: string, size: number): number =>
  curve.x + curve.width + BESIDE_NUMBER + numberWidth(text, size) / 2;

/** The unit's number as the units say it now. */
function unitSays(
  scene: StripsScene,
  state: StripsState,
  now: Tried | null,
): { readonly text: string | null; readonly trying: boolean } {
  if (now != null && now.unit !== null && isWhole(now.unit) && scene.unit === null) {
    return { text: String(now.unit.num), trying: true };
  }
  const told = scene.unit ?? writtenOf(scene, state);
  return { text: told === null ? null : String(told), trying: false };
}

/**
 * The lanes braces stand in over or under a strip, the nearest first, none over another's number:
 * how far from the strip each brace's begins, how far each brace's own room reaches, and the room of
 * all; a lane with a share on it is taller.
 */
function lanesOf(
  spans: readonly {
    readonly at: number;
    readonly room: [number, number];
    readonly brace: Brace;
  }[],
  s: Sizes,
) {
  const lanes: [number, number][][] = [];
  const tall: number[] = [];
  const laneOf = new Map<number, number>();
  for (const { at, room, brace } of spans) {
    const free = lanes.findIndex((lane) => lane.every(([a, b]) => room[1] <= a || room[0] >= b));
    const lane = free === -1 ? lanes.length : free;
    if (free === -1) lanes.push([room]);
    else lanes[free]?.push(room);
    laneOf.set(at, lane);
    tall[lane] = Math.max(tall[lane] ?? 0, brace.number === SHARE ? s.share.room : s.brace.room);
  }
  const from = (lane: number) => tall.slice(0, lane).reduce((sum, one) => sum + one, 0);
  const lane = (at: number) => laneOf.get(at) as number;
  return {
    from: (at: number) => from(lane(at)),
    to: (at: number) => from(lane(at) + 1),
    all: from(tall.length),
  };
}

/** The panel of a scene of strips at a state and a width. */
export function stripsLayout(
  scene: StripsScene,
  state: StripsState,
  width: number,
  { lang, hidden = [], hosted = false }: Around,
): StripsLayout {
  const on = device(width);
  const s = STRIP_SIZES[on];
  const supposed = supposedIn(scene, state);
  const noBrace = hiddenBraces(scene, hidden);
  const now = supposed === null ? null : tried(scene, supposed, (i) => noBrace.has(bracePart(i)));
  const beside = scene.braces.findIndex(({ over }) => over.of === "all");
  const besideRoom =
    beside === -1
      ? 0
      : 3 +
        s.brace.deep +
        BESIDE_NUMBER +
        numberWidth(widest(scene, beside), s.brace.size) +
        BESIDE_NUMBER / 2;
  const thin = scene.take ? Math.max(0, BESIDE_THIN - s.edge - besideRoom) : 0;
  const room = width - 2 * s.edge - besideRoom - thin;
  const scale = scaleOf(scene, room);
  const unit = unitSays(scene, state, now);
  const drawn = (strip: Strip, y: number): Drawn => {
    const at = { x: s.edge, y, height: s.height };
    if (strip.form === "units") return unitsDrawn(scene, strip, at, scale, s.face, unit);
    if (strip.form === "by") return piecesDrawn(scene, state, strip, at, scale, s.face);
    return wholeDrawn(scene, state, strip, at, scale);
  };
  const wide = new Map(scene.strips.map((strip) => [strip.id, drawn(strip, 0).width]));
  const widths: Widths = {
    whole: (strip) => wide.get(strip) as number,
    unit: scene.amounts.unit === null ? 0 : scale(scene.amounts.unit),
    same: scene.amounts.same === null ? 0 : scale(scene.amounts.same),
  };
  const cutHere = hosted ? [] : cutStrips(scene);
  const noCut = hiddenCuts(scene, hidden);

  const strips: LaidStrip[] = [];
  const braces: LaidBrace[] = [];
  const buttons: LaidCut[] = [];
  let y = s.top;
  // The foot of what is shown: the room of a hidden button or brace at the panel's foot is given back.
  let foot = y;
  scene.strips.forEach((strip, at) => {
    if (at > 0) y += s.between;
    const spans = scene.braces.flatMap((brace, i) => {
      if (stripAt(brace.over) !== strip.id) return [];
      const [from, to] = endsOf(scene, brace.over, widths, s.edge);
      const half = numberWidth(widest(scene, i), s.brace.size) / 2 + 3;
      const middle = Math.min(Math.max((from + to) / 2, half), width - half);
      const span = { at: i, brace, from, to, middle };
      return [
        {
          ...span,
          room: [Math.min(from, middle - half), Math.max(to, middle + half)] as [number, number],
        },
      ];
    });
    const over = spans.filter(({ brace }) => !isUnder(brace.over));
    const under = spans.filter(({ brace }) => isUnder(brace.over));
    // The shorter stands nearer the strip, so that a part's brace lies within the whole's.
    const inward = (side: typeof spans) =>
      [...side].sort((a, b) => a.to - a.from - (b.to - b.from) || a.at - b.at);
    const [upper, lower] = [lanesOf(inward(over), s), lanesOf(inward(under), s)];
    const name =
      strip.label === null ? null : { x: s.edge, y: y + s.name.room / 2 - 1, size: s.name.size };
    if (name !== null) y += s.name.room + (upper.all === 0 ? UNDER_NAME : 0);
    y += upper.all;
    const top = y;
    const laid = drawn(strip, top);
    const box = { x: s.edge, y: top, width: laid.width, height: s.height };
    strips.push({ strip, at, box, name, pieces: laid.pieces, taps: laid.taps });
    y += s.height;
    for (const { at: i, brace, from, to, middle } of spans) {
      const down = isUnder(brace.over);
      const past = (down ? lower : upper).from(i);
      const { deep } = s.brace;
      const near = down ? y + past + 2 : top - past - 2 - deep;
      const curve = { x: from, y: near, width: to - from, height: deep };
      const says = saysNow(scene, brace, supposed);
      const { share } = says;
      const face = share === null ? braceSize(scene, i, says.text, s.brace.size) : s.share.size;
      // How tall what it says is: a number, or one over the other.
      const size = share === null ? s.brace.size : s.share.room - s.brace.room + s.brace.size;
      const number = {
        x: middle,
        y: down ? near + deep + size / 2 + 3 : near - size / 2 - 3,
        size: face,
      };
      const half = numberWidth(share === null ? says.text : String(share.den), face) / 2 + 2;
      const left = Math.min(from, middle - half);
      braces.push({
        at: i,
        brace,
        side: down ? "under" : "over",
        curve,
        number,
        box: {
          x: left,
          y: Math.min(near, number.y - size / 2),
          width: Math.max(to, middle + half) - left,
          height: deep + size + 3,
        },
        ...says,
        broken: now?.broken === i,
        stands: now !== null || stands(scene, state, brace.over),
      });
    }
    const lanesShown = under
      .filter(({ at: i }) => !noBrace.has(bracePart(i)))
      .map(({ at: i }) => lower.to(i));
    foot = y + Math.max(0, ...lanesShown);
    y += lower.all;
    if (!cutHere.includes(strip.id) || strip.form === "units") return;
    y += s.button.above;
    const { faces, face, done } = cutFace(scene, state, strip, lang);
    const own = ICON_ROOM + Math.max(...faces.map((one) => reckon(one))) * s.pill.size + s.pill.pad;
    const id = cutButton(strip.id);
    const row = { x: s.edge, y, height: s.button.height };
    if (!noCut.has(id)) {
      buttons.push({ id, box: { ...row, width: own }, strip: strip.id, face, done });
    }
    if (strip.id === cutHere.at(-1) && !noCut.has(UNDO_CUT)) {
      const x = s.edge + own + s.button.gap;
      const box = { ...row, x, width: s.pill.least };
      buttons.push({ id: UNDO_CUT, box, strip: null, face: "", done: false });
    }
    y += s.button.height;
    if (buttons.some(({ box }) => box.y === row.y)) foot = y;
  });
  if (beside !== -1) {
    const brace = scene.braces[beside] as Brace;
    const [first, last] = [strips[0] as LaidStrip, strips.at(-1) as LaidStrip];
    const x = s.edge + room + 3;
    const top = first.box.y;
    const curve = { x, y: top, width: s.brace.deep, height: last.box.y + last.box.height - top };
    const says = saysNow(scene, brace, supposed);
    const size = braceSize(scene, beside, says.text, s.brace.size);
    const wideAs = numberWidth(says.text, size);
    const number = { x: besideAt(curve, says.text, size), y: top + curve.height / 2, size };
    const box = { ...curve, width: s.brace.deep + BESIDE_NUMBER + wideAs };
    const broken = now?.broken === beside;
    braces.push({
      at: beside,
      brace,
      side: "beside",
      curve,
      number,
      box,
      ...says,
      broken,
      stands: true,
    });
  }
  const bracesShown = braces
    .filter(({ at }) => !noBrace.has(bracePart(at)))
    .sort((a, b) => a.at - b.at);

  const cards =
    hosted || scene.numbers === null ? null : scene.numbers.map((n) => ({ n, label: String(n) }));
  const noNumber = hiddenNumbers(scene, hidden);
  const every = pillsUnder(cards, width, s.edge, y, s.pill);
  const numbers = every.laid.filter(({ option }) => !noNumber.has(numberPart(option.n)));
  const noOption = hiddenOptions(scene, hidden);
  const options = pillsUnder(
    scene.options,
    width,
    s.edge,
    every.bottom,
    s.pill,
    (option) => !noOption.has(`option-${option.id}`),
  ).laid;
  const feet = [...numbers, ...options].map(({ box }) => box.y + box.height);
  return {
    width,
    height: Math.max(foot, ...feet) + s.top,
    device: on,
    strips,
    braces: bracesShown,
    buttons,
    numbers,
    options,
    written: writtenOf(scene, state),
    chosen: pickedOf(scene, state),
  };
}

/** The room the scissors take on a button, left of its words. */
export const ICON_ROOM = 34;
