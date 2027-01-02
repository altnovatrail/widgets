// What a state shows of a picture of areas on the panel of dots, over the places regionsLay.ts gives:
// the areas known, those alike in one colour and one pattern, a number the learner passed on in
// violet, as all she writes is; the triangle whose tip slides; the lines, the learner's in violet; the
// marks of equal parts, the heights and the lengths; the areas an option adds and takes away, with
// their sum; the answer the tutor shows, in green; and each part as it is said, and what a tap on it
// plays. Nothing here names the DOM.
import { pointPart } from "../../kinds/dots/pieces.js";
import {
  alongLine,
  areaOfFigure,
  areaPart,
  isOutlined,
  isPlain,
} from "../../kinds/dots/regions.js";
import {
  askedArea,
  comesTo,
  drawnWith,
  linesFor,
  nextWorked,
  type RegionsSupposed,
  sideOfPart,
  sourceOfPass,
  type Worked,
} from "../../kinds/dots/regionsPlay.js";
import { heightPart } from "../../kinds/dots/slide.js";
import { topPart, trianglePart } from "../../kinds/dots/triangle.js";
import { boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { long, off } from "./anglesForm.js";
import { lengthSaid } from "./anglesWords.js";
import { pathOf } from "./geometry.js";
import type { Target } from "./gesture.js";
import {
  COLOURS,
  cornersLaid,
  type LaidArea,
  type LaidRegions,
  type LaidTip,
  patternLines,
  pointLaid,
} from "./regionsForm.js";
import { areaSaid } from "./regionsLay.js";
import { passSum, reckon } from "./regionsSums.js";
import { figureLabel, regionsSaid } from "./regionsText.js";
import { type Language, pointLabel, said, stretchLabel, topLabel, triangleLabel } from "./text.js";
import { type SumLine, sumWords } from "./under.js";

/** What a state holds of the picture, with an option's reading and the thing chosen for a tap. */
export interface RegionsHeld {
  readonly worked: Worked;
  readonly supposed: RegionsSupposed | null;
  readonly chosen: string | undefined;
}

/** Half a tick, and how far apart the ticks of one part lie. */
const TICK = 5;
const TICKS = 4;

/** The corners of the triangle whose tip stands at a place. */
const triangleAt = ({ base: [a, b], places }: LaidTip, top: number): Point[] => [
  a,
  (places[top] as LaidTip["places"][number]).at,
  b,
];

/** Where each tip stands at a state: the first slides, the others stay. */
const tipsAt = ({ tips }: LaidTip, { top }: Worked): number[] => [top, ...tips.slice(1)];

const tinted = (corners: readonly Point[], look: number): Drawn[] => [
  path(`painted ${COLOURS[look % COLOURS.length]}`, pathOf(corners, true)),
  path(
    "hatch",
    patternLines(corners, look)
      .map((line) => pathOf(line, false))
      .join(" "),
  ),
];

/** Whether an area is known at a state: the scene tells it, or the learner passed it on. */
const isKnown = (one: LaidArea, { passed }: Worked): boolean =>
  one.told || passed.includes(one.figure);

const stretchesAt = ({ regions }: LaidRegions, { links }: Worked): string[] =>
  drawnWith(regions, links.map(sideOfPart));

/** The sum of the areas an option adds and takes away: "40 − 25 = 15", and of one alone its number. */
export function supposedSum({ regions }: LaidRegions, { supposed }: RegionsHeld): string | null {
  if (supposed === null) return null;
  const { add, less = [] } = supposed.areas;
  const of = (figure: string) => areaOfFigure(regions, figure).num;
  const [only] = add as [string];
  if (add.length + less.length === 1) return `${only}: ${areaSaid(of(only), regions.unit)}`;
  const taken = less.map((figure) => ` − ${of(figure)}`).join("");
  return `${add.map(of).join(" + ")}${taken} = ${comesTo(regions, add, less).num}`;
}

const line = (look: string, [from, to]: readonly [Point, Point]): Drawn =>
  path(look, pathOf([from, to], false));

const sideLaid = (laid: LaidRegions, side: string): readonly [Point, Point] => [
  pointLaid(laid, side[0] as string),
  pointLaid(laid, side[1] as string),
];

/** The triangle whose tip slides and those that stay, with the places of the tip. */
function tipFigures(laid: LaidRegions, { worked }: RegionsHeld): Drawn[] {
  const { tip } = laid;
  if (tip === null) return [];
  // The one that slides is drawn last, over those that stay.
  const stand = tipsAt(tip, worked).map((top, i) => ({ top, i }));
  return [...stand].reverse().flatMap(({ top, i }) => {
    const corners = triangleAt(tip, top);
    return [...tinted(corners, i), path("figure-line", pathOf(corners, true))];
  });
}

/** The marks of the places a tip slides to, the one it stands at, and its letter. */
function placeFigures(laid: LaidRegions, { worked }: RegionsHeld): Drawn[] {
  const { tip } = laid;
  if (tip === null) return [];
  const { at } = tip.places[worked.top] as LaidTip["places"][number];
  const slides = tip.places.some(({ target }) => target !== null);
  return [
    ...tip.places
      .filter(({ target }) => target !== null)
      .map((place) => circle("top-place", place.at.x, place.at.y, 3)),
    ...(slides ? [circle("top-now", at.x, at.y, 6)] : []),
    ...(tip.name === null
      ? []
      : [words("point-name", at.x + tip.out.across, at.y + tip.out.down, laid.name, tip.name)]),
  ];
}

function tickFigures({ ticks }: LaidRegions): Drawn[] {
  return ticks.flatMap(({ at, way, count }) =>
    Array.from({ length: count }, (_, i) => {
      const middle = off(at, way, (i - (count - 1) / 2) * TICKS);
      return line("tick", [off(middle, way - 90, TICK), off(middle, way + 90, TICK)]);
    }),
  );
}

/** The areas told of figures a line cuts at a state, on a line of their own: "ABC: 24 cm²". */
function toldUnder(laid: LaidRegions, stretches: readonly string[]): Drawn[] {
  const { regions, under } = laid;
  const cut = regions.told.filter(({ figure }) => !isPlain(regions, stretches, figure));
  if (under === null || cut.length === 0) return [];
  const text = cut.map(({ figure, area }) => `${figure}: ${areaSaid(area, regions.unit)}`);
  return [sumWords("length", under, text.join("; "))];
}

/** What a state writes of an area within its figure, and whether the learner passed it there. */
function numberOf(laid: LaidRegions, one: LaidArea, { worked }: RegionsHeld) {
  const own = worked.passed.includes(one.figure);
  const text = own ? areaSaid(one.value as number, laid.unit) : (one.label?.words ?? "");
  return { own, text };
}

/** The picture at a state: what is drawn of it, and its words. */
export function regionsFigures(laid: LaidRegions, held: RegionsHeld): Drawn[] {
  const { regions, type } = laid;
  const { worked, supposed, chosen } = held;
  const stretches = stretchesAt(laid, worked);
  const plain = laid.areas.filter((one) => one.label !== null);
  const sum = supposedSum(laid, held);
  const at = laid.points.find(({ name }) => pointPart(name) === chosen)?.at;
  return [
    ...(supposed === null
      ? plain.filter((one) => isKnown(one, worked)).flatMap((one) => tinted(one.corners, one.look))
      : []),
    ...(supposed === null ? tipFigures(laid, held) : []),
    ...laid.areas
      .filter((one) => one.id === chosen)
      .map((one) => path("angle-sector chosen", pathOf(one.corners, true))),
    ...(supposed?.areas.add ?? []).map((figure) =>
      path("angle-sector supposed", pathOf(cornersLaid(laid, figure), true)),
    ),
    ...(supposed?.areas.less ?? []).map((figure) =>
      path("area-less", pathOf(cornersLaid(laid, figure), true)),
    ),
    ...(laid.tip?.rails ?? []).map((rail) => line("rail", rail)),
    ...laid.lines.filter(({ stretch }) => stretch).map(({ from, to }) => line("line", [from, to])),
    ...worked.links.map((part) => line("line led", sideLaid(laid, sideOfPart(part)))),
    ...laid.heights.flatMap(({ from, foot, corner, beyond }) => [
      ...(beyond === null ? [] : [line("rail", beyond)]),
      line("height-line dashed", [from, foot]),
      path("square-corner", pathOf(corner, false)),
    ]),
    ...tickFigures(laid),
    ...laid.dots.map((dot) => circle("side-dot", dot.x, dot.y, 2.5)),
    ...placeFigures(laid, held),
    ...(at === undefined ? [] : [circle("point-chosen", at.x, at.y, 9)]),
    ...laid.points.flatMap(({ name, at: point, label }) => [
      circle("side-dot", point.x, point.y, 2.5),
      words("point-name", label.x, label.y, laid.name, name),
    ]),
    ...[...laid.lengths, ...laid.heights].map((one) =>
      words("length over-area", one.at.x, one.at.y, type, one.words),
    ),
    ...plain
      .filter((one) => isPlain(regions, stretches, one.figure))
      .flatMap((one) => {
        const { own, text } = numberOf(laid, one, held);
        const { x, y } = (one.label as NonNullable<LaidArea["label"]>).at;
        return text === ""
          ? []
          : [words(`${own ? "written" : "length"} over-area`, x, y, type, text)];
      }),
    ...toldUnder(laid, stretches),
    ...(laid.sum === null || sum === null ? [] : [sumWords("sum-supposed", laid.sum, sum)]),
  ];
}

/** Words in the tutor's green on a pill of their own, over what stood there. */
function toldFigures(type: number, at: Point, text: string): Drawn[] {
  const [width, height] = [wordsWidth(text, type) + 6, type * 0.86 + 6];
  return [
    rect("told-room", at.x - width / 2, at.y - height / 2, width, height, 5),
    words("told", at.x, at.y, type, text),
  ];
}

const shownArea = (corners: readonly Point[]): Drawn => path("area-shown", pathOf(corners, true));
const sumTold = (at: SumLine | null, sum: string): Drawn[] =>
  at === null ? [] : [sumWords("told", at, sum)];

/** The number of an area the tutor tells, within its figure; nothing where a line cuts that. */
function numberTold(laid: LaidRegions, figure: string): Drawn[] {
  const one = laid.areas.find((each) => each.figure === figure);
  return one?.label == null || one.value === null
    ? []
    : toldFigures(laid.type, one.label.at, areaSaid(one.value, laid.unit));
}

/** The figures a goal of an area is of, or the two it compares. */
function figuresAsked({ goal }: LaidRegions): readonly string[] {
  if (goal === null) return [];
  if ("area" in goal) return goal.area ?? [];
  return "difference" in goal ? goal.difference : "times" in goal ? goal.times : [];
}

/** The next pass that leads to the piece asked, the triangle it takes an area from, and how the number it writes comes. */
function nextPass({ regions, goal, plays }: LaidRegions, worked: Worked) {
  const next = goal === null ? undefined : nextWorked(regions, plays, worked, goal);
  if (next === undefined || !("pass" in next)) return undefined;
  const { from, to } = next.pass;
  const source = sourceOfPass(regions, worked.passed, from, to) as string;
  return { from, to, source, sum: passSum(regions, source, to) };
}

/**
 * The answer the tutor shows at a state: the figure asked, its number and how it comes, with the lines
 * that needs; or the move a goal asks as it would lie, the tip at its place or the line drawn; or, as
 * a move, the next area passed on.
 */
export function regionsShown(laid: LaidRegions, worked: Worked, move: boolean): Drawn[] {
  const { regions, goal, tip } = laid;
  if (goal === null) return [];
  const pass = move ? nextPass(laid, worked) : undefined;
  if (pass !== undefined) {
    return [
      path("area-from", pathOf(cornersLaid(laid, pass.source), true)),
      shownArea(cornersLaid(laid, pass.to)),
      ...numberTold(laid, pass.to),
      ...sumTold(laid.sum, pass.sum),
    ];
  }
  const [drawn] = linesFor(regions, goal);
  if (drawn !== undefined) return [line("line shown", sideLaid(laid, drawn))];
  if (tip !== null && "tip" in goal) {
    const { at } = tip.places[goal.tip] as LaidTip["places"][number];
    return [shownArea(triangleAt(tip, goal.tip)), circle("tip-shown", at.x, at.y, 7)];
  }
  const value = askedArea(regions, goal);
  if (value === undefined) return [];
  const how = reckon(regions, goal, value, worked);
  const figures = figuresAsked(laid);
  const [only, ...more] = figures;
  const number =
    "area" in goal && only !== undefined && more.length === 0 ? numberTold(laid, only) : [];
  // With no sum and no room within a figure, the number stands under the picture by itself.
  const alone = number.length === 0 ? areaSaid(value.num, regions.unit) : undefined;
  const sum = how?.sum ?? alone;
  return [
    ...(how?.lines ?? []).map((side) => line("line needed", sideLaid(laid, side))),
    ...figures.map((figure) => shownArea(cornersLaid(laid, figure))),
    ...(tip !== null && figures.length === 0
      ? [shownArea(triangleAt(tip, how?.top ?? worked.top))]
      : []),
    ...number,
    ...(sum === undefined ? [] : sumTold(laid.sum, sum)),
  ];
}

/** What the answer says on the parts it is of; or, as a move, what the next area passed on says on its two pieces. */
export function regionsTold(
  laid: LaidRegions,
  worked: Worked,
  move: boolean,
  lang: Language,
): [string, string][] {
  const w = said(lang);
  const { regions, goal } = laid;
  if (goal === null) return [];
  const pass = move ? nextPass(laid, worked) : undefined;
  if (pass !== undefined) {
    return [pass.from, pass.to].map((piece): [string, string] => [areaPart(piece), pass.sum]);
  }
  const [drawn] = linesFor(regions, goal);
  if (drawn !== undefined) {
    const [a, b] = [...drawn] as [string, string];
    const says = `${w.answer}: ${stretchLabel(a, b, lang)}`;
    return [
      [pointPart(a), says],
      [pointPart(b), says],
    ];
  }
  if ("tip" in goal) return [[topPart(goal.tip), w.answer]];
  const value = askedArea(regions, goal);
  if (value === undefined) return [];
  const how = reckon(regions, goal, value, worked);
  const says = `${w.answer}: ${how?.sum ?? areaSaid(value.num, regions.unit)}`;
  const figures = figuresAsked(laid);
  return figures.length === 0
    ? [[trianglePart(1), says]]
    : figures.map((figure): [string, string] => [areaPart(figure), says]);
}

/** How many equal parts of a divided line a side of it takes; undefined where its line has none marked. */
function partsOf(laid: LaidRegions, side: string): number | undefined {
  const { regions } = laid;
  const on = regions.divided.find(({ ends }) => {
    const names = alongLine(regions, ends);
    return [...side].every((name) => names.includes(name));
  });
  if (on === undefined) return undefined;
  const ends = ([a, b]: readonly [Point, Point]) => long(a, b);
  return Math.round((ends(sideLaid(laid, side)) / ends(sideLaid(laid, on.ends))) * on.units);
}

/** Each part of the picture at a state, in the kind's order, by what it shows. */
export function regionsParts(laid: LaidRegions, held: RegionsHeld, lang: Language): StagePart[] {
  const w = said(lang);
  const own = regionsSaid(lang);
  const { regions, tip } = laid;
  const { worked, supposed, chosen } = held;
  const stretches = stretchesAt(laid, worked);
  const sides = worked.links.map(sideOfPart);
  const look = (...all: readonly (string | false | undefined)[]) =>
    all.filter((one) => typeof one === "string" && one !== "").join("; ");
  const asked = figuresAsked(laid);
  return [
    ...laid.points.map(({ name, box }) => {
      const to = sides.filter((side) => side.includes(name)).map((side) => side.replace(name, ""));
      const id = pointPart(name);
      return {
        id,
        label: pointLabel(name, lang),
        look: look(to.length > 0 && `${own.drawnTo}: ${to.join(", ")}`, chosen === id && w.chosen),
        box,
      };
    }),
    ...laid.lines.map(({ side, id, outline }) => {
      const length = regions.lengths.find((one) => one.side === side)?.length;
      const parts = partsOf(laid, side);
      return {
        id,
        label: stretchLabel(side[0] as string, side[1] as string, lang),
        look: look(
          length !== undefined && lengthSaid(length, regions.unit),
          parts !== undefined && `${own.parts}: ${parts}`,
        ),
        box: boxAround(outline, 0),
        outline: [outline],
      };
    }),
    ...laid.areas.map((one) => {
      const { own: wrote } = numberOf(laid, one, held);
      const { figure, id, corners, told, value } = one;
      const number = told || wrote ? areaSaid(value as number, regions.unit) : "";
      return {
        id,
        label: figureLabel(figure, lang),
        look: isOutlined(regions, stretches, figure)
          ? look(
              wrote ? `${own.passed}: ${number}` : number,
              !told && !wrote && asked.includes(figure) && own.asked,
              supposed?.areas.add.includes(figure) && own.added,
              supposed?.areas.less?.includes(figure) && own.lessened,
              chosen === id && w.chosen,
            )
          : own.notYet,
        box: boxAround(corners, 0),
        outline: [corners],
      };
    }),
    ...(tip === null ? [] : tipsAt(tip, worked)).map((top, i) => {
      const corners = triangleAt(tip as LaidTip, top);
      return {
        id: trianglePart(i + 1),
        label: triangleLabel(i + 1, null, lang),
        look: look(
          `${own.place}: ${top}`,
          i === 0 && laid.goal !== null && "area" in laid.goal && asked.length === 0 && own.asked,
        ),
        box: boxAround(corners, 0),
        outline: [corners],
      };
    }),
    ...(laid.plays.has("slide") ? (tip?.places ?? []) : []).map(({ box }, at) => ({
      id: topPart(at),
      label: topLabel(at, lang),
      look: at === worked.top ? w.topHere : "",
      box,
    })),
    ...laid.heights.map(({ from, foot, words: length }, i) => ({
      id: heightPart(i + 1),
      label: w.height,
      look: length,
      box: boxAround([from, foot], 6),
    })),
  ];
}

/**
 * What a tap on the picture plays: on a place of the tip's line the tip slides there; on a point, or on
 * a piece, it is chosen for the next tap, or let go, and beside one chosen the two are joined by a
 * line, or the area of the one passed on to the other.
 */
export function regionsTargets(laid: LaidRegions, chosen: string | undefined): Target[] {
  const { taps, regions } = laid;
  const pieces = laid.areas.filter((one) => regions.shares?.pieces.includes(one.figure));
  const first = (prefix: string) =>
    chosen?.startsWith(prefix) === true ? chosen.slice(prefix.length) : undefined;
  const [point, piece] = [first("point:"), first("area:")];
  return [
    ...(taps.has("slide") ? (laid.tip?.places ?? []) : []).flatMap(
      ({ target: box }, at): Target[] =>
        box === null ? [] : [{ id: topPart(at), box, move: { slide: at } }],
    ),
    ...(taps.has("link") ? laid.points : []).map(({ name, target: box }): Target => {
      const id = pointPart(name);
      return point === undefined || point === name
        ? { id, box, lift: id }
        : { id, box, move: { link: [point, name] } };
    }),
    ...(taps.has("pass") ? pieces : []).map(
      ({ figure, id, target: box, corners: shape }): Target =>
        piece === undefined || piece === figure
          ? { id, box, shape, lift: id }
          : { id, box, shape, move: { pass: { from: piece, to: figure } } },
    ),
  ];
}
