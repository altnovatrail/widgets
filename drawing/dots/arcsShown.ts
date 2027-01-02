// A figure with half circles at a state on the panel of dots: its outline goes round every bulge
// and hollow, and straight where a bulge was moved off or a hollow was filled; the bulge moved lies
// in its hollow in the learner's violet, and leaves a dashed trace where it stood; the one chosen
// shows its radius with its number. An option's half circles are tinted, and the tutor's answer in
// green.

import { fractionText } from "../../cores/arith.js";
import { countedText, hollowPart, playFit, SHAPE_PART } from "../../kinds/dots/arcs.js";
import { answerText, type RoundsGoal, turnsOn } from "../../kinds/dots/rounds.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, path, words } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import { wordsWidth } from "../line/words.js";
import { inBox, type StagePart } from "../panel.js";
import { pathOf } from "./geometry.js";
import type { Target } from "./gesture.js";
import type { LaidArcs, LaidHalf, RoundsHeld } from "./roundsForm.js";
import { EASE, wordsIn } from "./roundsForm.js";
import { misfitCode, roundsSaid } from "./roundsText.js";
import { sumWords } from "./under.js";

const line = (look: string, points: readonly Point[]): Drawn => path(look, pathOf(points, false));
const shape = (look: string, points: readonly Point[]): Drawn => path(look, pathOf(points, true));

const bulgeIn = ({ turned }: RoundsHeld, hollow: number): number | null =>
  turned.fitted[hollow] ?? null;
const isMoved = ({ turned }: RoundsHeld, bulge: number): boolean =>
  turned.fitted.includes(bulge + 1);

/**
 * The figure's outline at a state: its corners, with the arc of every half circle that stands
 * between two.
 */
function outline(laid: LaidArcs, held: RoundsHeld): Point[] {
  const standing = [
    ...laid.bulges.filter((_, i) => !isMoved(held, i)),
    ...laid.hollows.filter((_, i) => bulgeIn(held, i) === null),
  ];
  return laid.corners.flatMap((corner, i) => {
    const next = laid.corners[(i + 1) % laid.corners.length] as Point;
    const along = { x: Math.sign(next.x - corner.x), y: Math.sign(next.y - corner.y) };
    const far = ({ middle }: LaidHalf) =>
      (middle.x - corner.x) * along.x + (middle.y - corner.y) * along.y;
    const on = standing.filter((half) => half.along.x === along.x && half.along.y === along.y);
    return [corner, ...on.sort((a, b) => far(a) - far(b)).flatMap(({ points }) => points)];
  });
}

/** The radius of a half circle chosen, from its middle to its top, with its number beside. */
function radiusFigures({ type }: LaidArcs, half: LaidHalf): Drawn[] {
  const { middle, out, along, radius, one } = half;
  const top = { x: middle.x + out.x * radius, y: middle.y + out.y * radius };
  const said = fractionText(one.radius);
  const beside = (out.x === 0 ? wordsWidth(said, type) : type) / 2 + 4;
  return [
    line("height-line", [middle, top]),
    words(
      "length cut",
      (middle.x + top.x) / 2 + Math.abs(along.x) * beside,
      (middle.y + top.y) / 2 - Math.abs(along.y) * beside,
      type,
      said,
    ),
  ];
}

/** The part of a round line between two of its points, about its middle, the shorter way. */
function arcBetween({ middle, radius }: LaidHalf, from: Point, to: Point): Point[] {
  const turn = (p: Point) => Math.atan2(p.y - middle.y, p.x - middle.x);
  const start = turn(from);
  const way = Math.atan2(Math.sin(turn(to) - start), Math.cos(turn(to) - start));
  return Array.from({ length: 25 }, (_, i) => {
    const at = start + (way * i) / 24;
    return { x: middle.x + radius * Math.cos(at), y: middle.y + radius * Math.sin(at) };
  });
}

/**
 * The two moons of a triangle: what the half circle of each leg leaves past the one of the longest
 * side.
 */
function moons(laid: LaidArcs): Point[][] {
  const [third] = laid.hollows as readonly [LaidHalf];
  return laid.bulges.map(({ points }) => [
    ...points,
    ...arcBetween(third, points[points.length - 1] as Point, points[0] as Point),
  ]);
}

function triangleFigures(laid: LaidArcs): Drawn[] {
  const [, , corner] = laid.corners as readonly [Point, Point, Point];
  const by = 9;
  return [
    ...moons(laid).map((points) => shape("painted yellow", points)),
    shape("figure-fill", laid.corners),
    ...[...laid.bulges, ...laid.hollows].map(({ points }) => line("line", points)),
    shape("figure-line", laid.corners),
    line("square-corner", [
      { x: corner.x + by, y: corner.y },
      { x: corner.x + by, y: corner.y - by },
      { x: corner.x, y: corner.y - by },
    ]),
    ...laid.lengths.map(({ box, words: said }) => wordsIn("length", box, laid.type, said)),
  ];
}

function sheetFigures(laid: LaidArcs, held: RoundsHeld): Drawn[] {
  const round = outline(laid, held);
  const [chosen] = [...laid.bulges, ...laid.hollows].filter(({ id }) => id === held.chosen);
  return [
    shape("figure-fill", round),
    ...laid.grid.map((one) => line("sheet", one)),
    // The side a half circle stands on, which the outline leaves.
    ...[...laid.bulges, ...laid.hollows].map(({ points }) =>
      line("step-was", [points[0] as Point, points[points.length - 1] as Point]),
    ),
    ...laid.bulges.filter((_, i) => isMoved(held, i)).map(({ points }) => line("step-was", points)),
    ...laid.hollows
      .filter((_, i) => bulgeIn(held, i) !== null)
      .map(({ points }) => shape("half-joined", points)),
    shape("figure-line", round),
    ...(chosen === undefined
      ? []
      : [shape("half-joined", chosen.points), ...radiusFigures(laid, chosen)]),
  ];
}

/** The figure at a state, with the half circles an option counts and its sum under them. */
export function arcsFigures(laid: LaidArcs, held: RoundsHeld): Drawn[] {
  const figures = laid.arcs.sheet === null ? triangleFigures(laid) : sheetFigures(laid, held);
  const { supposed } = held;
  if (supposed === null || !("counted" in supposed)) return figures;
  const { bulges, hollows } = supposed.counted;
  return [
    ...figures,
    ...bulges.map((n) => shape("half-joined", (laid.bulges[n - 1] as LaidHalf).points)),
    ...hollows.map((n) => shape("area-less", (laid.hollows[n - 1] as LaidHalf).points)),
    ...(laid.sum === null
      ? []
      : [sumWords("sum-supposed", laid.sum, countedText(laid.arcs, supposed.counted))]),
  ];
}

/** A bulge the tutor moves: from its side or the hollow it lies in, to a hollow or back. */
interface Moved {
  readonly bulge: number;
  readonly from: number | null;
  readonly to: number | null;
}

/**
 * The bulges a goal of hollows filled still moves from a state: the next alone, or each to where it
 * ends.
 */
function stillMoved(laid: LaidArcs, held: RoundsHeld, goal: RoundsGoal, next: boolean): Moved[] {
  const start = held.turned.fitted;
  const lies = (bulge: number): number | null =>
    start.includes(bulge) ? start.indexOf(bulge) + 1 : null;
  let { turned } = held;
  for (;;) {
    const [move] = turnsOn(laid.arcs, turned, goal);
    if (move === undefined || !("fit" in move || "back" in move)) break;
    const back = "back" in move;
    const bulge = back ? move.back : move.fit.bulge;
    if (next) return [{ bulge, from: lies(bulge), to: back ? null : move.fit.hollow }];
    const [name, value] = back ? (["back", move.back] as const) : (["fit", move.fit] as const);
    const fitted = playFit(laid.arcs, turned.fitted, name, value) as typeof start;
    turned = { ...turned, fitted };
  }
  return turned.fitted.flatMap((bulge, i) =>
    bulge === null || bulge === start[i] ? [] : [{ bulge, from: lies(bulge), to: i + 1 }],
  );
}

/** The tutor's answer: the figure's own area with its product, or the bulges where they go. */
export function arcsShown(laid: LaidArcs, held: RoundsHeld, next: boolean): Drawn[] {
  const { goal } = laid;
  if (goal === null) return [];
  const sum = answerText(laid.arcs, goal);
  if (sum !== null) {
    return [
      shape("area-shown", laid.corners),
      ...(laid.sum === null ? [] : [sumWords("told", laid.sum, sum)]),
    ];
  }
  return stillMoved(laid, held, goal, next).flatMap(({ bulge, from, to }) => {
    const at = (hollow: number | null) =>
      (hollow === null ? laid.bulges[bulge - 1] : laid.hollows[hollow - 1]) as LaidHalf;
    return [shape("area-from", at(from).points), shape("area-shown", at(to).points)];
  });
}

/** What the tutor's answer says on the parts under it. */
export function arcsTold(
  laid: LaidArcs,
  held: RoundsHeld,
  next: boolean,
  answer: string,
  lang: Language,
): [string, string][] {
  const w = roundsSaid(lang);
  const { goal } = laid;
  if (goal === null) return [];
  const sum = answerText(laid.arcs, goal);
  if (sum !== null) return [[SHAPE_PART, `${answer}: ${sum}`]];
  return stillMoved(laid, held, goal, next).map(({ bulge, from, to }) =>
    to === null
      ? [hollowPart(from as number), `${answer}: ${w.empty}`]
      : [hollowPart(to), `${answer}: ${w.bulge} ${bulge}`],
  );
}

/**
 * Where a finger takes a half circle: a large one by its own ground, which leaves free the corner a
 * small one may stand in, and a small one by its whole box, but where that reaches over another.
 */
function placeOf(
  { bulges, hollows }: LaidArcs,
  half: LaidHalf,
): Pick<Target, "id" | "box" | "shape"> {
  const { id, target: box, points, radius } = half;
  const over = [...bulges, ...hollows].some(
    (one) => one !== half && one.points.some((p) => inBox(p, box)),
  );
  return radius < EASE && !over ? { id, box } : { id, box, shape: points };
}

/**
 * The half circles a finger taps: one is chosen, or let go; one of the other sort then moves the
 * bulge; and a bulge moved goes back.
 */
export function arcsTargets(laid: LaidArcs, held: RoundsHeld): Target[] {
  if (!laid.taps.has("fit")) return [];
  const { chosen, turned } = held;
  const at = (halves: readonly LaidHalf[]) => halves.findIndex(({ id }) => id === chosen);
  const [bulge, hollow] = [at(laid.bulges), at(laid.hollows)];
  const fitted = (a: number, b: number): Pick<Target, "move" | "refused"> => {
    const move = { bulge: a + 1, hollow: b + 1 };
    const played = playFit(laid.arcs, turned.fitted, "fit", move);
    if (played === "filled") return { refused: "filled-already" };
    if (typeof played !== "string") return { move: { fit: move } };
    const radius = (halves: readonly LaidHalf[], i: number) =>
      (halves[i] as LaidHalf).one.radius.num;
    return { refused: misfitCode(radius(laid.bulges, a), radius(laid.hollows, b)) };
  };
  return [
    ...laid.bulges.map((half, i): Target => {
      const on = placeOf(laid, half);
      if (isMoved(held, i)) return { ...on, move: { back: i + 1 } };
      return { ...on, ...(hollow === -1 ? { lift: half.id } : fitted(i, hollow)) };
    }),
    ...laid.hollows.map((half, i): Target => {
      const on = placeOf(laid, half);
      if (bulge !== -1) return { ...on, ...fitted(bulge, i) };
      const filled = bulgeIn(held, i);
      return filled === null ? { ...on, lift: half.id } : { ...on, move: { back: filled } };
    }),
  ];
}

const halved = (points: readonly Point[]): Point[] => points.filter((_, i) => i % 2 === 0);

/** The parts of the figure at a state: a bulge moved is where its hollow is. */
export function arcsParts(laid: LaidArcs, held: RoundsHeld, lang: Language): StagePart[] {
  const w = roundsSaid(lang);
  const counted =
    held.supposed !== null && "counted" in held.supposed ? held.supposed.counted : null;
  const part = (
    half: LaidHalf,
    place: LaidHalf,
    label: string,
    does: string,
    isCounted: boolean | undefined,
  ): StagePart => ({
    id: half.id,
    label,
    look: [
      `${w.radius} ${fractionText(half.one.radius)}`,
      ...(does === "" ? [] : [does]),
      ...(held.chosen === half.id ? [w.chosen] : []),
      ...(isCounted === true ? [w.counted] : []),
    ].join("; "),
    box: boxAround(place.points, 0) as Box,
    outline: [halved(place.points)],
  });
  const sheet = laid.arcs.sheet;
  return [
    {
      id: SHAPE_PART,
      label: sheet === null ? w.triangle : w.sheet,
      look: (sheet ?? laid.lengths.map(({ words: said }) => said)).join(" × "),
      box: boxAround(laid.corners, 0),
      outline: [laid.corners],
    },
    ...laid.bulges.map((half, i) => {
      const hollow = held.turned.fitted.indexOf(i + 1);
      const place = laid.hollows[hollow] ?? half;
      const does = hollow === -1 ? "" : `${w.movedTo} ${hollow + 1}`;
      return part(half, place, `${w.bulge} ${i + 1}`, does, counted?.bulges.includes(i + 1));
    }),
    ...laid.hollows.map((half, i) => {
      const bulge = bulgeIn(held, i);
      const does = !laid.taps.has("fit") ? "" : bulge === null ? w.empty : `${w.filledBy} ${bulge}`;
      return part(half, half, `${w.hollow} ${i + 1}`, does, counted?.hollows.includes(i + 1));
    }),
  ];
}
