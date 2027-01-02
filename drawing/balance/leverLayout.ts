// Where the panel of a beam at the mean of all lays each part, in CSS pixels, top to bottom: the two
// groups, each a block that stands on its end of the beam, as high as it holds many; the beam, its
// arms as long as the groups' means are far from the mean of all, on a pivot with that mean under it;
// how far each group's mean is, and what its side turns the beam by, in two columns; the buttons
// that move the groups or the pivot, with how many are in all between them; and the numbers a
// distance is written from. The beam tilts by the groups as they stand, never by a distance
// written, and lies level while the panel does not show how many are in both. The blocks and all
// under the beam keep their places whatever the state. Nothing here names the DOM.
import { type Both, both, type End, ends, maxGroup } from "../../kinds/balance/lever.js";
import {
  type LeverScene,
  leverStanding,
  leverStart,
  turnsOf,
} from "../../kinds/balance/leverKind.js";
import {
  distancePart,
  laysDistances,
  leverParts,
  sizePart,
  stepParts,
  turningPart,
} from "../../kinds/balance/leverParts.js";
import { numberPart } from "../../kinds/balance/scene.js";
import type { Device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";

/** The sizes of the panel of a beam, in CSS px. */
export interface LeverSizes {
  /** The room beside all, above the blocks at their highest, and below all. */
  readonly side: number;
  readonly top: number;
  readonly bottom: number;
  /** A group's block: its width, its least height, how much a whole group adds, and its post. */
  readonly block: {
    readonly width: number;
    readonly least: number;
    readonly grows: number;
    readonly post: number;
  };
  /** The types of a group's name, its mean and how many are in it. */
  readonly name: number;
  readonly mean: number;
  readonly count: number;
  /** The beam at most and its thickness, how far its longer arm's end goes up or down, and the pivot. */
  readonly beam: number;
  readonly thick: number;
  readonly drop: number;
  readonly pivot: number;
  /** The line of the mean of all under the pivot: its height and its type. */
  readonly all: { readonly height: number; readonly size: number };
  /** Between two lines under the beam. */
  readonly gap: number;
  /** A distance, as high as a finger needs, or a line of text where the scene tells it. */
  readonly chip: {
    readonly width: number;
    readonly height: number;
    readonly told: number;
    readonly size: number;
  };
  readonly turning: { readonly width: number; readonly height: number; readonly size: number };
  readonly button: {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly size: number;
    readonly total: number;
  };
}

export const LEVER: Readonly<Record<Device, LeverSizes>> = {
  phone: {
    ...{ side: 8, top: 6, bottom: 8, name: 13, mean: 12, count: 22 },
    block: { width: 132, least: 63, grows: 18, post: 13 },
    ...{ beam: 140, thick: 5, drop: 14, pivot: 22, gap: 6 },
    all: { height: 20, size: 13 },
    chip: { width: 112, height: 36, told: 20, size: 14 },
    turning: { width: 120, height: 20, size: 15 },
    button: { width: 36, height: 36, gap: 4, size: 15, total: 13 },
  },
  ipad: {
    ...{ side: 16, top: 12, bottom: 14, name: 19, mean: 17, count: 34 },
    block: { width: 176, least: 92, grows: 34, post: 19 },
    ...{ beam: 400, thick: 8, drop: 26, pivot: 38, gap: 12 },
    all: { height: 30, size: 19 },
    chip: { width: 160, height: 48, told: 30, size: 20 },
    turning: { width: 200, height: 32, size: 22 },
    button: { width: 60, height: 48, gap: 10, size: 20, total: 18 },
  },
};

/** The least a beam leans where its sides do not turn it alike, as a share of the most. */
const LEAST_LEAN = 0.35;

/** The fewest pixels of a unit of the beam for it to be marked off in units. */
const LEAST_UNIT = 5;

/** What the panel shows of the groups, which may be the solver's in place of the learner's. */
export interface LeverNow {
  /** How many are in each group where the panel shows it, else null. */
  readonly sizes: Both<number | null>;
  /** The distances written, or told. */
  readonly distances: Both<number | null>;
  /** The mean at which the pivot stands, and whether the panel names it. */
  readonly pivot: number;
  readonly named: boolean;
}

/** A button: how many it moves to which side, and whether the rules take it now. */
export interface LaidStep {
  readonly id: string;
  readonly box: Box;
  readonly to: End;
  readonly by: number;
  readonly lit: boolean;
}

/** The beam as it leans: its two ends, and the pivot's top. */
export interface LaidBeam {
  readonly ends: Both<Point>;
  readonly pivot: Point;
  /** The side that is lower, or level. */
  readonly tilt: End | "level";
}

export interface LaidLever {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly sizes: LeverSizes;
  readonly now: LeverNow;
  /** Whether the host takes every touch, so that no button stands. */
  readonly hosted: boolean;
  /** The parts a lesson's step hides, by their IDs. */
  readonly hidden: readonly string[];
  readonly blocks: Both<Box>;
  readonly beam: LaidBeam;
  /** Where the lines between two marks of a unit stand on the beam, as x; none where they crowd. */
  readonly units: readonly number[];
  /** The line of the mean of all. */
  readonly all: Box;
  /** The distances and what a side turns the beam by; null for one the scene lays not, or a step hides. */
  readonly chips: Both<Box | null>;
  readonly turnings: Both<Box | null>;
  /** How many are in all between the buttons, or whose number they change. */
  readonly total: Box | null;
  readonly steps: readonly LaidStep[];
  readonly numbers: readonly { readonly id: string; readonly n: number; readonly box: Box }[];
  /** The hairline over the numbers; null where none is laid. */
  readonly hair: Box | null;
}

/** Whether two states' groups are the same. */
const alike = (a: Both | null, b: Both | null): boolean =>
  a?.left === b?.left && a?.right === b?.right;

/**
 * What a state shows: how many are in a group where the scene tells it or the learner moves it, but
 * where a lesson's step hides it, as it hides a distance, and not where the host takes every touch and nobody has moved the
 * groups the scene began with, which are no one's answer; nor then the mean the pivot began at.
 */
export function leverNow(
  scene: LeverScene,
  state: unknown,
  hidden: readonly string[],
  hosted: boolean,
): LeverNow {
  const { lever: l } = scene;
  const standing = leverStanding(scene, state);
  const begun = leverStanding(scene, leverStart(scene));
  const moved = l.plays.has("shift") && !(hosted && alike(standing.groups, begun.groups));
  const sizes = both((end) =>
    hidden.includes(sizePart(end)) || (!moved && l.groups[end].count === null)
      ? null
      : (l.groups[end].count ?? (standing.groups as Both)[end]),
  );
  return {
    sizes,
    distances: both((end) => {
      if (hidden.includes(distancePart(end))) return null;
      return (l.tells ? l.distances : standing.distances)[end];
    }),
    pivot: standing.pivot,
    named: l.meanTold || !hosted || standing.pivot !== begun.pivot,
  };
}

/** How the beam lies: on its pivot, the longer arm's end as far up or down as the sides differ. */
function layBeam(
  { lever: l }: LeverScene,
  s: LeverSizes,
  now: LeverNow,
  { x0, length, level }: { readonly x0: number; readonly length: number; readonly level: number },
): LaidBeam {
  const [from, to] = [l.groups.left.mean, l.groups.right.mean];
  const pivot = { x: x0 + (length * (now.pivot - from)) / (to - from), y: level };
  const { left, right } = now.sizes;
  const groups = left === null || right === null ? null : { left, right };
  const turns = turnsOf(l, { distances: now.distances, groups, pivot: now.pivot });
  const all = turns === null ? 0 : turns.left + turns.right;
  const more = turns === null || all === 0 ? 0 : (turns.left - turns.right) / all;
  const lean = more === 0 ? 0 : Math.sign(more) * (LEAST_LEAN + (1 - LEAST_LEAN) * Math.abs(more));
  const arms = { left: pivot.x - x0, right: x0 + length - pivot.x };
  const slope = (lean * s.drop) / Math.max(arms.left, arms.right);
  return {
    ends: {
      left: { x: x0, y: level + slope * arms.left },
      right: { x: x0 + length, y: level - slope * arms.right },
    },
    pivot,
    tilt: lean === 0 ? "level" : lean > 0 ? "left" : "right",
  };
}

/** Boxes of a width and a height in a centred line, from a top. */
function inLine(count: number, size: Pick<Box, "width" | "height">, gap: number, at: Point): Box[] {
  const total = count * size.width + (count - 1) * gap;
  return Array.from({ length: count }, (_, i) => ({
    x: at.x - total / 2 + i * (size.width + gap),
    y: at.y,
    width: size.width,
    height: size.height,
  }));
}

/** The line of the buttons, half of them at each side of how many are in all, and where it ends. */
function layButtons(
  scene: LeverScene,
  s: LeverSizes,
  width: number,
  top: number,
  parts: ReadonlySet<string>,
  hosted: boolean,
  now: LeverNow,
): { steps: LaidStep[]; total: Box | null; end: number; bottom: number } {
  const { lever: l } = scene;
  const all = hosted ? [] : stepParts(l);
  const told = l.total !== null;
  const b = s.button;
  const height = all.length > 0 ? b.height : s.turning.height;
  const half = all.length / 2;
  const side = half * (b.width + b.gap);
  // The pivot's own buttons stand close: nothing is written between them.
  const names = told || l.plays.has("shift");
  const room = Math.min(width - 2 * s.side, s.beam + s.block.width) - 2 * side;
  const middle = names ? room : b.gap;
  const x0 = width / 2 - middle / 2 - side;
  const steps = all.flatMap(({ id, to, by }, i): LaidStep[] => {
    if (!parts.has(id)) return [];
    const x = x0 + i * (b.width + b.gap) + (i < half ? 0 : middle + b.gap);
    return [
      { id, to, by, box: { x, y: top, width: b.width, height }, lit: takes(scene, now, to, by) },
    ];
  });
  const shown = told || (names && steps.length > 0);
  const total = shown ? { x: width / 2 - middle / 2, y: top, width: middle, height } : null;
  const laid = all.length > 0 || told;
  return {
    steps,
    total,
    end: laid ? top + height + s.gap : top,
    bottom: total !== null || steps.length > 0 ? top + height : 0,
  };
}

/** Whether a button's move is one the rules take at what stands now. */
function takes({ lever: l }: LeverScene, now: LeverNow, to: End, by: number): boolean {
  const way = to === "left" ? -1 : 1;
  if (l.plays.has("place")) {
    const pivot = now.pivot + way * by;
    return pivot > l.groups.left.mean && pivot < l.groups.right.mean;
  }
  if (l.total !== null) return (now.sizes[to === "left" ? "right" : "left"] ?? by) >= by;
  const grown = ends.find((end) => l.groups[end].count === null) as End;
  const size = (now.sizes[grown] ?? 0) + way * by;
  return now.sizes[grown] === null || (size >= 0 && size <= maxGroup);
}

/**
 * The panel of a beam at a width. `hidden` is a lesson's step's hidden parts, by their IDs: no part
 * shown moves for one, and what is hidden at the bottom with nothing shown under it takes no room.
 * `hosted`, where the host takes every touch, neither the buttons nor the numbers have any.
 */
export function layLever(
  scene: LeverScene,
  width: number,
  on: Device,
  now: LeverNow,
  hidden: readonly string[] = [],
  hosted = false,
): LaidLever {
  const { lever: l } = scene;
  const s = LEVER[on];
  const parts = new Set(leverParts(l, hidden).map(({ id }) => id));
  const inner = width - 2 * s.side;
  // On the narrowest phone the blocks give way, so that they never meet.
  const wide = Math.min(s.block.width, (inner - s.thick) / 2);
  const length = Math.min(s.beam, inner - wide);
  const x0 = (width - length) / 2;
  const level = s.top + s.drop + s.block.least + s.block.grows + s.block.post + s.thick / 2;
  const beam = layBeam(scene, s, now, { x0, length, level });
  const most = l.total ?? Math.max(1, ...ends.map((end) => now.sizes[end] ?? 1));
  const blocks = both((end): Box => {
    const at = beam.ends[end];
    const height = s.block.least + (s.block.grows * (now.sizes[end] ?? 0)) / most;
    const foot = at.y - s.thick / 2 - s.block.post;
    return { x: at.x - wide / 2, y: foot - height, width: wide, height };
  });
  const span = l.groups.right.mean - l.groups.left.mean;
  const unit = length / span;
  const units =
    unit < LEAST_UNIT ? [] : Array.from({ length: span - 1 }, (_, i) => x0 + (i + 1) * unit);
  const ground = level + s.thick / 2 + s.pivot;
  const all = { x: s.side, y: ground, width: inner, height: s.all.height };
  let y = all.y + all.height + s.gap;
  let bottom = all.y + all.height;

  const columns = { left: width / 2 - length / 2, right: width / 2 + length / 2 };
  const line = ({ width, height }: Pick<Box, "width" | "height">, id: (end: End) => string) => {
    const boxes = both((end): Box | null =>
      parts.has(id(end)) ? { x: columns[end] - width / 2, y, width, height } : null,
    );
    if (boxes.left !== null || boxes.right !== null) bottom = y + height;
    return boxes;
  };
  const chip = { width: s.chip.width, height: l.tells ? s.chip.told : s.chip.height };
  const chips = line(chip, distancePart);
  if (laysDistances(l)) y += chip.height + s.gap / 2;
  const turnings = line(s.turning, turningPart);
  if (laysDistances(l)) y += s.turning.height + s.gap;

  const row = layButtons(scene, s, width, y, parts, hosted, now);
  y = row.end;
  bottom = Math.max(bottom, row.bottom);

  const shown = hosted ? [] : l.numbers.filter((n) => parts.has(numberPart(n)));
  const places = inLine(l.numbers.length, s.button, s.button.gap, {
    x: width / 2,
    y: y + 1 + s.gap,
  });
  const numbers = l.numbers.flatMap((n, i) =>
    shown.includes(n) ? [{ id: numberPart(n), n, box: places[i] as Box }] : [],
  );
  const hair = numbers.length === 0 ? null : { x: s.side, y, width: inner, height: 1 };
  if (numbers.length > 0) bottom = (places[0] as Box).y + s.button.height;
  return {
    ...{
      device: on,
      width,
      height: bottom + s.bottom,
      hidden,
      sizes: s,
      now,
      hosted,
      blocks,
      beam,
      units,
      all,
    },
    ...{ chips, turnings, total: row.total, steps: row.steps, numbers, hair },
  };
}
