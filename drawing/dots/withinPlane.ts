// What the panel of dots lays within a plane figure, in CSS pixels, from the scene and where its
// corners lie: the tint of the part a scene of a figure drawn to scale names, with the way round it
// where the picture tells it; a place on the middle
// of each side a learner says by the short ones, on the side's own line, so that it needs no room
// beside it and stands clear of a ring laid along another; the rectangles inside, each with its
// lengths written within it at its top and at its left; the path round one, in a tint of its own
// cut into four strips that share no area, its width written once, across the strip at the top, by
// a line from edge to edge; and the squares of the unit, thin, under all the words. An option that
// reckons with an outer rectangle has it laid over the figure with its two lengths where the outer
// lengths stand. Nothing here names the DOM.
import {
  type Inside,
  insidePart,
  insideTold,
  type Strip,
  stripPart,
  strips,
} from "../../kinds/dots/areas.js";
import type { Scene } from "../../kinds/dots/kind.js";
import { numbersOf } from "../../kinds/dots/measured.js";
import type { Place } from "../../kinds/dots/pieces.js";
import type { Plane, Way } from "../../kinds/dots/plane.js";
import { measuredSides } from "../../kinds/dots/scaled.js";
import { partGiven } from "../../kinds/dots/scene.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";

/** The least a place for a side's number is across and down, a finger's, by the device. */
const CHIP: Readonly<Record<Device, number>> = { phone: 24, ipad: 32 };
/** The room each side of a number in its place, and round the words of a length inside. */
const PAD = 4;
/** How far a length inside a rectangle stands off its edge. */
const OFF = 5;
/** Half the stroke at each end of the line across the path, and the words' room after it. */
const STROKE = 4;

/** A side the learner says by the short ones: its part, and the place of its number on it. */
export interface LaidMeasure {
  readonly id: string;
  readonly box: Box;
}

/** A length of a rectangle inside: what the picture gives, or, in green, the tutor tells. */
export interface LaidLength {
  readonly length: number;
  readonly given: boolean;
  /** The room of its words. */
  readonly box: Box;
}

export interface LaidInside {
  readonly id: string;
  readonly number: number;
  readonly corners: readonly Point[];
  readonly box: Box;
  /** Its lengths across and down, those nothing tells left out. */
  readonly lengths: Readonly<Partial<Record<Way, LaidLength>>>;
}

export interface LaidPath {
  readonly width: number;
  readonly strips: readonly { readonly id: string; readonly strip: Strip; readonly box: Box }[];
}

/** The way round a part, "P = 160 m", on one line or on two. */
export interface LaidTold {
  readonly lines: readonly string[];
  /** The room of its words. */
  readonly box: Box;
  /** Whether they stand within the part. */
  readonly fits: boolean;
}

export interface LaidWithin {
  /** The part's corners; null where the scene names none. */
  readonly part: readonly Point[] | null;
  /** The way round the part the picture writes within it; null where it writes none. */
  readonly told: LaidTold | null;
  readonly measures: readonly LaidMeasure[];
  readonly inside: readonly LaidInside[];
  readonly path: LaidPath | null;
  /** What lies under the outline, over the figure's fill and over that, which no state changes. */
  readonly under: readonly Drawn[];
  readonly over: readonly Drawn[];
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);
const line = (a: Point, b: Point): string => `M${r(a.x)} ${r(a.y)} L${r(b.x)} ${r(b.y)}`;
const closed = (points: readonly Point[]): string =>
  `M${points.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")} Z`;

const said = (length: number, unit: string | null): string =>
  unit === null ? String(length) : `${length} ${unit}`;

const centred = ({ x, y }: Point, width: number, height: number): Box => ({
  x: x - width / 2,
  y: y - height / 2,
  width,
  height,
});

const middle = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 });

/** The places of the numbers the learner says, or the tutor shows of a goal of short sides. */
function laidMeasures(
  scene: Scene,
  plane: Plane,
  at: (p: Place) => Point,
  size: number,
  device: Device,
): LaidMeasure[] {
  const asks = scene.goal !== null && "shorts" in scene.goal;
  if (!scene.plays.has("measure") && !asks) return [];
  const wide = Math.max(
    CHIP[device],
    ...numbersOf(scene).map((number) => wordsWidth(String(number), size) + 2 * PAD),
  );
  return measuredSides(plane).map(({ id, from, to }) => {
    const [a, b] = [at(from), at(to)];
    return { id, box: centred({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, wide, CHIP[device]) };
  });
}

/**
 * A rectangle inside with its lengths, within it: the one across at its top, the one down at its
 * left, lower where the first would lie on it.
 */
function laidInside(
  one: Inside,
  told: Readonly<Record<Way, number | null>>,
  at: (p: Place) => Point,
  size: number,
  unit: string | null,
): LaidInside {
  const [from, to] = [at(one.from), at(one.to)];
  const box = boxAround([from, to], 0);
  const wide = (length: number) => wordsWidth(said(length, unit), size) + 2 * PAD;
  const height = size + 2;
  const { across, down } = told;
  const over =
    across === null
      ? null
      : centred({ x: box.x + box.width / 2, y: box.y + OFF + height / 2 }, wide(across), height);
  const beside = down === null ? null : wide(down);
  const least =
    over === null || beside === null || box.x + beside + OFF < over.x ? 0 : over.y + height;
  return {
    id: insidePart(one.number),
    number: one.number,
    corners: [from, { x: to.x, y: from.y }, to, { x: from.x, y: to.y }],
    box,
    lengths: {
      ...(across === null || over === null
        ? {}
        : { across: { length: across, given: one.across !== null, box: over } }),
      ...(down === null || beside === null
        ? {}
        : {
            down: {
              length: down,
              given: one.down !== null,
              box: {
                x: box.x + OFF,
                y: Math.max(box.y + (box.height - height) / 2, least),
                width: beside,
                height,
              },
            },
          }),
    },
  };
}

/**
 * The path's four strips, those at the top and at the bottom as long as the figure and the two
 * others between them.
 */
function laidPath(width: number, outer: Box, bed: Box): LaidPath {
  const [right, foot] = [bed.x + bed.width, bed.y + bed.height];
  const [end, bottom] = [outer.x + outer.width, outer.y + outer.height];
  const boxes: Readonly<Record<Strip, Box>> = {
    top: { ...outer, height: bed.y - outer.y },
    right: { x: right, y: bed.y, width: end - right, height: bed.height },
    bottom: { x: outer.x, y: foot, width: outer.width, height: bottom - foot },
    left: { x: outer.x, y: bed.y, width: bed.x - outer.x, height: bed.height },
  };
  return {
    width,
    strips: strips.map((strip) => ({ id: stripPart(strip), strip, box: boxes[strip] })),
  };
}

/**
 * The path's width across its strip at the top: a line from edge to edge, a stroke at each end, and
 * the words after it.
 */
function widthFigures(laid: LaidPath, size: number, unit: string | null): Drawn[] {
  const top = (laid.strips[0] as LaidPath["strips"][number]).box;
  const x = top.x + top.height + STROKE + 1;
  const [over, under] = [top.y + 2, top.y + top.height - 2];
  const stroke = (y: number) => line({ x: x - STROKE, y }, { x: x + STROKE, y });
  const text = said(laid.width, unit);
  const at = { x: x + STROKE + PAD + wordsWidth(text, size) / 2, y: top.y + top.height / 2 };
  return [
    path("run", [line({ x, y: over }, { x, y: under }), stroke(over), stroke(under)].join(" ")),
    words("length", at.x, at.y, size, text),
  ];
}

/**
 * The way round a part in its middle, on one line where that fits it with room to spare, or
 * where two would not fit, else the number under "P =". P is the letter the statement calls it by, in either language.
 */
function laidTold(length: number, unit: string | null, part: Box, size: number): LaidTold {
  const number = said(length, unit);
  const roomOf = (lines: readonly string[]): Box =>
    centred(
      middle(part),
      Math.max(...lines.map((one) => wordsWidth(one, size))) + PAD,
      lines.length * (size + PAD),
    );
  const holds = (box: Box) => box.width <= part.width && box.height <= part.height;
  const [one, two] = [[`P = ${number}`], ["P =", number]];
  const roomy = part.width - roomOf(one).width >= 2 * PAD || !holds(roomOf(two));
  const lines = holds(roomOf(one)) && roomy ? one : two;
  const box = roomOf(lines);
  return { lines, box, fits: holds(box) };
}

/** The words of a way round, each line in the middle of its share of the room. */
const toldFigures = ({ lines, box }: LaidTold, size: number): Drawn[] =>
  lines.map((text, i) =>
    words(
      "length",
      box.x + box.width / 2,
      box.y + ((i + 0.5) * box.height) / lines.length,
      size,
      text,
    ),
  );

/** The lines between the squares of the unit, within the figure. */
function gridOf(plane: Plane, at: (p: Place) => Point): string {
  const upright = plane.sides.filter((side) => side.from.x === side.to.x);
  const level = plane.sides.filter((side) => side.from.y === side.to.y);
  const strokes: string[] = [];
  const [xs, ys] = [plane.corners.map((c) => c.x), plane.corners.map((c) => c.y)];
  // Every other side a line crosses, in order, the figure lies between the first and the second.
  const pairs = (cuts: readonly number[], stroke: (from: number, to: number) => void) => {
    const sorted = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i + 1 < sorted.length; i += 2) {
      stroke(sorted[i] as number, sorted[i + 1] as number);
    }
  };
  // A line along a side is that side: it is read just beside, on the lines' half steps.
  const spans = (a: number, b: number, at: number) => Math.min(a, b) < at && at < Math.max(a, b);
  for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x++) {
    const cuts = level.filter(({ from, to }) => spans(from.x, to.x, x - 0.5)).map((s) => s.from.y);
    pairs(cuts, (from, to) => strokes.push(line(at({ x, y: from }), at({ x, y: to }))));
  }
  for (let y = Math.min(...ys) + 1; y < Math.max(...ys); y++) {
    const cuts = upright
      .filter(({ from, to }) => spans(from.y, to.y, y - 0.5))
      .map((s) => s.from.x);
    pairs(cuts, (from, to) => strokes.push(line(at({ x: from, y }), at({ x: to, y }))));
  }
  return strokes.join(" ");
}

/** What lies within the figure whose corners stand at the points given. */
export function layWithin(
  scene: Scene,
  plane: Plane,
  at: (p: Place) => Point,
  size: number,
  device: Device,
): LaidWithin {
  const part = plane.part?.corners.map(at) ?? null;
  const round = plane.told ? partGiven(scene.goal) : null;
  const written =
    part === null || round === null ? null : laidTold(round, plane.unit, boxAround(part, 0), size);
  const told = insideTold(plane, scene.lengths?.told ?? plane.sides.map(() => null));
  const inside = plane.inside.map((one, i) =>
    laidInside(one, told[i] as Readonly<Record<Way, number | null>>, at, size, plane.unit),
  );
  const outer = boxAround(plane.corners.map(at), 0);
  const [bed] = inside;
  const laid =
    plane.path === null || bed === undefined ? null : laidPath(plane.path, outer, bed.box);
  return {
    part,
    told: written,
    measures: laidMeasures(scene, plane, at, size, device),
    inside,
    path: laid,
    under: [
      ...(part === null ? [] : [path("part", closed(part))]),
      ...(laid === null || bed === undefined
        ? []
        : [
            path(
              "strips",
              `${closed(plane.corners.map(at))} ${closed([...bed.corners].reverse())}`,
            ),
          ]),
    ],
    over: [
      ...inside.map((one) => path("inside", closed(one.corners))),
      // The outlines again over the squares, whose lines run along them too.
      ...(plane.grid
        ? [
            path("sheet", gridOf(plane, at)),
            path(
              "line",
              [plane.corners.map(at), ...inside.map((one) => one.corners)].map(closed).join(" "),
            ),
          ]
        : []),
      ...inside.flatMap((one) =>
        Object.values(one.lengths)
          .filter((length) => length.given)
          .flatMap((length) => lengthIn("", length, size, plane.unit)),
      ),
      ...(laid === null ? [] : widthFigures(laid, size, plane.unit)),
      ...(written === null ? [] : toldFigures(written, size)),
    ],
  };
}

/**
 * A length inside a rectangle on a room that clears the squares under it: the picture's, or the
 * tutor's.
 */
function lengthIn(
  look: "" | "told",
  { length, box }: LaidLength,
  size: number,
  unit: string | null,
): Drawn[] {
  const at = middle(box);
  return [
    rect(look === "" ? "length-room" : "told-room", box.x, box.y, box.width, box.height, 4),
    words(look === "" ? "length" : "told", at.x, at.y, size, said(length, unit)),
  ];
}

/** The lengths of the rectangles inside the picture leaves blank, as the tutor shows them. */
export const insideShown = (laid: LaidWithin, size: number, unit: string | null): Drawn[] =>
  laid.inside.flatMap((one) =>
    Object.values(one.lengths)
      .filter((length) => !length.given)
      .flatMap((length) => lengthIn("told", length, size, unit)),
  );

/**
 * The numbers on the places of the sides, each place dashed while it is empty: the learner's, or
 * the tutor's in green. A learner's place is drawn as wide as its own number asks, so that a row of
 * longer numbers under the figure, which any side may take, widens none that holds a short one; the
 * tutor's as wide as any may be, over whatever the learner wrote there.
 */
export function measureFigures(
  measures: readonly LaidMeasure[],
  shorts: readonly (number | null)[],
  size: number,
  chosen: string | undefined,
  look: "learner" | "told",
): Drawn[] {
  return measures.flatMap(({ id, box }, i): Drawn[] => {
    const number = shorts[i] ?? null;
    const place =
      look === "told"
        ? "told-room"
        : `place-length${number === null ? "" : " written-in"}${id === chosen ? " chosen" : ""}`;
    const at = middle(box);
    const wide = number === null ? 0 : wordsWidth(String(number), size) + 2 * PAD;
    const drawn = look === "told" ? box : centred(at, Math.max(box.height, wide), box.height);
    return [
      rect(place, drawn.x, drawn.y, drawn.width, drawn.height, 6),
      ...(number === null
        ? []
        : [words(look === "told" ? "told" : "written", at.x, at.y, size, String(number))]),
    ];
  });
}

/** Whether the lengths of every rectangle inside stand within it. */
export const insideFits = (laid: LaidWithin): boolean =>
  laid.inside.every(({ box, lengths }) =>
    Object.values(lengths).every(
      ({ box: words }) =>
        words.x >= box.x &&
        words.x + words.width <= box.x + box.width &&
        words.y + words.height <= box.y + box.height,
    ),
  );

/** Whether every place of a number stands clear of the others. */
export const measuresApart = (measures: readonly LaidMeasure[]): boolean =>
  measures.every(({ box: a }, i) =>
    measures
      .slice(i + 1)
      .every(
        ({ box: b }) =>
          a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y,
      ),
  );

/**
 * The outer rectangle an option reckons with: the rectangle inside with the path at none, one or
 * both of its ends each way, the one end that at the right or at the bottom, as a child who adds
 * the path once draws it.
 */
export function outerOf(laid: LaidWithin, ends: Readonly<Record<Way, number>>): Box | null {
  const [bed] = laid.inside;
  if (laid.path === null || bed === undefined) return null;
  const { box } = bed;
  const strip = (name: Strip) => laid.path?.strips.find((one) => one.strip === name)?.box as Box;
  const [left, right] = [strip("left").width, strip("right").width];
  const [top, bottom] = [strip("top").height, strip("bottom").height];
  const { across, down } = ends;
  return {
    x: box.x - (across === 2 ? left : 0),
    y: box.y - (down === 2 ? top : 0),
    width: box.width + (across === 2 ? left : 0) + (across > 0 ? right : 0),
    height: box.height + (down === 2 ? top : 0) + (down > 0 ? bottom : 0),
  };
}
