// Where the panel of dots lays a picture of areas, in CSS pixels, from the scene and the width alone:
// the points and the lines between them as large as the room holds; the marks of a line's equal
// parts; the places a triangle's tip slides to, with the two lines it lies between; the heights; and the
// words, each where it is clear of the lines and of the words before it — a point's name, an area
// within its figure, a length beside its side —, with room for the widest a state or the tutor may
// write there, so that no state moves a word. Nothing here names the DOM: what a state shows of it is
// regionsShown.ts's.
import type { Scene } from "../../kinds/dots/kind.js";
import { inside } from "../../kinds/dots/pieces.js";
import {
  areaOfFigure,
  areaPart,
  isDrawn,
  isPlain,
  type Regions,
  sidePartOf,
} from "../../kinds/dots/regions.js";
import { figuresOf } from "../../kinds/dots/regionsParts.js";
import { drawnWith, linesFor, openPairs, type RegionsGoal } from "../../kinds/dots/regionsPlay.js";
import type { Height, Slide, Slider } from "../../kinds/dots/slide.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, boxRound, type Point } from "../frame.js";
import { wordsWidth } from "../line/words.js";
import { ALONG, between, long, off, towards, wayTo } from "./anglesForm.js";
import { lengthSaid } from "./anglesWords.js";
import { boxAt, Clear, TIGHT } from "./clear.js";
import { fitted, moved } from "./fit.js";
import { band, innerSquare } from "./geometry.js";
import {
  cornersLaid,
  type LaidArea,
  type LaidHeight,
  type LaidRegions,
  type LaidTip,
  type LaidWords,
} from "./regionsForm.js";
import { laySum, sumRoom } from "./under.js";

/** The sizes of the picture by the device, and its height over a row of options. */
const SIZE = {
  phone: { room: { width: 288, height: 206 }, over: 176, type: 14 },
  ipad: { room: { width: 480, height: 340 }, over: 282, type: 18 },
} as const;

/** The least and the most side of what a finger taps. */
const LEAST = 24;
const MOST = 44;
/** How far round a point or a place its part goes, a hair past the least a finger needs. */
const REACH = LEAST / 2 + 0.01;
/** The band along a side that a mark is read against, and the room of a tick. */
const BAND = 12;
const TICK = 7;
/** The side of the small square where a height meets its side. */
const SQUARE = 8;
/** The air between the picture and the lines of words under it. */
const UNDER = 4;

const near = (a: Point, b: Point): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const high = (type: number): number => type * 0.86;

/** An area with the scene's unit where it has one: "25 cm²". */
export const areaSaid = (area: number, unit: string | null): string =>
  lengthSaid(area, unit === null ? null : `${unit}²`);

type Pictured = Omit<LaidRegions, "goal" | "plays" | "under" | "sum" | "taps" | "bottom"> & {
  readonly box: Box;
};

/**
 * The places a finger taps apart from one another: the one a goal asks, without which no tap would meet
 * it, the first tip, the two ends, and then the others.
 */
function tappedOf(places: readonly Point[], first: readonly number[]): number[] {
  const taken: number[] = [];
  const last = places.length - 1;
  for (const at of [...first, 0, last, ...places.keys()]) {
    if (taken.every((one) => near(places[one] as Point, places[at] as Point) >= LEAST)) {
      taken.push(at);
    }
  }
  return taken;
}

/** The triangle whose tip slides, its places and the lines it lies between. */
function layTip(
  slider: Slider,
  base: readonly [Point, Point],
  at: (left: number, top: number) => Point,
  { plays, goal }: { readonly plays: Scene["plays"]; readonly goal: RegionsGoal | null },
  type: number,
): LaidTip {
  const places = slider.places.map(({ left, top }) => at(left, top));
  const [first, last] = [places[0], places.at(-1)] as [Point, Point];
  const asked = goal !== null && "tip" in goal ? [goal.tip] : [];
  const tapped = plays.has("slide") ? tappedOf(places, [...asked, slider.tips[0] as number]) : [];
  const gaps = tapped.flatMap((a, i) =>
    tapped.slice(i + 1).map((b) => near(places[a] as Point, places[b] as Point)),
  );
  const half = Math.min(MOST, ...gaps) / 2;
  const [a, b] = base;
  const across = a.y === b.y;
  const way = wayTo(a, b) + 90;
  const sign = Math.sign((first.x - a.x) * towards(way).x + (first.y - a.y) * towards(way).y);
  const edge = towards(way + (sign < 0 ? 180 : 0));
  const [left, right] = [first, last, a, b].reduce(
    ([low, most], { x }) => [Math.min(low, x), Math.max(most, x)],
    [first.x, first.x],
  );
  const line = (y: number): [Point, Point] => [
    { x: left, y },
    { x: right, y },
  ];
  return {
    base,
    places: places.map((place, i) => ({
      at: place,
      box: boxAround([place], REACH),
      target: tapped.includes(i) && half * 2 >= LEAST ? boxAround([place], half) : null,
    })),
    tips: slider.tips,
    name: slider.name,
    out: { across: edge.x * type * 0.95, down: edge.y * type * 0.95 },
    rails: across ? [line(first.y), line(a.y)] : plays.has("slide") ? [[first, last]] : [],
  };
}

/** The line of a height with the square at its foot, and the side's line led on to it. */
function heightAt(
  { from, foot, to }: Height,
  regions: Regions,
  at: (l: number, t: number) => Point,
) {
  const [top, low] = [at(...from), at(...foot)];
  const [a, b] = [...to].map((name) => {
    const { left, top: y } = regions.points.find((one) => one.name === name) as {
      left: number;
      top: number;
    };
    return at(left, y);
  }) as [Point, Point];
  const nearer = long(a, low) < long(b, low) ? a : b;
  const beside = long(a, low) + long(b, low) <= long(a, b) + 0.5;
  const along = wayTo(low, nearer === a ? b : a);
  const up = wayTo(low, top);
  const [p, q] = [off(low, up, SQUARE), off(low, along, SQUARE)];
  const corner = [p, { x: p.x + q.x - low.x, y: p.y + q.y - low.y }, q];
  return { from: top, foot: low, corner, beyond: beside ? null : ([nearer, low] as const) };
}

function pictured(scene: Scene, regions: Regions, type: number, scale: number): Pictured {
  const { plays } = scene;
  const goal = goalOf(scene);
  const at = (left: number, top: number): Point => ({ x: left * scale, y: top * scale });
  const places = regions.points.map(({ name, left, top }) => ({ name, at: at(left, top) }));
  const named = (name: string): Point =>
    (places.find((one) => one.name === name) as (typeof places)[number]).at;
  const ends = (side: string) => [...side].map(named) as [Point, Point];
  const clear = new Clear();

  const slider = regions.slide?.triangle ?? null;
  const tip = slider === null ? null : layTip(slider, ends(slider.base), at, { plays, goal }, type);
  const edges = (tip === null ? [] : tip.tips).flatMap((one): [Point, Point][] => {
    const { places: tops, base } = tip as LaidTip;
    const top = (tops[one] as LaidTip["places"][number]).at;
    const [a, b] = base;
    return [
      [a, top],
      [top, b],
      [a, b],
    ];
  });
  const drawn = regions.stretches.map(ends);
  const asked = goal === null ? [] : linesFor(regions, goal);
  for (const line of [...drawn, ...edges, ...(tip?.rails ?? []), ...asked.map(ends)])
    clear.line(line);
  const heights = (regions.slide?.heights ?? []).map((one) => heightAt(one, regions, at));
  for (const { from, foot, corner, beyond } of heights) {
    clear.line([from, foot]);
    clear.box(boxAround([...corner, foot], 0));
    if (beyond !== null) clear.line(beyond);
  }
  for (const place of tip?.places ?? []) {
    if (place.target !== null) clear.box(boxAround([place.at], 4));
  }

  // The marks of a line's equal parts, of as many strokes as the line's place among those divided.
  const shown = regions.divided.filter(({ ends: two }) => isDrawn(regions, regions.stretches, two));
  const ticks = shown.flatMap(({ ends: two, units }, line) => {
    const [a, b] = ends(two);
    return Array.from({ length: units }, (_, i) => ({
      at: between(a, b, (i + 0.5) / units),
      way: wayTo(a, b),
      count: line + 1,
    }));
  });
  for (const tick of ticks) clear.box(boxAround([tick.at], TICK));
  const dots = shown.flatMap(({ ends: two, units }) => {
    const [a, b] = ends(two);
    return Array.from({ length: units - 1 }, (_, i) => between(a, b, (i + 1) / units));
  });

  // A point's name goes where the lines that meet there leave the most room.
  const points = places.map(({ name, at: vertex }) => {
    const rays = [...drawn, ...edges, ...asked.map(ends)].flatMap(([a, b]) =>
      long(a, vertex) < 1 ? [wayTo(a, b)] : long(b, vertex) < 1 ? [wayTo(b, a)] : [],
    );
    const free = (way: number) =>
      Math.min(180, ...rays.map((ray) => Math.abs(((((way - ray) % 360) + 540) % 360) - 180)));
    const ways = Array.from({ length: 24 }, (_, i) => i * 15).sort((a, b) => free(b) - free(a));
    const size = { width: wordsWidth(name, type), height: high(type) };
    const tried = [0.8, 0.95, 1.15].flatMap((by) =>
      ways.slice(0, 14).map((way) => off(vertex, way, type * by)),
    );
    const label = clear.take(tried, size) as Point;
    const round = boxAround([vertex], plays.has("link") ? REACH : 4);
    const box = boxRound(round, boxAt(label, size));
    return { name, at: vertex, label, box, target: boxAround([vertex], LEAST / 2) };
  });

  // A length stands on the far side of its side from the picture's middle, where that is clear.
  const all = [
    ...places.map((one) => one.at),
    ...(tip?.places ?? [])
      .filter((_, i) => plays.has("slide") || tip?.rails.length || tip?.tips.includes(i))
      .map((one) => one.at),
    ...heights.flatMap(({ from, foot }) => [from, foot]),
  ];
  const round = boxAround(all, 0);
  const middle = { x: round.x + round.width / 2, y: round.y + round.height / 2 };
  const beside = ([a, b]: readonly [Point, Point], text: string): LaidWords => {
    const size = { width: wordsWidth(text, type), height: high(type) };
    const way = wayTo(a, b);
    const far = (by: number) => long(off(between(a, b, 0.5), by, 1), middle);
    const ways = [way - 90, way + 90].sort((one, other) => far(other) - far(one));
    const tried = [5, 8, 11, 16, 22].flatMap((gap) =>
      ways.flatMap((out) => {
        const to = towards(out);
        const half = (Math.abs(to.x) * size.width + Math.abs(to.y) * size.height) / 2;
        return ALONG.map((t) => ({
          at: off(between(a, b, t), out, gap + half),
          foot: off(between(a, b, t), out, 1),
        }));
      }),
    );
    // Past another line the length would read as that line's.
    const own = tried.filter(({ at: to, foot }) => !clear.cut(foot, to));
    const among = (own.length === 0 ? tried : own).map((one) => one.at);
    return { at: clear.take(among, size) as Point, size, words: text };
  };
  const lengths = regions.lengths.map(({ side, length }) =>
    beside(ends(side), lengthSaid(length, regions.unit)),
  );
  const tall = heights.map((one, i): LaidHeight => {
    const { length } = (regions.slide as Slide).heights[i] as Height;
    return { ...one, ...beside([one.from, one.foot], lengthSaid(length, regions.unit)) };
  });

  // An area's number goes without its unit in every figure where one of them has no room for it.
  const squared = regions.unit === null ? null : `${regions.unit}²`;
  const figures = (unit: string | null) =>
    layAreas(scene, regions, goal, { points }, { type, unit }, clear.copy());
  const first = figures(regions.unit);
  const roomy = squared === null || first.every(({ over }) => !over);
  const unit = roomy ? regions.unit : null;
  const areas = (roomy ? first : figures(null)).map((one) => one.area);

  const tipNames = (tip?.places ?? [])
    .filter((_, i) => tip?.name && (plays.has("slide") || tip.tips.includes(i)))
    .map((place) =>
      boxAt(
        { x: place.at.x + (tip as LaidTip).out.across, y: place.at.y + (tip as LaidTip).out.down },
        { width: wordsWidth(tip?.name ?? "", type), height: high(type) },
      ),
    );
  const box = [
    ...points.map((one) => one.box),
    ...[...lengths, ...tall].map((one) => boxAt(one.at, one.size)),
    ...(tip?.places ?? []).flatMap(({ target }) => (target === null ? [] : [target])),
    ...tipNames,
  ].reduce(boxRound, boxAround(all, 2));
  return {
    regions,
    type,
    name: type,
    points,
    lines: [...regions.stretches, ...regions.sides].map((side, i) => {
      const [from, to] = ends(side);
      const stretch = i < regions.stretches.length;
      return { side, id: sidePartOf(side), from, to, stretch, outline: band(from, to, BAND) };
    }),
    ticks,
    dots: dots.filter((dot) => places.every((one) => long(one.at, dot) > 1)),
    lengths,
    heights: tall,
    areas,
    unit,
    tip,
    box,
  };
}

const goalOf = ({ goal }: Scene): RegionsGoal | null =>
  goal !== null && "regions" in goal ? goal.regions : null;

/** The figures the picture speaks of, each with the place of its number where no line cuts it. */
function layAreas(
  scene: Scene,
  regions: Regions,
  goal: RegionsGoal | null,
  laid: Pick<LaidRegions, "points">,
  { type, unit }: { readonly type: number; readonly unit: string | null },
  clear: Clear,
): { readonly area: LaidArea; readonly over: boolean }[] {
  const figures = figuresOf(regions, goal);
  const values = figures.map((figure) => {
    const { num, den } = areaOfFigure(regions, figure);
    return den === 1 ? num : null;
  });
  // Areas alike wear one look, whichever is known first, so a look tells no number before its time.
  const sorted = [...new Set(values)].sort((a, b) => (a ?? 0) - (b ?? 0));
  const asks = goal !== null && "area" in goal ? (goal.area ?? []) : [];
  const painted = regions.slide?.triangle?.tips.length ?? 0;
  const order = figures
    .map((figure, i) => ({ figure, i, square: innerSquare(cornersLaid(laid, figure)) }))
    .sort((a, b) => a.square.width - b.square.width);
  const placed = new Map<number, { readonly area: LaidArea; readonly over: boolean }>();
  // The smallest first, whose number has the fewest places.
  for (const { figure, i, square } of order) {
    const corners = cornersLaid(laid, figure);
    const value = values[i] as number | null;
    const told = regions.told.some((one) => one.figure === figure);
    const asked = asks.length === 1 && asks.includes(figure);
    const speaks = told || asks.includes(figure) || scene.plays.has("pass");
    const number = value === null ? "?" : areaSaid(value, unit);
    const size = {
      width: Math.max(wordsWidth(number, type), wordsWidth("?", type)),
      height: high(type),
    };
    const middle = { x: square.x + square.width / 2, y: square.y + square.height / 2 };
    const has = speaks && isPlain(regions, regions.stretches, figure);
    const at = has ? placeIn(corners, middle, size, clear) : null;
    const area = {
      figure,
      id: areaPart(figure),
      corners,
      value,
      told,
      label: at === null ? null : { at: at.at, size, words: told ? number : asked ? "?" : "" },
      look: painted + sorted.indexOf(value),
      target: square,
    };
    placed.set(i, { area, over: at?.over === true });
  }
  return figures.map(
    (_, i) => placed.get(i) as { readonly area: LaidArea; readonly over: boolean },
  );
}

/** The place of a number within a figure, the nearest to its middle that is clear of every line, or whether none is. */
function placeIn(
  corners: readonly Point[],
  middle: Point,
  size: Pick<Box, "width" | "height">,
  clear: Clear,
): { readonly at: Point; readonly over: boolean } {
  const round = boxAround(corners, 0);
  const places: Point[] = [];
  for (let y = round.y; y <= round.y + round.height; y += 3) {
    for (let x = round.x; x <= round.x + round.width; x += 3) {
      const { width, height } = size;
      const box = boxAt({ x, y }, size);
      const four = [
        { x: box.x, y: box.y },
        { x: box.x + width, y: box.y },
        { x: box.x, y: box.y + height },
        { x: box.x + width, y: box.y + height },
      ];
      if (four.every((one) => inside(one, corners))) places.push({ x, y });
    }
  }
  places.sort((a, b) => long(a, middle) - long(b, middle));
  const at = clear.find(places, size) ?? clear.find(places, size, TIGHT);
  if (at !== undefined) return { at, over: false };
  return { at: clear.take(places.length === 0 ? [middle] : places, size) as Point, over: true };
}

/** The picture of a scene of areas from a height down; null on any other scene. */
export function layRegions(
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
): LaidRegions | null {
  const { regions, plays } = scene;
  if (regions === null) return null;
  const { room: most, over, type } = SIZE[on];
  const room = {
    width: Math.min(most.width, width - 2 * edge),
    height: scene.box.length > 0 ? over : most.height,
  };
  const slides = regions.slide?.triangle?.places ?? [];
  const { box, ...picture } = fitted(
    boxAround(
      [...regions.points, ...slides].map((one) => ({ x: one.left, y: one.top })),
      0,
    ),
    room,
    (scale) => pictured(scene, regions, type, scale),
  );
  const set = moved(picture, { x: (width - box.width) / 2 - box.x, y: top - box.y });
  const points = set.points.map((one) => ({
    ...one,
    target: pointTarget(set.points, one.at, width),
  }));
  const goal = goalOf(scene);
  // The lines a learner may draw: one that cuts a figure sends its number under the picture.
  const led = plays.has("link") ? openPairs(regions).map((side) => drawnWith(regions, [side])) : [];
  const split = regions.told.some(({ figure }) =>
    [regions.stretches, ...led].some((stretches) => !isPlain(regions, stretches, figure)),
  );
  const foot = top + box.height + UNDER;
  const told = split ? laySum(type, edge, width, foot) : null;
  const next = foot + (told === null ? 0 : sumRoom(type));
  const answers = goal !== null && ("area" in goal || "difference" in goal || "times" in goal);
  const sum = answers || plays.has("suppose") ? laySum(type, edge, width, next) : null;
  return {
    ...set,
    regions,
    points,
    goal,
    plays,
    under: told,
    sum,
    taps: tapsOf(scene, { ...set, regions, points }),
    bottom: next + (sum === null ? 0 : sumRoom(type)),
  };
}

/**
 * What a finger taps of a point: a box about it that goes half the way to each other point, by the
 * longer of the two ways across and down, so that no two meet, and stays on the panel.
 */
function pointTarget(points: LaidRegions["points"], at: Point, width: number): Box {
  const out = { left: MOST / 2, right: MOST / 2, up: MOST / 2, down: MOST / 2 };
  for (const { at: other } of points) {
    const [x, y] = [other.x - at.x, other.y - at.y];
    if (x === 0 && y === 0) continue;
    const way =
      Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : y < 0 ? "up" : ("down" as const);
    out[way] = Math.min(out[way], near(at, other) / 2);
  }
  const [x, y] = [Math.max(0, at.x - out.left), Math.max(0, at.y - out.up)];
  return {
    x,
    y,
    width: Math.min(width, at.x + out.right) - x,
    height: at.y + out.down - y,
  };
}

/** Which operations a finger plays: a picture too small for its targets is solved with the pen. */
function tapsOf({ plays }: Scene, laid: Pick<LaidRegions, "points" | "areas" | "tip" | "regions">) {
  const wide = (boxes: readonly Box[]) =>
    boxes.length > 1 && boxes.every((box) => Math.min(box.width, box.height) >= LEAST - 0.01);
  const pieces = laid.areas.filter((one) => laid.regions.shares?.pieces.includes(one.figure));
  const fingers = {
    slide: wide(
      (laid.tip?.places ?? []).flatMap(({ target }) => (target === null ? [] : [target])),
    ),
    link: wide(laid.points.map((one) => one.target)),
    pass: wide(pieces.map((one) => one.target)),
  };
  return new Set(
    (["slide", "link", "pass"] as const).filter((name) => plays.has(name) && fingers[name]),
  );
}
