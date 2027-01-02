// What a state shows of points and lines with angles marked on the panel of dots, over the places
// angles.ts gives: the lines drawn so far, those a learner led on in violet, as all she writes is;
// the arcs, the ticks and the arrowheads; the words, each number a learner wrote in the place of the
// question; an option's angles laid in a fan into one of the picture, with their sum, or its two
// sides ticked with the angles across from them; the answer the tutor shows, in green; and each part
// as it is said, and what a tap on it plays. Nothing here names the DOM.

import { anglePart, cornerAt, sidesOf, stretchesBy } from "../../kinds/dots/angles.js";
import {
  type AnglesSupposed,
  acrossFrom,
  carriedTo,
  equalSidesOf,
  isUnled,
  type Marks,
  neededFor,
  sourceOf,
  unled,
  unledPoints,
} from "../../kinds/dots/anglesPlay.js";
import { pointPart, stretchPart, inside as within } from "../../kinds/dots/pieces.js";
import { boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { cornerLaid, FAN_STEP, fanned } from "./angles.js";
import { arcPoints, type LaidAngles, type LaidCorner, off, towards, wayTo } from "./anglesForm.js";
import { angleLabel, anglesSaid } from "./anglesText.js";
import { DEGREE, toldWords } from "./anglesWords.js";
import { boxAt, Clear } from "./clear.js";
import { pathOf } from "./geometry.js";
import type { Target } from "./gesture.js";
import { type Language, pointLabel, said, stretchLabel } from "./text.js";
import { sumWords } from "./under.js";

/** What a state holds of the picture, with an option's reading and the angle chosen for a tap. */
export interface AnglesHeld {
  readonly marks: Marks;
  readonly supposed: AnglesSupposed | null;
  readonly chosen: string | undefined;
}

/** How far apart the arcs of one angle lie, and the ticks of one side; and half a tick. */
const ARCS = 4;
const TICKS = 4;
const TICK = 6;

/** The arcs of an angle, or the small square of a right one. */
function arcFigures(one: LaidCorner, look: string): Drawn[] {
  const { vertex, from, turn, radius, arcs } = one;
  if (arcs === 0) {
    const by = radius * 0.62;
    const [a, b] = [off(vertex, from, by), off(vertex, from + turn, by)];
    const far = { x: a.x + b.x - vertex.x, y: a.y + b.y - vertex.y };
    return [path(look, pathOf([a, far, b], false))];
  }
  return Array.from({ length: arcs }, (_, i) =>
    path(look, pathOf(arcPoints(vertex, from, turn, radius + i * ARCS), false)),
  );
}

/** Ticks across a side at a place on it. */
function tickFigures(from: Point, to: Point, at: Point, count: number, look: string): Drawn[] {
  const way = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return Array.from({ length: count }, (_, i) => {
    const middle = off(at, way, (i - (count - 1) / 2) * TICKS);
    return path(look, pathOf([off(middle, way - 90, TICK), off(middle, way + 90, TICK)], false));
  });
}

/** What an angle reads at a state: what the learner wrote or carried there, or the scene's words. */
function readsAt(laid: LaidAngles, { marks }: AnglesHeld, one: LaidCorner) {
  const i = laid.angles.corners.findIndex(({ at }) => at === one.at);
  const filled = marks.filled[i] ?? null;
  if (filled !== null) return { text: `${filled}${DEGREE}`, own: true };
  const from = carriedTo(marks, one.at);
  if (from !== undefined) {
    return { text: toldWords(laid.angles, cornerAt(laid.angles, from)), own: true };
  }
  return { text: one.words, own: false };
}

/** The angle an option lays others into, and those others; null where it lays none. */
const fanOf = ({ supposed }: AnglesHeld) =>
  supposed !== null && "laid" in supposed ? supposed.laid : null;

/** The two sides an option takes for equal, and the angles across from them; null where none. */
function pairOf(laid: LaidAngles, { supposed }: AnglesHeld) {
  if (supposed === null || !("equal" in supposed)) return null;
  const across = acrossFrom(laid.angles, supposed.equal);
  return across === undefined ? null : { sides: supposed.equal, ...across };
}

/** The sum an option's angles make beside the angle they are laid in, or its two angles compared. */
export function supposedSum(laid: LaidAngles, held: AnglesHeld): string | null {
  const fan = fanOf(held);
  if (fan !== null) {
    const all = fan.degrees.reduce((a, b) => a + b, 0);
    const sum = fan.degrees.map((one) => `${one}${DEGREE}`).join(" + ");
    const value = cornerLaid(laid, fan.in)?.value ?? null;
    const made = fan.degrees.length > 1 ? `${sum} = ${all}${DEGREE}` : sum;
    if (value === null) return made;
    return all === value ? made : `${made} ${all < value ? "<" : ">"} ${value}${DEGREE}`;
  }
  const pair = pairOf(laid, held);
  if (pair === null) return null;
  const [a, b] = pair.degrees;
  return `${a}${DEGREE} ${a === b ? "=" : "≠"} ${b}${DEGREE}`;
}

/** An option's angles laid, with the places of the points' names that stepped aside from them. */
interface Fan {
  readonly sectors: readonly Drawn[];
  readonly numbers: readonly Drawn[];
  readonly names: ReadonlyMap<string, Point>;
}

/**
 * An option's angles one after another from the first side of the angle they are laid in, each a
 * tinted sector, every other one a little wider, with its number where it is clear of the lines. The
 * name of a point that a sector covers steps aside, by the least turn round its point.
 */
function layFan(laid: LaidAngles, one: LaidCorner, degrees: readonly number[]): Fan {
  const { vertex, from, turn } = one;
  const { panel, name: size, type } = laid;
  const inside = ({ x, y }: Point) =>
    x >= panel.x && y >= panel.y && x <= panel.x + panel.width && y <= panel.y + panel.height;
  let start = from;
  const sectors = degrees.map((each, i) => {
    const swept = Math.sign(turn) * each;
    const begun = start;
    start += swept;
    const edge = (by: number) => arcPoints(vertex, begun, swept, by);
    let out = fanned(one) - (i % 2 === 0 ? FAN_STEP : 0);
    while (out > one.radius && !edge(out).every(inside)) out -= 2;
    return { each, begun, swept, out, arc: edge(out) };
  });
  const clear = new Clear();
  for (const { from: a, to: b, stretch } of laid.sides) if (stretch) clear.line([a, b]);
  for (const { arc } of sectors) clear.line([vertex, ...arc, vertex]);
  const roomOf = (name: string) => ({ width: wordsWidth(name, size), height: size * 0.86 });
  const covers = (at: Point) => sectors.some(({ arc }) => within(at, [vertex, ...arc]));
  const fan = new Clear();
  for (const { arc } of sectors) fan.line([vertex, ...arc, vertex]);
  const isCovered = ({ label, name }: LaidAngles["points"][number]) =>
    covers(label) || fan.over(boxAt(label, roomOf(name))) > 0;
  for (const point of laid.points) {
    if (!isCovered(point)) clear.box(boxAt(point.label, roomOf(point.name)));
  }
  const farthest = Math.max(...sectors.map(({ out }) => out));
  const names = new Map(
    laid.points.filter(isCovered).map(({ name, at, label }) => {
      const way = wayTo(at, label);
      const turns = Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? i : -i - 1) * 7.5);
      const places = [0.8, 0.95, 1.15, 1.4, farthest / size + 0.7, farthest / size + 1].flatMap(
        (by) => turns.map((turned) => off(at, way + turned, size * by)),
      );
      const held = places.filter((place) => !covers(place) && inside(place));
      return [name, clear.take(held, roomOf(name)) ?? label] as const;
    }),
  );
  const numbers = sectors.map(({ each, begun, swept, out }) => {
    const text = `${each}${DEGREE}`;
    const room = { width: wordsWidth(text, type), height: type * 0.86 };
    const places = [0.66, 0.6, 1, 1.12, 1.25, 1.4, 1.6].flatMap((by) =>
      [0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75].map((part) => {
        const at = begun + swept * part;
        const way = towards(at);
        const half = (Math.abs(way.x) * room.width + Math.abs(way.y) * room.height) / 2;
        return off(vertex, at, by < 1 ? out * by : out * by + 3 + half);
      }),
    );
    const held = places.filter((at) => {
      const box = boxAt(at, room);
      return inside(box) && inside({ x: box.x + box.width, y: box.y + box.height });
    });
    const at = clear.take(held, room) ?? off(vertex, begun + swept / 2, out * 0.66);
    return words("sum-supposed", at.x, at.y, type, text);
  });
  return {
    sectors: sectors.map(({ arc }) =>
      path("angle-sector supposed", pathOf([vertex, ...arc], true)),
    ),
    numbers,
    names,
  };
}

/** The picture at a state: what is drawn of it, and its words. */
export function anglesFigures(laid: LaidAngles, held: AnglesHeld): Drawn[] {
  const { angles, type } = laid;
  const { marks, chosen } = held;
  const hidden = unled(angles, marks.led);
  const unseen = new Set(unledPoints(angles, marks.led));
  const fan = fanOf(held);
  const pair = pairOf(laid, held);
  const fanned = fan === null ? undefined : cornerLaid(laid, fan.in);
  const laidIn = fanned === undefined || fan === null ? null : layFan(laid, fanned, fan.degrees);
  const across = new Map(
    (pair?.at ?? []).map((at, i) => [cornerLaid(laid, at)?.at, pair?.degrees[i]] as const),
  );
  const seen = (one: LaidCorner) =>
    one !== fanned &&
    (one.marked
      ? !isUnled(
          angles,
          marks.led,
          angles.corners.findIndex(({ at }) => at === one.at),
        )
      : across.has(one.at));
  const sum = supposedSum(laid, held);
  /** Whether a side is drawn whole, without which nothing stands on it. */
  const whole = (side: string) => !stretchesBy(angles, side).some((one) => hidden.includes(one));
  const lengths = laid.lengths.filter(({ side }) => whole(side));
  return [
    ...laid.regular.map((figure) => path("figure-fill", pathOf(figure, true))),
    ...laid.corners
      .filter((one) => one.id === chosen)
      .map((one) => path("angle-sector chosen", pathOf(one.shape, true))),
    ...(laidIn === null ? [] : [...laidIn.sectors, ...laidIn.numbers]),
    ...laid.sides
      .filter(({ side, stretch }) => stretch && !hidden.includes(side))
      .map(({ side, from, to }) =>
        path(marks.led.includes(side) ? "line led" : "line", pathOf([from, to], false)),
      ),
    ...laid.corners
      .filter(seen)
      .flatMap((one) => arcFigures(one, across.has(one.at) ? "angle-arc supposed" : "angle-arc")),
    ...laid.sides
      .filter(({ side }) => whole(side))
      .flatMap(({ side, from, to, ticks, middle, own }) => [
        ...tickFigures(from, to, middle, ticks, "tick"),
        ...(marks.ticked.includes(side) ? tickFigures(from, to, own, 1, "tick own") : []),
        ...(pair?.sides.includes(side) ? tickFigures(from, to, own, 1, "tick own") : []),
      ]),
    ...lengths.flatMap(({ run }) => {
      if (run === null) return [];
      const [a, b] = run;
      const way = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const end = (at: Point) =>
        path("run", pathOf([off(at, way - 90, 4), off(at, way + 90, 4)], false));
      return [path("run", pathOf([a, b], false)), end(a), end(b)];
    }),
    ...laid.parallel.flatMap(({ at, way, count }) =>
      Array.from({ length: count }, (_, i) => {
        const tip = off(at, way, (i - (count - 1) / 2) * 5 + 3);
        return path("tick", pathOf([off(tip, way + 145, 8), tip, off(tip, way - 145, 8)], false));
      }),
    ),
    ...laid.points
      .filter(({ name }) => !unseen.has(name))
      .flatMap(({ name, at, label }) => {
        const { x, y } = laidIn?.names.get(name) ?? label;
        return [circle("side-dot", at.x, at.y, 2.5), words("point-name", x, y, laid.name, name)];
      }),
    ...laid.corners.filter(seen).flatMap((one) => {
      const supposed = across.get(one.at);
      const { text, own } = readsAt(laid, held, one);
      if (supposed !== undefined) {
        return [words("sum-supposed", one.label.x, one.label.y, type, `${supposed}${DEGREE}`)];
      }
      if (text === "") return [];
      return [words(own ? "written" : "length", one.label.x, one.label.y, type, text)];
    }),
    ...lengths.map(({ at, words: text }) => words("length", at.x, at.y, type, text)),
    ...(laid.sum === null || sum === null ? [] : [sumWords("sum-supposed", laid.sum, sum)]),
  ];
}

/** Words in the tutor's green on a pill of their own, over what stood there. */
function toldFigures(laid: LaidAngles, at: Point, text: string): Drawn[] {
  const width = wordsWidth(text, laid.type) + 6;
  const height = laid.type * 0.86 + 6;
  return [
    rect("told-room", at.x - width / 2, at.y - height / 2, width, height, 5),
    words("told", at.x, at.y, laid.type, text),
  ];
}

/**
 * The answer the tutor shows: the number of the angle or the side asked with the sum that gives it,
 * the two equal sides ticked, or the move a goal asks as it would lie — a side led on, an angle
 * carried —; and the stretches not led on yet, without which an angle asked would stand on nothing.
 */
export function anglesShown(laid: LaidAngles, led: readonly string[]): Drawn[] {
  const { angles, answer, goal, sum } = laid;
  if (goal === null) return [];
  const needed = neededFor(angles, led, goal);
  const unseen = unledPoints({ ...angles, ahead: needed }, led);
  const asked =
    "angle" in goal
      ? cornerLaid(laid, goal.angle)
      : "carry" in goal
        ? cornerLaid(laid, goal.carry)
        : undefined;
  const length = "side" in goal ? laid.lengths.find(({ side }) => side === goal.side) : undefined;
  const sides = "equalSides" in goal ? equalSidesOf(angles, goal.equalSides) : [];
  const at = asked?.label ?? length?.at;
  const from = "carry" in goal ? sourceOf(angles, led, cornerAt(angles, goal.carry)) : undefined;
  const text = from === undefined ? answer?.words : toldWords(angles, from.corner);
  return [
    ...laid.sides.flatMap(({ side, from, to, own, stretch }) => [
      ...(stretch && needed.includes(side) ? [path("line shown", pathOf([from, to], false))] : []),
      ...(sides.includes(side)
        ? [
            path("stroke-band shown", pathOf([from, to], false)),
            ...tickFigures(from, to, own, 1, "tick shown"),
          ]
        : []),
    ]),
    ...laid.points
      .filter(({ name }) => unseen.includes(name))
      .map(({ name, label }) => words("told", label.x, label.y, laid.name, name)),
    ...(asked === undefined ? [] : arcFigures(asked, "angle-arc shown")),
    ...(at === undefined || text === undefined ? [] : toldFigures(laid, at, text)),
    ...(sum === null || answer === null || answer.sum === null
      ? []
      : [sumWords("told", sum, answer.sum)]),
  ];
}

/** What the answer says on the parts it is of. */
export function anglesTold(laid: LaidAngles, lang: Language): [string, string][] {
  const w = said(lang);
  const { answer, angles, goal } = laid;
  if (goal === null) return [];
  if (answer !== null) return [[answer.part, `${w.answer}: ${answer.sum ?? answer.words}`]];
  if ("equalSides" in goal) {
    return equalSidesOf(angles, goal.equalSides).map((side) => [sideId(side), w.answer]);
  }
  if ("carry" in goal) return [[anglePart(goal.carry), w.answer]];
  return "prolong" in goal ? [[sideId(goal.prolong), w.answer]] : [];
}

const sideId = (side: string): string => stretchPart(side[0] as string, side[1] as string);

/** Each part of the picture at a state, in the kind's order, by what it shows. */
export function anglesParts(laid: LaidAngles, held: AnglesHeld, lang: Language): StagePart[] {
  const w = said(lang);
  const own = anglesSaid(lang);
  const { angles } = laid;
  const { marks } = held;
  const hidden = unled(angles, marks.led);
  const unseen = unledPoints(angles, marks.led);
  const fan = fanOf(held);
  const pair = pairOf(laid, held);
  const sum = supposedSum(laid, held);
  const look = (...all: readonly (string | false | null | undefined)[]) =>
    all.filter((one) => typeof one === "string" && one !== "").join("; ");
  return [
    ...laid.points.map(({ name, box }) => ({
      id: pointPart(name),
      label: pointLabel(name, lang),
      look: unseen.includes(name) ? own.notYet : "",
      box,
    })),
    ...sidesOf(angles).map((name) => {
      const one = laid.sides.find(({ side }) => side === name) as LaidAngles["sides"][number];
      const length = laid.lengths.find(({ side }) => side === name);
      const ticked = marks.ticked.includes(name) || pair?.sides.includes(name) === true;
      const [from, to] = [name[0] as string, name[1] as string];
      const led = angles.lines.some(
        (line) =>
          line.includes(from) && line.includes(to) && marks.led.some((each) => line.includes(each)),
      );
      return {
        id: one.id,
        label: stretchLabel(from, to, lang),
        look: stretchesBy(angles, name).some((one) => hidden.includes(one))
          ? own.notYet
          : look(
              length?.words === "?" ? own.asked : length?.words,
              one.ticks > 0 && `${w.ticks}: ${one.ticks}`,
              ticked && own.tickedEqual,
              led && own.ledOn,
            ),
        // Read off the outline where it stands, so that no corner is lost to the rounding.
        box: boxAround(one.outline, 0),
        outline: [one.outline],
      };
    }),
    ...laid.corners
      .filter(({ marked }) => marked)
      .map((one, i) => {
        const { text, own: wrote } = readsAt(laid, held, one);
        const at = pair?.at.findIndex((each) => cornerLaid(laid, each) === one) ?? -1;
        const label = boxAt(one.label, one.size);
        const { degrees } = angles.corners[i] as (typeof angles.corners)[number];
        const right = { x: label.x + label.width, y: label.y + label.height };
        const number = [
          { x: label.x, y: label.y },
          { x: right.x, y: label.y },
          right,
          { x: label.x, y: right.y },
        ];
        const outline = one.size.width === 0 ? [one.sector] : [one.sector, number];
        return {
          id: one.id,
          label: angleLabel(one.at, lang),
          look: isUnled(angles, marks.led, i)
            ? own.notYet
            : look(
                wrote
                  ? `${w.written} ${text}`
                  : text === "?"
                    ? own.asked
                    : degrees === null
                      ? text
                      : `${degrees}${DEGREE}`,
                angles.alike.some((group) => group.includes(i)) && `${own.arcs}: ${one.arcs}`,
                fan?.in === one.at && sum,
                at !== -1 && pair !== null && `${own.across}: ${pair.degrees[at]}${DEGREE}`,
                held.chosen === one.id && w.chosen,
              ),
          box: boxAround(outline.flat(), 0),
          outline,
        };
      }),
  ];
}

/**
 * What a tap on the picture plays: on an angle, it is chosen for the next tap, or let go, or, beside
 * one chosen, carried to it, or it to the other; on a stretch of a line, the line is led on or the
 * stretch ticked. What is not drawn yet takes no tap.
 */
export function anglesTargets(
  laid: LaidAngles,
  led: readonly string[],
  chosen: string | undefined,
): Target[] {
  const { angles, taps } = laid;
  const [carries, fills] = [taps.has("carry"), taps.has("fill")];
  const hidden = unled(angles, led);
  const at = chosen?.slice("angle:".length);
  // The narrower first, so that a tap on one within another is its own.
  const narrow = laid.corners
    .map((one, i) => ({ one, i }))
    .sort((a, b) => Math.abs(a.one.turn) - Math.abs(b.one.turn));
  const corners = narrow.flatMap(({ one, i }): Target[] => {
    if (!one.marked || isUnled(angles, led, i)) return [];
    const { at: to, id, target: box, shape } = one;
    const label = boxAt(one.label, one.size);
    const also = one.size.width === 0 ? {} : { also: label };
    const where = { id, box, shape, ...also };
    if (carries && at !== undefined && chosen !== id) {
      return [{ ...where, move: { carry: { from: at, to } } }];
    }
    const told = !carries && angles.corners[i]?.degrees !== null;
    return [told ? { ...where, refused: "known" } : { ...where, lift: id }];
  });
  const plays = taps.has("prolong") ? "prolong" : taps.has("tick") ? "tick" : undefined;
  return [
    ...(carries || fills ? corners : []),
    ...(plays === undefined
      ? []
      : laid.sides
          .filter(({ side, stretch }) => stretch && !hidden.includes(side))
          .map(({ side, id, target: box, shape }): Target => {
            const move = plays === "prolong" ? { prolong: side } : { tick: side };
            return { id, box, shape, move };
          })),
  ];
}
