// How an area asked comes from what a picture of areas tells, as the tutor writes it: by lengths, half
// a side by the height to it, and what is told taken away; by shares, an area passed on from one
// triangle to the next by the parts of their bases, or the pieces of the figure added. A step whose
// parts nothing on the picture tells is not taken: the answer then stands with no sum.
import { add, compare, type Fraction, fraction, fractionText } from "../../cores/arith.js";
import type { Place } from "../../kinds/dots/pieces.js";
import {
  areaOfFigure,
  holdsPiece,
  isDrawn,
  madeOf,
  pointOf,
  type RegionPoint,
  type Regions,
  roundOf,
  type ToldArea,
  threesOf,
} from "../../kinds/dots/regions.js";
import type { RegionsGoal } from "../../kinds/dots/regionsPlay.js";
import { isMarked, neighbours, shareOf } from "../../kinds/dots/shares.js";
import type { Slider } from "../../kinds/dots/slide.js";

/** The sum of an answer, the lines it needs that are not drawn, and the place of a tip it is read at. */
export interface Reckoned {
  readonly sum: string;
  readonly lines: readonly string[];
  readonly top: number | null;
}

type Corners = readonly [Place, Place, Place];

/** Half a side by the height to it, where a side of a triangle runs straight across or down, in whole units. */
function halved(grid: number, corners: Corners): string | undefined {
  for (const i of [0, 1, 2]) {
    const [a, b, c] = [0, 1, 2].map((by) => corners[(i + by) % 3]) as [Place, Place, Place];
    if (a.y !== b.y && a.x !== b.x) continue;
    const [wide, high] = a.y === b.y ? [a.x - b.x, a.y - c.y] : [a.y - b.y, a.x - c.x];
    if (wide % grid === 0 && high % grid === 0) {
      return `${Math.abs(wide) / grid} × ${Math.abs(high) / grid} ÷ 2`;
    }
  }
  return undefined;
}

const cornersOf = (regions: Regions, figure: string) =>
  [...figure].map((name) => pointOf(regions, name)) as [RegionPoint, RegionPoint, RegionPoint];

/** An area by its own side and height, or by those of a triangle that what is told is taken from. */
function byLengths(regions: Regions, grid: number, figure: string): string | undefined {
  const own = figure.length === 3 ? halved(grid, cornersOf(regions, figure)) : undefined;
  if (own !== undefined) return own;
  const area = areaOfFigure(regions, figure);
  for (const one of threesOf(regions)) {
    const half = halved(grid, cornersOf(regions, one));
    if (half === undefined || !holdsPiece(regions, one, figure)) continue;
    const rest = regions.told.find(
      (each) =>
        holdsPiece(regions, one, each.figure) &&
        !holdsPiece(regions, each.figure, figure) &&
        compare(add(area, fraction(each.area)), areaOfFigure(regions, one)) === 0,
    );
    if (rest !== undefined) return `${half} − ${rest.area}`;
  }
  return undefined;
}

/**
 * The triangle whose tip slides, at a place where its area is plain: a point of the picture before any
 * other, and then the nearest to the tip's own.
 */
function sliding(
  regions: Regions,
  grid: number,
  slider: Slider,
  at: number,
  area: string,
): Reckoned | null {
  const [a, b] = [...slider.base].map((name) => pointOf(regions, name)) as [
    RegionPoint,
    RegionPoint,
  ];
  const far = ({ place, top }: { readonly place: Place; readonly top: number }) =>
    Math.abs(top - at) +
    (regions.points.some((one) => one.x === place.x && one.y === place.y)
      ? 0
      : slider.places.length);
  const places = slider.places
    .map((place, top) => ({ place, top }))
    .sort((p, q) => far(p) - far(q));
  for (const { place, top } of places) {
    const half = halved(grid, [a, b, place]);
    if (half !== undefined) return { sum: `${half} = ${area}`, lines: [], top };
  }
  return null;
}

/** What a share multiplies by and divides by, as the picture tells it: by parts marked, or two areas told. */
function factorOf(
  regions: Regions,
  from: string,
  to: string,
): { readonly times: number; readonly by: number } | undefined {
  const two = neighbours(regions, from, to);
  if (two === undefined) return undefined;
  const share = shareOf(regions, from, to);
  if (isMarked(regions, two)) return { times: share.num, by: share.den };
  const told = regions.told.filter(({ figure }) => figure.length === 3);
  const pair = told
    .flatMap((a) => told.map((b): [ToldArea, ToldArea] => [a, b]))
    .find(([a, b]) => {
      const other = neighbours(regions, a.figure, b.figure);
      return other !== undefined && other.bases.join() === two.bases.join();
    });
  return pair && { times: pair[1].area, by: pair[0].area };
}

/** What an area is multiplied and divided by, as it is written after it. */
const shared = (times: number, by: number): string =>
  `${times === 1 ? "" : ` × ${times}`}${by === 1 ? "" : ` ÷ ${by}`}`;

/** How many steps of a chain a child follows. */
const MOST_STEPS = 3;

interface Chain {
  readonly from: string;
  readonly at: string;
  readonly words: string;
  readonly lines: readonly string[];
}

/**
 * An area passed on by the fewest steps from a triangle that is known, those with the fewest new lines
 * first. Areas as large as one another are said so, by the triangles, where the sum is of one `alone`.
 */
function passedOn(
  regions: Regions,
  figure: string,
  known: readonly ToldArea[],
  alone: boolean,
): Omit<Reckoned, "top"> | undefined {
  const all = threesOf(regions);
  const undrawn = (one: string) =>
    roundOf(one).filter((side) => !isDrawn(regions, regions.stretches, side));
  let ends: Chain[] = known
    .filter((one) => one.figure.length === 3)
    .map((one) => ({ from: one.figure, at: one.figure, words: String(one.area), lines: [] }));
  const met = new Set(ends.map(({ at }) => at));
  for (let steps = 0; steps < MOST_STEPS; steps++) {
    const next = ends.flatMap((end) =>
      all.flatMap((to): Chain[] => {
        const factor = met.has(to) ? undefined : factorOf(regions, end.at, to);
        if (factor === undefined) return [];
        const { times, by } = factor;
        const words = `${end.words}${shared(times, by)}`;
        return [{ from: end.from, at: to, words, lines: [...end.lines, ...undrawn(to)] }];
      }),
    );
    next.sort((a, b) => a.lines.length - b.lines.length);
    const done = next.find(({ at }) => at === figure);
    if (done !== undefined) {
      const alike = alone && /^\d+$/.test(done.words);
      const sum = alike ? `${figure} = ${done.from}` : done.words;
      return { sum, lines: [...new Set(done.lines)] };
    }
    ends = next.filter(({ at }, i) => next.findIndex((other) => other.at === at) === i);
    for (const { at } of ends) met.add(at);
  }
  return undefined;
}

/** The areas known whole: those told, those passed to, and the triangles they make together. */
function knownAt(regions: Regions, passed: readonly string[]): ToldArea[] {
  const whole = (figure: string): ToldArea => ({
    figure,
    area: areaOfFigure(regions, figure).num,
  });
  const one = [...regions.told, ...passed.map(whole)];
  const made = (regions.shares?.triangles ?? [])
    .filter(({ figure, pieces }) => {
      const known = pieces.every((piece) => one.some((each) => each.figure === piece));
      return known && !one.some((each) => each.figure === figure);
    })
    .map(({ figure }) => whole(figure));
  return [...one, ...made];
}

/** The areas of the pieces of a figure added, where it is made of several whole ones. */
function summed(regions: Regions, pieces: readonly string[], figure: string): string | undefined {
  const made = madeOf(regions, pieces, figure);
  const areas = made?.map((piece) => areaOfFigure(regions, piece)) ?? [];
  return areas.length > 1 && areas.every(({ den }) => den === 1)
    ? areas.map(({ num }) => num).join(" + ")
    : undefined;
}

function byShares(
  regions: Regions,
  figure: string,
  passed: readonly string[],
  alone: boolean,
): Omit<Reckoned, "top"> | undefined {
  const known = knownAt(regions, passed);
  const told = known.map((one) => one.figure).filter((one) => one !== figure);
  const pieces = regions.shares?.pieces ?? [];
  const own = summed(
    regions,
    pieces.filter((piece) => told.includes(piece)),
    figure,
  );
  if (own !== undefined) return { sum: own, lines: [] };
  const chain = passedOn(
    regions,
    figure,
    known.filter((one) => one.figure !== figure),
    alone,
  );
  if (chain !== undefined) return chain;
  const sum = summed(regions, pieces, figure);
  return sum === undefined ? undefined : { sum, lines: [] };
}

/** How the number of a goal comes to be, at a state; null where the picture tells no way to it, or it asks a move. */
export function reckon(
  regions: Regions,
  goal: RegionsGoal,
  value: Fraction,
  { top, passed }: { readonly top: number; readonly passed: readonly string[] },
): Reckoned | null {
  const of = (figure: string) => fractionText(areaOfFigure(regions, figure));
  const area = fractionText(value);
  if ("difference" in goal || "times" in goal) {
    const [a, b] = "times" in goal ? goal.times : goal.difference;
    const sign = "times" in goal ? "÷" : "−";
    return { sum: `${of(a)} ${sign} ${of(b)} = ${area}`, lines: [], top: null };
  }
  if (!("area" in goal)) return null;
  // Where no length is told, no side and no height is a number of the picture.
  const { triangle: slider = null, heights = [], grid = 1 } = regions.slide ?? {};
  const measured = regions.lengths.length + heights.length > 0;
  if (goal.area === null) {
    return slider === null || !measured ? null : sliding(regions, grid, slider, top, area);
  }
  const asked = goal.area;
  const ways = asked.map((figure) => {
    if (regions.shares !== null) return byShares(regions, figure, passed, asked.length === 1);
    const sum = measured ? byLengths(regions, grid, figure) : undefined;
    return sum === undefined ? undefined : { sum, lines: [] };
  });
  const found = ways.filter((way) => way !== undefined);
  if (found.length < ways.length) return null;
  const sum = `${found.map((way) => way.sum).join(" + ")} = ${area}`;
  return { sum, lines: [...new Set(found.flatMap((way) => way.lines))], top: null };
}

/** The share of an area known that a pass writes, as a sum: "8 × 2 = 16", or "ACD = ABD = 8". */
export function passSum(regions: Regions, source: string, to: string): string {
  const share = shareOf(regions, source, to);
  const [from, made] = [areaOfFigure(regions, source), areaOfFigure(regions, to)];
  const how = shared(share.num, share.den);
  return `${how === "" ? `${to} = ${source}` : `${fractionText(from)}${how}`} = ${fractionText(made)}`;
}
