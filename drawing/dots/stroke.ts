// Where the panel of dots lays a figure to draw in one stroke, in CSS pixels, over the drawing of
// its lines: each point a disc with its name inside, so that a place where two lines cross with no
// point is seen to be none, and round it the square a finger taps, as large as the points stand
// apart lets it be. A state lays the lines drawn thick and fills the disc the pencil stands at. An
// option's stroke, and the tutor's, is a band under its lines with each line's number in the order
// it is drawn, set as clear as can be of the points, the other lines and the numbers. Nothing here
// names the DOM.

import type { Scene } from "../../kinds/dots/kind.js";
import { stretchPart } from "../../kinds/dots/pieces.js";
import type { Drawn as Stroke } from "../../kinds/dots/stroke.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, words } from "../line/shapes.js";

/** The most a point's disc is from its middle, the size of its name, and a line's number. */
export const NODE: Readonly<
  Record<Device, { readonly radius: number; readonly type: number; readonly number: number }>
> = {
  phone: { radius: 11, type: 13, number: 8 },
  ipad: { radius: 15, type: 17, number: 10 },
};

/** The least and the most side of the square round a point that a finger taps. */
const LEAST = 24;
const MOST = 44;

/**
 * The least room between two discs, between a disc and a line that passes its point by, whose own
 * half of a line drawn is in it, and between a disc and the box its part reports.
 */
const APART = 4;
const PASSED = 5;
const ROUND = 1;

/** A point as it is laid: its disc, and the square a finger taps. */
export interface LaidNode {
  readonly name: string;
  readonly at: Point;
  readonly box: Box;
  readonly target: Box;
}

/** A line from point to point, by its part. */
export interface LaidLine {
  readonly id: string;
  readonly from: string;
  readonly to: string;
}

export interface LaidStroke {
  readonly radius: number;
  /** The size of a name of one letter, and of a line's number and its disc. */
  readonly type: number;
  readonly number: number;
  readonly nodes: readonly LaidNode[];
  readonly lines: readonly LaidLine[];
  /** Whether a tap draws: the scene plays draw, and the square of every point holds a finger. */
  readonly draws: boolean;
}

/** How far apart the nearest two points stand, across or down, whichever is more of the two. */
export function spacing(points: readonly { readonly at: Point }[]): number {
  let least = Number.POSITIVE_INFINITY;
  for (const [i, { at: a }] of points.entries()) {
    for (const { at: b } of points.slice(i + 1)) {
      least = Math.min(least, Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)));
    }
  }
  return least;
}

/** How far a point is from the stretch from a to b. */
function fromStretch(p: Point, a: Point, b: Point): number {
  const [x, y] = [b.x - a.x, b.y - a.y];
  const along = ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1);
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
}

/** How far the nearest point stands from a line that passes it by. */
const passedBy = (scene: Scene, points: readonly { name: string; at: Point }[]): number => {
  const place = (name: string) => points.find((one) => one.name === name)?.at as Point;
  return Math.min(
    ...scene.drawing.stretches.flatMap(({ from, to }) =>
      points
        .filter(({ name }) => name !== from && name !== to)
        .map(({ at }) => fromStretch(at, place(from), place(to))),
    ),
  );
};

/** The figure's points and lines over a drawing laid already; null on any other scene. */
export function layStroke(
  scene: Scene,
  on: Device,
  points: readonly { readonly name: string; readonly at: Point }[],
): LaidStroke | null {
  if (!scene.stroke) return null;
  const { radius: most, type, number } = NODE[on];
  const apart = spacing(points);
  const radius = Math.max(1, Math.min(most, (apart - APART) / 2, passedBy(scene, points) - PASSED));
  const side = Math.min(MOST, apart);
  return {
    radius,
    type: Math.round((type * radius) / most),
    number,
    nodes: points.map(({ name, at }) => ({
      name,
      at,
      box: boxAround([at], radius + ROUND),
      target: boxAround([at], side / 2),
    })),
    lines: scene.drawing.stretches.map(({ from, to }) => ({ id: stretchPart(from, to), from, to })),
    draws: scene.plays.has("draw") && side >= LEAST,
  };
}

const nodeOf = (laid: LaidStroke, name: string): LaidNode =>
  laid.nodes.find((node) => node.name === name) as LaidNode;

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);

const straight = (look: string, a: Point, b: Point): Drawn =>
  path(look, `M${r(a.x)} ${r(a.y)} L${r(b.x)} ${r(b.y)}`);

/** A point's disc and its name in it, a name of more letters smaller, so that the disc holds it. */
function nodeFigures(laid: LaidStroke, { name, at }: LaidNode, look: string): Drawn[] {
  const size = name.length === 1 ? laid.type : laid.type * (name.length === 2 ? 0.8 : 0.62);
  return [
    circle(`node${look}`, at.x, at.y, laid.radius),
    words(`node-name${look}`, at.x, at.y, Math.round(size), name),
  ];
}

/** The lines a state has drawn, and every point over them, the one the pencil stands at filled. */
export const drawnFigures = (laid: LaidStroke, drawn: Stroke): Drawn[] => [
  ...laid.lines
    .filter(({ id }) => drawn.lines.includes(id))
    .map(({ from, to }) => straight("drawn-line", nodeOf(laid, from).at, nodeOf(laid, to).at)),
  ...laid.nodes.flatMap((node) =>
    nodeFigures(laid, node, node.name === drawn.pencil ? " pencil" : ""),
  ),
];

/** Where along a line its number may stand, the first of those as clear as another. */
const ALONG = [0.5, 0.4, 0.6, 0.3, 0.7, 0.25, 0.75, 0.45, 0.55, 0.35, 0.65, 0.2, 0.8] as const;

/** The least a line's number is made where a larger one would lie on a point or another number. */
const SMALLEST = 6;

interface Numbers {
  readonly size: number;
  readonly at: readonly Point[];
}

/**
 * Each line's number on its line, as large as leaves every one clear of the rest and the points.
 */
function numbersOf(laid: LaidStroke, stroke: readonly LaidLine[]): Numbers {
  let numbers = numbersAt(laid, stroke, laid.number);
  for (let size = laid.number - 1; numbers.clear < 0 && size >= SMALLEST; size--) {
    const smaller = numbersAt(laid, stroke, size);
    if (smaller.clear > numbers.clear) numbers = smaller;
  }
  return numbers;
}

/**
 * The numbers at a size, each as clear as can be of the points, the numbers set and the other
 * lines, and how clear the worst of them is of the points and the numbers: a line under a number is
 * covered by its disc, where a name or a number would be lost.
 */
function numbersAt(
  laid: LaidStroke,
  stroke: readonly LaidLine[],
  size: number,
): Numbers & { readonly clear: number } {
  const set: Point[] = [];
  let worst = Number.POSITIVE_INFINITY;
  for (const line of stroke) {
    const [a, b] = [nodeOf(laid, line.from).at, nodeOf(laid, line.to).at];
    const ofThings = (p: Point): number =>
      Math.min(
        ...set.map((one) => Math.hypot(p.x - one.x, p.y - one.y) - 2 * size),
        ...laid.nodes.map(({ at }) => Math.hypot(p.x - at.x, p.y - at.y) - laid.radius - size),
      );
    const ofLines = (p: Point): number =>
      Math.min(
        ...laid.lines
          .filter(({ id }) => id !== line.id)
          .map(({ from, to }) => fromStretch(p, nodeOf(laid, from).at, nodeOf(laid, to).at) - size),
      );
    const places = ALONG.map((t) => {
      const at = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
      const things = ofThings(at);
      return { at, things, clear: things < 0 ? things - size : Math.min(things, ofLines(at)) };
    });
    // A pixel more is no better a place: the middle keeps the number while it is as clear.
    const best = places.reduce(
      (one, place) => (place.clear > one.clear + 1 ? place : one),
      places[0] as (typeof places)[number],
    );
    set.push(best.at);
    worst = Math.min(worst, best.things);
  }
  return { size, at: set, clear: worst };
}

/** The lines a stroke draws between the points it passes, in its order. */
export const linesOf = (
  lines: readonly LaidLine[],
  points: readonly string[],
): { readonly line: LaidLine; readonly order: number }[] =>
  points.slice(1).flatMap((to, i) => {
    const from = points[i];
    const line = lines.find(
      (one) => (one.from === from && one.to === to) || (one.from === to && one.to === from),
    );
    return line === undefined ? [] : [{ line, order: i }];
  });

/**
 * A stroke through the points named: a band under its lines, and over them each line's number, the
 * first as given, with the disc it ends at filled.
 */
export function strokeFigures(
  laid: LaidStroke,
  points: readonly string[],
  first: number,
  look: string,
): { readonly under: Drawn[]; readonly over: Drawn[] } {
  const passed = linesOf(laid.lines, points).map(({ line }) => line);
  const numbers = numbersOf(laid, passed);
  const last = laid.nodes.find((node) => node.name === points[points.length - 1]);
  return {
    under: passed.map(({ from, to }) =>
      straight(`stroke-band${look}`, nodeOf(laid, from).at, nodeOf(laid, to).at),
    ),
    over: [
      ...(last === undefined ? [] : nodeFigures(laid, last, look)),
      ...numbers.at.flatMap((at, i) => [
        circle(`order${look}`, at.x, at.y, numbers.size),
        words(`order-number${look}`, at.x, at.y, Math.round(numbers.size * 1.4), String(first + i)),
      ]),
    ],
  };
}

/** A ring round each point named, which the tutor shows. */
export const ringFigures = (laid: LaidStroke, points: readonly string[]): Drawn[] =>
  laid.nodes
    .filter((node) => points.includes(node.name))
    .map(({ at }) => circle("node-ring", at.x, at.y, laid.radius + 3));
