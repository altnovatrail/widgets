// What a state of a ring shows on the panel of cycle, worked out with no DOM and moving no place,
// room or button. On a ring of rests each jump is an arc through the ring, in the colour of its
// size, with its arrow at the place it lands on, and a cell of the strip under it: the jump over
// what is then left over; the place the count stops at is filled. On a ring of last digits the
// digits are written as far as the state has them, an arc along the ring from each to the next, the
// last of them back to the first; a token then stands at the place the count has come to, and the
// ring's middle says how many times of how many. An answer supposed is laid beside the count that
// denies it: its place rimmed, or, where the ring has no such place, a tag in the middle. A jump
// runs the token along its arc, a whole round or more of them once round. Beside them, what the
// solver's showings lay: the strip of the goal's jumps, or the digits with the rounds in the times
// taken; and the answer's place ringed.
import { divideWithRemainder } from "../../cores/arith.js";
import { jumpsPart } from "../../kinds/cycle/parts.js";
import { digitPlace, landsOn, placePart } from "../../kinds/cycle/ring.js";
import {
  claimed,
  digitsWritten,
  jumpsMade,
  ringAnswer,
  timesCounted,
} from "../../kinds/cycle/ringPlay.js";
import { type DigitsScene, jumpsOf, type RingScene } from "../../kinds/cycle/ringScene.js";
import type { Box, Point } from "../frame.js";
import { HOP_MS } from "../line/layout.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import type { DaysShowing } from "./daysShown.js";
import { wordsIn } from "./drift.js";
import { atAngle } from "./layout.js";
import { type LaidPlace, type RingLayout, ringParts, ringWords } from "./ring.js";
import { type Language, ringSaid, said } from "./text.js";

/** What a state holds, as the kind reads it: the jumps, or the digits and the count; and a claim. */
export interface RingHeld {
  readonly jumps: readonly number[];
  readonly written: number;
  readonly count: number;
  readonly claim: { readonly answer: number; readonly fits: boolean } | null;
}

export function ringHeldOf(scene: RingScene, state: unknown): RingHeld {
  const answer = claimed(scene, state);
  const claim = answer === null ? null : { answer, fits: answer === ringAnswer(scene) };
  return scene.mode === "rests"
    ? { jumps: jumpsMade(scene, state), written: 0, count: 0, claim }
    : { jumps: [], written: digitsWritten(scene, state), count: timesCounted(scene, state), claim };
}

/** What the panel lays of a state under the solver's showing: a claim that fails is let go. */
export const ringUnder = (held: RingHeld, showing: unknown): RingHeld =>
  showing === undefined || held.claim?.fits !== false ? held : { ...held, claim: null };

/** The place a state's count stands at, by its number; none where nothing is counted. */
export function standing(scene: RingScene, held: RingHeld): number | null {
  if (scene.mode === "rests") {
    const start = scene.jump === null ? null : 0;
    return landsOn(scene.ring.places, held.jumps).at(-1) ?? start;
  }
  return held.count === 0 ? null : digitPlace(scene.ring.digits.length, held.count);
}

const placeOf = (l: RingLayout, place: number): LaidPlace => {
  const found = l.places.find((laid) => laid.place === place);
  if (found === undefined) throw new Error(`no place ${place} on the ring`);
  return found;
};

/** A bend of an arc through the ring: its two ends' places and the point it is drawn towards. */
interface Bend {
  readonly from: Point;
  readonly over: Point;
  readonly to: Point;
}

/** How far an arc bends in from its chord to the centre, and aside, so that two ways keep apart. */
const INWARD = 0.45;
const ASIDE = 9;
/**
 * Between places as near as neighbours there is no room beside the chord: the arc dips in under
 * both, one way deeper than the other, by so many radii of a place.
 */
const NEAR = 3.5;
const DIP = { on: 3.4, back: 2.6 } as const;

/** The arc of a jump from a place to another. */
function bendOf(l: RingLayout, from: Point, to: Point): Bend {
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const aside = { x: -(to.y - from.y) / long, y: (to.x - from.x) / long };
  if (long < NEAR * l.place) {
    const inward = { x: l.centre.x - middle.x, y: l.centre.y - middle.y };
    const deep = Math.hypot(inward.x, inward.y) || 1;
    const on = aside.x * inward.x + aside.y * inward.y > 0;
    const dip = Math.min(deep, (on ? DIP.on : DIP.back) * l.place) / deep;
    return { from, over: { x: middle.x + inward.x * dip, y: middle.y + inward.y * dip }, to };
  }
  return {
    from,
    over: {
      x: middle.x + (l.centre.x - middle.x) * INWARD + aside.x * ASIDE,
      y: middle.y + (l.centre.y - middle.y) * INWARD + aside.y * ASIDE,
    },
    to,
  };
}

/** The point of an arc at a share of it, 0 to 1. */
const along = ({ from, over, to }: Bend, p: number): Point => {
  const q = 1 - p;
  return {
    x: q * q * from.x + 2 * q * p * over.x + p * p * to.x,
    y: q * q * from.y + 2 * q * p * over.y + p * p * to.y,
  };
};

/** The share of an arc from an end, 0 or 1, where it leaves the place there. */
function clearShare(bend: Bend, end: 0 | 1, out: number): number {
  const at = end === 0 ? bend.from : bend.to;
  for (let step = 1; step <= 20; step++) {
    const share = Math.abs(end - step / 40);
    const p = along(bend, share);
    if (Math.hypot(p.x - at.x, p.y - at.y) >= out) return share;
  }
  return 0.5;
}

/** The head of an arrow: its tip, where it comes from and its length. */
function headOf(look: string, tip: Point, from: Point, size: number): Drawn {
  const long = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
  const ux = (tip.x - from.x) / long;
  const uy = (tip.y - from.y) / long;
  const back = { x: tip.x - ux * size, y: tip.y - uy * size };
  const half = size * 0.5;
  const corner = (side: number) => `${back.x - uy * half * side} ${back.y + ux * half * side}`;
  return path(look, `M${tip.x} ${tip.y} L${corner(1)} L${corner(-1)} Z`);
}

/** The arc of a jump with its arrow, from the rim of one place to the rim of the other. */
function jumpArc(l: RingLayout, from: number, to: number, size: number): Drawn[] {
  const bend = bendOf(l, placeOf(l, from).at, placeOf(l, to).at);
  const start = along(bend, clearShare(bend, 0, l.place + 1));
  const tip = along(bend, clearShare(bend, 1, l.place + 1));
  const end = along(bend, clearShare(bend, 1, l.place + 1 + l.sizes.head * 0.8));
  return [
    path(
      `jump-arc jump-${size}`,
      `M${start.x} ${start.y} Q${bend.over.x} ${bend.over.y} ${end.x} ${end.y}`,
    ),
    headOf(`jump-head jump-${size}`, tip, end, l.sizes.head),
  ];
}

const WHOLE = 2 * Math.PI;

/** The turn along the ring from a digit's place to the next one's, past the last back to the first. */
function turnTo(l: RingLayout, scene: DigitsScene, place: number): number {
  const { length } = scene.ring.digits;
  const from = placeOf(l, place).angle;
  return place === length ? WHOLE - from : placeOf(l, place + 1).angle - from;
}

/** The arc along the ring from a digit to the next, with its arrow. */
function roundArc(l: RingLayout, scene: DigitsScene, place: number): Drawn[] {
  const from = placeOf(l, place).angle;
  const clear = (l.place + 2) / l.radius;
  const to = from + turnTo(l, scene, place) - clear;
  const head = (l.sizes.head * 0.8) / l.radius;
  const start = atAngle(l.centre, from + clear, l.radius);
  const end = atAngle(l.centre, to - head, l.radius);
  const large = to - head - from - clear > Math.PI ? 1 : 0;
  const tip = atAngle(l.centre, to, l.radius);
  return [
    path(
      "round-arc",
      `M${start.x} ${start.y} A${l.radius} ${l.radius} 0 ${large} 1 ${end.x} ${end.y}`,
    ),
    headOf("round-head", tip, end, l.sizes.head),
  ];
}

/** A place as a state shows it: what is written there, and its look. */
function placeFigures(l: RingLayout, at: Point, look: string, text: string): Drawn[] {
  return [
    circle(`place${look}`, at.x, at.y, l.place),
    ...(text === "" ? [] : [words(`place-text${look}`, at.x, at.y, l.place * 1.05, text)]),
  ];
}

/** What a place of the ring writes in a state: what is left over there, or its digit once written. */
function writtenAt(l: RingLayout, held: RingHeld, place: number): string {
  const { ring } = l;
  if (ring.mode === "rests") return String(place);
  return place <= held.written ? String(ring.ring.digits[place - 1] ?? "") : "";
}

/**
 * The places in the order of the ring, each as the state fills it, the one the count stands at
 * filled in; an unwritten one is dashed.
 */
function placesLaid(l: RingLayout, held: RingHeld, now: number | null): Drawn[] {
  const { ring } = l;
  const closed = ring.mode === "digits" && held.written > ring.ring.digits.length;
  return l.places.flatMap(({ place, at }) => {
    const text = writtenAt(l, held, place);
    // Once the ring is closed the rooms its digits never came to are gone.
    if (text === "") return closed ? [] : placeFigures(l, at, " empty", "");
    return placeFigures(l, at, place === now ? " now" : "", text);
  });
}

/** The arcs of a state, and its strip on a ring of rests. */
function arcsLaid(l: RingLayout, held: RingHeld): Drawn[] {
  const { ring } = l;
  if (ring.mode === "digits") {
    const drawn = Math.min(held.written - 1, ring.ring.digits.length);
    return Array.from({ length: Math.max(0, drawn) }, (_, i) => roundArc(l, ring, i + 1)).flat();
  }
  const lands = landsOn(ring.ring.places, held.jumps);
  return [
    ...held.jumps.flatMap((by, i) =>
      jumpArc(l, lands[i - 1] ?? 0, lands[i] as number, sizeOf(ring, by)),
    ),
    ...stripLaid(l, held.jumps, null),
  ];
}

/** Which of the sizes offered a jump is, which gives its colour. */
const sizeOf = (scene: RingScene, by: number): number =>
  scene.mode === "rests" ? Math.max(0, scene.jump?.by.indexOf(by) ?? 0) : 0;

/** The strip's cells of jumps made: each jump over what is then left over, in a look or its own. */
function stripLaid(l: RingLayout, jumps: readonly number[], look: string | null): Drawn[] {
  const { ring, cells } = l;
  if (ring.mode !== "rests") return [];
  const lands = landsOn(ring.ring.places, jumps);
  return jumps.flatMap((by, i) => {
    const cell = cells[i];
    if (cell === undefined) return [];
    const half = { ...cell, height: cell.height / 2 };
    const own = look ?? `jump-text jump-${sizeOf(ring, by)}`;
    const size = cell.height * 0.4;
    return [
      rect("jump-cell", cell.x + 1, cell.y, cell.width - 2, cell.height, 5),
      wordsIn(own, half, size, `+${by}`),
      wordsIn(
        look ?? "jump-land",
        { ...half, y: cell.y + half.height },
        size * 1.1,
        String(lands[i]),
      ),
    ];
  });
}

/** The room in the ring's middle, clear of its places. */
function middle(l: RingLayout): Box {
  const half = (l.radius - l.place) * 0.78;
  return { x: l.centre.x - half, y: l.centre.y - half, width: 2 * half, height: 2 * half };
}

/** The times taken in the middle of a ring of last digits: how many are counted, of how many. */
function countLaid(l: RingLayout, held: RingHeld, lang: Language): Drawn[] {
  const { ring } = l;
  if (ring.mode !== "digits" || ring.ring.taken === null || !ring.counts) return [];
  const m = middle(l);
  const line = m.height / 3;
  const s = l.sizes;
  return [
    wordsIn("count-now", { ...m, height: line }, s.face * 1.2, String(held.count)),
    wordsIn(
      "caption",
      { ...m, y: m.y + line, height: line * 0.8 },
      s.caption,
      ringSaid(lang).of(ring.ring.taken),
    ),
  ];
}

/** The place a claim is of, by its number; null where the ring has none such. */
function claimedPlace(scene: RingScene, answer: number): number | null {
  if (scene.mode === "rests") return answer < scene.ring.places ? answer : null;
  const at = scene.ring.digits.indexOf(answer);
  return at < 0 ? null : at + 1;
}

/** A claim that fails: its place rimmed, or a tag in the ring's middle where it has none. */
function claimLaid(l: RingLayout, held: RingHeld): Drawn[] {
  const { claim } = held;
  if (claim === null || claim.fits) return [];
  const place = claimedPlace(l.ring, claim.answer);
  if (place !== null) {
    const { at } = placeOf(l, place);
    return [circle("off-rim", at.x, at.y, l.place)];
  }
  const m = middle(l);
  const text = String(claim.answer);
  const size = l.sizes.face;
  const height = size * 1.5;
  const width = size * (0.7 * text.length + 0.8);
  // The count keeps the upper part of the middle of a ring of last digits.
  const y = l.ring.mode === "rests" ? l.centre.y - height / 2 : m.y + m.height - height;
  const box = { x: l.centre.x - width / 2, y, width, height };
  return [
    rect("off-tag", box.x, box.y, box.width, box.height, 6),
    words("off-text", l.centre.x, y + height / 2, size, text),
  ];
}

/** What a state lays over the layout, in the order it is drawn, and the token where it now flies. */
export function ringLaid(l: RingLayout, held: RingHeld, lang: Language, token?: Point): Drawn[] {
  return [
    ...ringWords(l, lang),
    ...arcsLaid(l, held),
    ...placesLaid(l, held, token === undefined ? standing(l.ring, held) : null),
    ...countLaid(l, held, lang),
    ...claimLaid(l, held),
    ...(token === undefined ? [] : [circle("token", token.x, token.y, l.place)]),
  ];
}

/** How long a round of the ring runs, and the most any motion does. */
const ROUND_MS = 2 * HOP_MS;
const MOST_MS = 6 * HOP_MS;

/** What a motion runs: the jumps added, the digits added, or how far along a closed ring. */
interface Leg {
  readonly jumps: readonly number[];
  readonly digits: number;
  readonly count: number;
}

/** What is added from a state to the next; nothing where the next takes something back. */
function legOf(before: RingHeld, after: RingHeld): Leg {
  const kept = before.jumps.every((by, i) => after.jumps[i] === by);
  return {
    jumps: kept ? after.jumps.slice(before.jumps.length) : [],
    digits: Math.max(0, after.written - before.written),
    count: after.written === before.written ? Math.max(0, after.count - before.count) : 0,
  };
}

/** How long the motion from one state to the next lasts: a hop's time a jump or a digit. */
export function ringMotionOf(scene: RingScene, before: RingHeld, after: RingHeld): number {
  const leg = legOf(before, after);
  const hops = leg.jumps.length + leg.digits;
  if (hops > 0) return Math.min(MOST_MS, hops * HOP_MS);
  if (leg.count === 0 || scene.mode !== "digits") return 0;
  return leg.count >= scene.ring.digits.length ? ROUND_MS : leg.count * HOP_MS;
}

/** A state as a motion lays it: what has landed, and the token on its way. */
export interface RingMoving {
  readonly held: RingHeld;
  readonly token?: Point;
}

/** The token on the ring's line, a turn on from a place. */
const turned = (l: RingLayout, place: number, turn: number): Point =>
  atAngle(l.centre, placeOf(l, place).angle + turn, l.radius);

/**
 * What the motion from one state to the next lays at a share of its time, 0 to 1: each jump along
 * its arc in turn, each digit to the next place along the ring, or the count along the ring, whole
 * rounds as one. A claim is laid once all has landed.
 */
export function ringMovingAt(
  l: RingLayout,
  before: RingHeld,
  after: RingHeld,
  share: number,
): RingMoving {
  const leg = legOf(before, after);
  const p = Math.min(1, Math.max(0, share));
  if (p >= 1) return { held: after };
  const hops = leg.jumps.length + leg.digits;
  const landed = Math.floor(p * hops);
  const q = eased(p * hops - landed);
  const { ring } = l;
  if (ring.mode === "rests") {
    if (hops === 0) return { held: after };
    const jumps = [...before.jumps, ...leg.jumps.slice(0, landed)];
    const from = landsOn(ring.ring.places, jumps).at(-1) ?? 0;
    const [to = 0] = landsOn(ring.ring.places, [from, leg.jumps[landed] ?? 0]).slice(-1);
    const bend = bendOf(l, placeOf(l, from).at, placeOf(l, to).at);
    return { held: { ...before, jumps, claim: null }, token: along(bend, q) };
  }
  if (leg.digits > 0) {
    const written = before.written + landed;
    const held = { ...before, written, claim: null };
    // The first digit is the number's own and comes from no other place.
    if (written === 0) return { held };
    return { held, token: turned(l, written, turnTo(l, ring, written) * q) };
  }
  if (leg.count === 0) return { held: after };
  return { held: { ...before, claim: null }, token: countingAt(l, ring, before, after, eased(p)) };
}

/** The token of a count on its way: along the places passed, after a whole round of them at most. */
function countingAt(
  l: RingLayout,
  scene: DigitsScene,
  before: RingHeld,
  after: RingHeld,
  share: number,
): Point {
  const { length } = scene.ring.digits;
  const from = standing(scene, before) ?? length;
  const to = standing(scene, after) ?? length;
  const on = placeOf(l, to).angle - placeOf(l, from).angle;
  return turned(l, from, (on <= 0 ? on + WHOLE : on) * share);
}

/**
 * Every part with what it shows of the state: each place, its digit once written, whether the count
 * stands there or an answer is claimed there that fails — or, where the ring has no such place,
 * beside the count that denies it —; the strip, its jumps with what each leaves over; the buttons.
 * What the solver's showing writes, a digit or the goal's jumps, is said where it stands.
 */
export function ringShownParts(
  l: RingLayout,
  held: RingHeld,
  lang: Language,
  showing?: DaysShowing,
): StagePart[] {
  const w = ringSaid(lang);
  const { ring } = l;
  const now = standing(ring, held);
  const { claim } = held;
  const off = claim === null || claim.fits ? null : claimedPlace(ring, claim.answer);
  const digits = ring.mode === "digits";
  const taken = digits && ring.counts ? w.counted(held.count, ring.ring.taken ?? 0) : "";
  const tag = tagLook(claim, off, lang);
  const laid = digits ? shownDigits(ring, held, showing) : new Map<string, string>();
  const looks = new Map(
    l.places.map(({ place }) => [
      placePart(place),
      [
        digits ? (laid.get(placePart(place)) ?? writtenAt(l, held, place)) : "",
        ...(place === now ? [w.now, taken, ...(digits ? tag : [])] : []),
        ...(place === off ? [said(lang).off] : []),
      ],
    ]),
  );
  if (!digits) {
    const shown = showing === undefined ? [] : shownJumps(ring, showing);
    looks.set(jumpsPart, [jumpsLook(ring, shown.length > 0 ? shown : held.jumps, lang), ...tag]);
  }
  return ringParts(l, lang).map((part) => ({
    ...part,
    look: (looks.get(part.id) ?? []).filter((word) => word !== "").join(", "),
  }));
}

/** What the strip says: "+7 to 7, +5 to 3". */
function jumpsLook(scene: RingScene, jumps: readonly number[], lang: Language): string {
  if (scene.mode !== "rests") return "";
  const lands = landsOn(scene.ring.places, jumps);
  return jumps.map((by, i) => ringSaid(lang).jumped(by, lands[i] as number)).join(", ");
}

/** What a claim the ring has no place for says: "11 doesn't fit". */
const tagLook = (claim: RingHeld["claim"], off: number | null, lang: Language): string[] =>
  claim === null || claim.fits || off !== null ? [] : [`${claim.answer} ${said(lang).off}`];

/**
 * The way of a goal: the places its jumps land on, or the digits in their order round the ring; or
 * a reason.
 */
export function ringWay(scene: RingScene): DaysShowing | string {
  if (scene.goal === null) return "no-goal";
  const places =
    scene.mode === "rests"
      ? landsOn(scene.ring.places, jumpsOf(scene.goal.terms))
      : scene.ring.digits.map((_, i) => i + 1);
  return { landed: places.map((place, i) => ({ part: placePart(place), hop: i + 1 })), framed: [] };
}

/** The answer of a goal: the place it stops at, or of the length every place; or a reason. */
export function ringAnswered(scene: RingScene): DaysShowing | string {
  const answer = ringAnswer(scene);
  if (answer === null) return "no-goal";
  if (scene.goal?.asks === "length") {
    return { landed: [], framed: Array.from({ length: answer }, (_, i) => placePart(i + 1)) };
  }
  const place = claimedPlace(scene, answer) ?? 0;
  return { landed: [], framed: [placePart(place)] };
}

/** The line of the rounds in the times taken: "35 = 8 × 4 + 3". */
function roundsLine(scene: DigitsScene): string {
  const taken = scene.ring.taken ?? 0;
  const { length } = scene.ring.digits;
  const { quotient, remainder } = divideWithRemainder(taken, length);
  return `${taken} = ${quotient} × ${length} + ${remainder}`;
}

/** The goal's jumps, which a showing of the way writes in the strip; none of the answer's. */
const shownJumps = (scene: RingScene, showing: DaysShowing): readonly number[] =>
  scene.mode === "rests" && scene.goal !== null && showing.landed.length > 0
    ? jumpsOf(scene.goal.terms)
    : [];

/** The digits a showing writes, by their places' parts: those it rings that are not written yet. */
function shownDigits(
  scene: DigitsScene,
  held: RingHeld,
  showing: DaysShowing | undefined,
): ReadonlyMap<string, string> {
  const ringed = new Set([
    ...(showing?.landed.map(({ part }) => part) ?? []),
    ...(showing?.framed ?? []),
  ]);
  const all = scene.ring.digits.map((digit, i) => [placePart(i + 1), String(digit)] as const);
  return new Map(all.slice(held.written).filter(([part]) => ringed.has(part)));
}

/**
 * What a showing lays: the way's places ringed, on a ring of rests with the goal's jumps written on
 * the strip in the solver's green over the state's own, on one of last digits with each digit not
 * yet written and the line of the rounds; and the answer's place ringed, its digit written there.
 */
export function ringShownLaid(
  l: RingLayout,
  held: RingHeld,
  showing: DaysShowing,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  const { ring } = l;
  const way = new Set(showing.landed.map((landed) => landed.part));
  const marks: Mark[] = [
    ...[...way].map((id): Mark => ({ id, kind: "way" })),
    ...showing.framed.map((id): Mark => ({ id, kind: "answer" })),
  ];
  if (ring.mode === "rests") {
    return { figures: stripLaid(l, shownJumps(ring, showing), "way-hop"), marks };
  }
  const written = shownDigits(ring, held, showing);
  const digits = l.places.flatMap(({ place, at }) => {
    const digit = written.get(placePart(place));
    if (digit === undefined) return [];
    return [
      circle("place", at.x, at.y, l.place),
      words("way-hop", at.x, at.y, l.place * 1.05, digit),
    ];
  });
  const line =
    l.line === null || ring.goal?.asks !== "last-digit" || way.size === 0
      ? []
      : [wordsIn("way-hop", l.line, l.line.height * 0.75, roundsLine(ring))];
  return { figures: [...digits, ...line], marks };
}
