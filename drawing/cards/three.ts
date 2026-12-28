// Where the panel of cards lays three circles that overlap, worked out from the scene and the width
// alone: the first on the left, the second on the right and the third under them, each two and all
// three sharing a part; in each part the room of its count, its "?" or its slot, and its cards, at
// a place of its own told in radii; each circle's label with its total in the corner beside it, the
// first two over the circles' shoulders, the third at their foot, and the part outside in the other
// corner there, so that the panel is no higher than the circles where the words are short; two
// circles so too, where nothing outside them asks a strip under them; the paths of the
// parts, for a part's shading; and the totals of some parts together, each a line of words and a
// number under the circles, of two circles as of three. Nothing here names the DOM.

import { partsOf } from "../../kinds/cards/circles.js";
import {
  type Card,
  type CircleId,
  type Circles,
  circleIds,
  type RegionId,
  regionIn,
  type Total,
  totalId,
} from "../../kinds/cards/scene.js";
import type { Box, Point } from "../frame.js";
import {
  CIRCLE_SIZES,
  type CircleLaid,
  type CircleSize,
  type CirclesLaid,
  centred,
  clear,
  headOf,
  inside,
  type LaidCircles,
  missLaid,
  missRoom,
  OVERLAP,
  type RegionLaid,
  round,
  TAG_ENDS,
  type TotalLaid,
  tagHeight,
  tagWidth,
  totalLaid,
  type Words,
  widestTag,
  widestWord,
} from "./circles.js";
import { type Device, LEADING, reckon, wrap } from "./picture.js";

/**
 * The sizes of three circles: on a phone smaller slots, counts and cards than two have, so that
 * the circles stand in a lesson's sheet; a card is still a finger's target, 24.
 */
export const THREE_SIZES: Readonly<Record<Device, CircleSize>> = {
  phone: {
    ...CIRCLE_SIZES.phone,
    slot: { width: 36, height: 28 },
    count: 16,
    item: 24,
    pitch: 26,
    margin: 2,
  },
  ipad: { ...CIRCLE_SIZES.ipad, margin: 2 },
};

/**
 * The sizes on an iPad of three circles over a row of options: a slot less, so that the circles are
 * smaller and the panel, its options in sight, stands in a lesson's sheet; a phone's do already.
 */
const OVER_OPTIONS: CircleSize = {
  ...THREE_SIZES.ipad,
  slot: { width: 42, height: 35 },
  count: 20,
};

/** The distance between two circles' centres, in radii: at it the least circles hold a slot in each part. */
const APART = 1.1;

/** The circles' centres from the middle of the three, in radii. */
const CENTRES: readonly Point[] = [
  { x: -APART / 2, y: -APART / (2 * Math.sqrt(3)) },
  { x: APART / 2, y: -APART / (2 * Math.sqrt(3)) },
  { x: 0, y: APART / Math.sqrt(3) },
];

/** A part inside a circle or more. */
type InCircles = Exclude<RegionId, "out">;

/** The middle of each part's room from the middle of the three, in radii: where the most room is round it. */
const ROOMS: Readonly<Partial<Record<InCircles, Point>>> = {
  "in-1": { x: -0.9, y: -0.6 },
  "in-1-2": { x: 0, y: -0.62 },
  "in-2": { x: 0.9, y: -0.6 },
  "in-1-3": { x: -0.6, y: 0.39 },
  "in-1-2-3": { x: 0, y: -0.05 },
  "in-2-3": { x: 0.6, y: 0.39 },
  "in-3": { x: 0, y: 1.1 },
};

/** Circles whose labels stand in the corners beside them: where they and their parts' rooms lie, in radii. */
interface Figure {
  readonly centres: readonly Point[];
  readonly rooms: Readonly<Partial<Record<InCircles, Point>>>;
  /** The least radius, however little their parts hold. */
  readonly least: number;
}

const THREE: Figure = { centres: CENTRES, rooms: ROOMS, least: 0 };

/** Two circles in a box with nothing outside them: as large as three with a slot in each part. */
const PAIR: Pick<Figure, "centres" | "rooms"> = {
  centres: [
    { x: -OVERLAP / 2, y: 0 },
    { x: OVERLAP / 2, y: 0 },
  ],
  rooms: { "in-1": { x: -1, y: 0 }, "in-1-2": { x: 0, y: 0 }, "in-2": { x: 1, y: 0 } },
};
const TWO: Readonly<Record<Device, Figure>> = {
  phone: { ...PAIR, least: 70 },
  ipad: { ...PAIR, least: 100 },
};

const partsIn = (figure: Figure) => Object.keys(figure.rooms) as readonly InCircles[];
const roomIn = (figure: Figure, at: InCircles) => figure.rooms[at] as Point;

/** The lines of one to so many cards a part lays, and their middle from the middle of the three. */
type Lines = readonly { readonly rows: readonly number[]; readonly at: Point }[];
const own = (one: Point, two: Point, three: Point, four: Point): Lines => [
  { rows: [1], at: one },
  { rows: [2], at: two },
  { rows: [2, 1], at: three },
  { rows: [2, 2], at: four },
];
const mirrored = (lines: Lines): Lines =>
  lines.map(({ rows, at }) => ({ rows, at: { x: -at.x, y: at.y } }));
const FIRST = own(
  { x: -0.92, y: -0.6 },
  { x: -0.96, y: -0.53 },
  { x: -0.89, y: -0.57 },
  { x: -0.89, y: -0.61 },
);
const FIRST_AND_THIRD: Lines = [
  { rows: [1], at: { x: -0.6, y: 0.38 } },
  { rows: [2], at: { x: -0.59, y: 0.42 } },
  { rows: [1, 2], at: { x: -0.57, y: 0.31 } },
];
const CARDS: Readonly<Record<InCircles, Lines>> = {
  "in-1": FIRST,
  "in-1-2": [
    { rows: [1], at: { x: 0, y: -0.66 } },
    { rows: [2], at: { x: 0, y: -0.57 } },
    { rows: [1, 2], at: { x: 0, y: -0.7 } },
  ],
  "in-2": mirrored(FIRST),
  "in-1-3": FIRST_AND_THIRD,
  "in-1-2-3": [
    { rows: [1], at: { x: 0, y: -0.04 } },
    { rows: [2], at: { x: 0, y: -0.08 } },
    { rows: [2, 1], at: { x: 0, y: 0.03 } },
  ],
  "in-2-3": mirrored(FIRST_AND_THIRD),
  "in-3": own({ x: 0, y: 1.11 }, { x: 0, y: 1.11 }, { x: 0, y: 1.14 }, { x: 0, y: 1.11 }),
};

const about = (middle: Point, width: number, height: number): Box => ({
  x: middle.x - width / 2,
  y: middle.y - height / 2,
  width,
  height,
});

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The boxes of cards in rows of so many, each row centred, about a middle. */
function inRows(rows: readonly number[], middle: Point, s: CircleSize): Box[] {
  const gap = s.pitch - s.item;
  const top = middle.y - (rows.length * s.pitch - gap) / 2;
  return rows.flatMap((n, row) =>
    Array.from({ length: n }, (_, i) => ({
      x: middle.x - (n * s.pitch - gap) / 2 + i * s.pitch,
      y: top + row * s.pitch,
      width: s.item,
      height: s.item,
    })),
  );
}

/** A point told in radii from the middle of the three, on the panel. */
const placed = (middle: Point, radius: number, at: Point): Point => ({
  x: middle.x + at.x * radius,
  y: middle.y + at.y * radius,
});

/** The boxes of a part's cards, within the part. */
function cardBoxes(
  at: InCircles,
  count: number,
  middle: Point,
  radius: number,
  s: CircleSize,
): Box[] {
  const lines = CARDS[at][count - 1];
  return lines === undefined ? [] : inRows(lines.rows, placed(middle, radius, lines.at), s);
}

type Laid = ReadonlyMap<RegionId, readonly Card[]>;

/** The least radius whose circles hold a slot in each part and the cards each has, up to the most. */
function leastRadius(figure: Figure, laid: Laid, most: number, s: CircleSize): number {
  const middle = { x: 0, y: 0 };
  for (let r = Math.max(figure.least, s.slot.width); r < most; r++) {
    const centres = figure.centres.map((c) => placed(middle, r, c));
    const fits = partsIn(figure).every((at) =>
      [
        about(placed(middle, r, roomIn(figure, at)), s.slot.width, s.slot.height),
        ...cardBoxes(at, laid.get(at)?.length ?? 0, middle, r, s),
      ].every((box) =>
        centres.every((c, i) =>
          regionIn[at][i] ? inside(box, c, r - s.margin) : clear(box, c, r + s.margin),
        ),
      ),
    );
    if (fits) return r;
  }
  return most;
}

const angle = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);
const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 0.01;

/** An arc of a circle between two points where it meets the others, and the circles it runs in. */
interface Arc {
  readonly from: Point;
  readonly to: Point;
  /** More than half the circle. */
  readonly large: boolean;
  /** Clockwise, as SVG's sweep of 1. */
  readonly clockwise: boolean;
}

/** The arcs that bound the part inside the circles named and no other, end to end. */
function boundary(
  within: readonly boolean[],
  centres: readonly Point[],
  radius: number,
): readonly Arc[] {
  const arcs = centres.flatMap((c, i): Arc[] => {
    const meets = centres.flatMap((other, j): number[] => {
      if (j === i) return [];
      const half = Math.acos(Math.hypot(other.x - c.x, other.y - c.y) / (2 * radius));
      const towards = angle(c, other);
      return [towards - half, towards + half].map((a) => (a + 4 * Math.PI) % (2 * Math.PI));
    });
    meets.sort((a, b) => a - b);
    return meets.flatMap((start, k): Arc[] => {
      const next = meets[k + 1] ?? (meets[0] as number) + 2 * Math.PI;
      const on = (a: number) => ({
        x: c.x + radius * Math.cos(a),
        y: c.y + radius * Math.sin(a),
      });
      const halfway = on((start + next) / 2);
      // An arc bounds the part where it runs in the part's other circles and in no more.
      const bounds = centres.every(
        (o, j) => j === i || within[j] === Math.hypot(halfway.x - o.x, halfway.y - o.y) < radius,
      );
      if (!bounds) return [];
      return [{ from: on(start), to: on(next), large: next - start > Math.PI, clockwise: true }];
    });
  });
  const [first, ...rest] = arcs;
  if (first === undefined) return [];
  const chain = [first];
  while (rest.length > 0) {
    const end = (chain.at(-1) as Arc).to;
    const i = rest.findIndex((arc) => near(arc.from, end) || near(arc.to, end));
    if (i === -1) break;
    const [arc] = rest.splice(i, 1) as [Arc];
    chain.push(
      near(arc.from, end) ? arc : { ...arc, from: arc.to, to: arc.from, clockwise: false },
    );
  }
  return chain;
}

/** The arc path of a part of the circles: the part outside is the box less what the circles cover. */
export function threePath(
  at: RegionId,
  centres: readonly Point[],
  radius: number,
  outside: Box | null,
): string {
  const arcs = boundary(regionIn[at], centres, radius);
  const [first] = arcs;
  const pt = (p: Point) => `${p.x} ${p.y}`;
  const shape =
    first === undefined
      ? ""
      : `M ${pt(first.from)} ${arcs
          .map(
            (a) => `A ${radius} ${radius} 0 ${a.large ? 1 : 0} ${a.clockwise ? 1 : 0} ${pt(a.to)}`,
          )
          .join(" ")} Z`;
  if (at !== "out" || outside === null) return shape;
  const o = outside;
  return `M ${o.x} ${o.y} H ${o.x + o.width} V ${o.y + o.height} H ${o.x} Z ${shape}`;
}

/** Between a circle's total and what stands by it: its words before it, the count outside under it. */
const NEAR = 4;

/** The width of a digit of a total, in its type: no other character stands there. */
const DIGIT = 0.68;

/** A circle's words and its total in a corner: how wide and high they are, each line and the total. */
interface Corner {
  readonly words: readonly string[];
  readonly width: number;
  readonly height: number;
  /** Its total: under its words, or after them on their last line; none where it has none. */
  readonly total: "under" | "after" | null;
}

/** How a corner stands: at the left edge or the right one, or against the circle where it has the room. */
interface Stood {
  readonly x: number;
  readonly by: "start" | "end";
}

type MissRoom = ReturnType<typeof missRoom>;

/** The width of a total written after its circle's words: the number, no more. */
const afterWidth = (total: Total | undefined, s: CircleSize) =>
  String(total ?? "").length * DIGIT * s.count;

/** The boxes of a corner's lines, of its total and of the count outside, from its top left corner. */
function cornerBoxes(
  corner: Corner,
  at: Point,
  by: "start" | "end",
  type: number,
  s: CircleSize,
  after: number,
  outside: MissRoom,
) {
  const line = type * LEADING;
  const left = (width: number) => (by === "start" ? at.x : at.x + corner.width - width);
  // The words before a total end at it: a line is reckoned wider than it is written.
  const widest = Math.max(...corner.words.map((text) => reckon(text) * type));
  const ended = corner.total === "after" ? left(widest + NEAR + after) + widest : null;
  const lines = corner.words.map((text, i) => {
    const width = reckon(text) * type;
    return {
      x: ended === null ? left(width) : ended - width,
      y: at.y + i * line,
      width,
      height: line,
    };
  });
  const foot = at.y + corner.words.length * line;
  const total =
    ended === null
      ? { x: left(s.slot.width), y: foot + (corner.words.length > 0 ? 2 : 0), ...s.slot }
      : { x: ended + NEAR, y: foot - line, width: after, height: line };
  const miss =
    outside === null
      ? null
      : {
          x: left(outside.width),
          y: total.y + total.height + NEAR,
          width: outside.width,
          height: outside.height,
        };
  return { lines, total, miss };
}

/**
 * Whether two circles stand as three do, their labels in the corners beside them: in a box, their
 * parts told by counts alone, and nothing told, laid, asked, filled or supposed outside them, which
 * would ask a strip under them.
 */
export const isTight = (circles: Circles, laid: Laid): boolean =>
  circles.sets.length === 2 &&
  circles.outside !== null &&
  circles.suppose.length === 0 &&
  laid.size === 0 &&
  !circles.regions.has("out") &&
  circles.fill?.at.includes("out") !== true;

/**
 * Three circles, or two that stand as they do, laid at the top of a section at x, y, within a
 * width: the box round them where the scene names one, its label and total on a line of their own
 * at its top; each circle's label and its total in a corner, and there how many are outside it,
 * clear of the circles, in as many lines as leave the panel lowest and in a smaller type where that
 * saves a line, a tag of a break taking the total's place and covering no part's count and no card;
 * the circles, as small as a slot in each part and its cards let them be, the slot less where a row
 * of options stands under them; the part outside in the corner under the last circle; and each
 * part's room.
 */
export function layThree(
  circles: Circles,
  laid: Laid,
  at: Point,
  width: number,
  on: Device,
  overOptions: boolean,
): CirclesLaid {
  const s = overOptions && on === "ipad" ? OVER_OPTIONS : THREE_SIZES[on];
  const figure = circles.sets.length === 3 ? THREE : TWO[on];
  const most = s.label;
  let best = layTyped(figure, circles, laid, at, width, s, most);
  // A label a little too wide for its corner would push the circles apart from it by a line.
  for (const label of [most - 1, most - 2]) {
    const next = layTyped(figure, circles, laid, at, width, s, label);
    if (best.box.height - next.box.height >= label) best = next;
  }
  return best;
}

/** The circles laid with the labels no larger than a type. */
function layTyped(
  figure: Figure,
  circles: Circles,
  laid: Laid,
  at: Point,
  width: number,
  s: CircleSize,
  most: number,
): CirclesLaid {
  const boxed = circles.outside !== null;
  const pad = boxed ? s.pad : 0;
  const inner = width - 2 * pad;
  const [left, right] = [at.x + pad, at.x + pad + inner];
  const [first, second] = figure.centres as [Point, Point];
  const across = second.x - first.x;
  const radius = leastRadius(figure, laid, Math.floor(inner / (2 + across)), s);
  const fills = new Set(circles.fill?.at ?? []);
  const head = headOf(circles, { x: left, y: at.y + pad }, inner, s);
  const top = at.y + pad + (head === null ? 0 : head.height + s.gap);
  const half = inner / 2 - s.gap / 2;
  // A word too wide for its half is written in a smaller type, alike for all.
  const widest = widestWord(circles.sets.map((set) => set.label));
  const type = Math.min(most, Math.max(10, Math.floor((half / widest) * 2) / 2));
  const middleX = at.x + width / 2;
  /** The circles where their middle stands so far down. */
  const centresAt = (y: number) => figure.centres.map((c) => placed({ x: middleX, y }, radius, c));
  const free = (boxes: readonly Box[], centres: readonly Point[]) =>
    boxes.every((b) => centres.every((c) => clear(b, c, radius + s.margin)));

  // The width a tag of a break asks over a circle's total; none where no way can break it.
  const widestBreak = circles.suppose.length > 0 ? tagWidth(widestTag(circles), s.label) : 0;
  const tagOf = (i: number) => (typeof circles.sets[i]?.total === "number" ? widestBreak : 0);
  const outsideRoom = missRoom(circles, half, s);
  // Where a corner has a third line to hold, the count outside, and in two circles, whose panel is
  // to be low, a total told stands after its words where the line has the room and no tag of a
  // break comes there.
  const afterWords = widestBreak === 0 && (outsideRoom !== null || circles.sets.length === 2);
  const after = circles.sets.map(({ total }) => afterWidth(total ?? undefined, s));
  // The corners of a circle: its words in one line or more, each a way of its own.
  const corners = (i: number): readonly Corner[] => {
    const { label, total } = circles.sets[i] as Circles["sets"][number];
    const slot = total !== null || fills.has(circleIds[i] as string);
    const whole = reckon(label) * type;
    const beside = (after[i] as number) + NEAR;
    const ways = new Map<string, Corner>();
    for (const parts of [1, 2, 3, 4]) {
      const room = Math.min(half, Math.max(widest * type + 1, (whole / parts) * 1.2 + 1));
      const words = wrap(label, room, type).map((w) => w.trim());
      const widths = words.map((w) => reckon(w) * type);
      const ended = Math.max(...widths) + beside;
      const told = !slot
        ? null
        : afterWords && typeof total === "number" && ended <= half
          ? "after"
          : "under";
      ways.set(words.join("\n"), {
        words,
        width: Math.max(
          ...widths,
          told === "after" ? ended : told === "under" ? s.slot.width : 0,
          outsideRoom?.width ?? 0,
        ),
        height:
          words.length * type * LEADING +
          (told === "under" ? 2 + s.slot.height : 0) +
          (outsideRoom === null ? 0 : NEAR + outsideRoom.height),
        total: told,
      });
    }
    return [...ways.values()];
  };
  const stood = (i: number, corner: Corner): Stood => {
    const centre = centresAt(0)[i] as Point;
    const wide = Math.max(corner.width, tagOf(i));
    if (i === 1) {
      const beside = centre.x + radius + s.gap;
      return beside + wide <= right
        ? { x: beside, by: "start" }
        : { x: right - corner.width, by: "end" };
    }
    const beside = centre.x - radius - s.gap;
    return beside - wide >= left
      ? { x: beside - corner.width, by: "end" }
      : { x: left, by: "start" };
  };
  const laidOut = (i: number, corner: Corner, stand: Stood, y: number) =>
    cornerBoxes(corner, { x: stand.x, y }, stand.by, type, s, after[i] as number, outsideRoom);
  const boxesOf = (i: number, corner: Corner, stand: Stood, y: number) => {
    const { lines, total, miss } = laidOut(i, corner, stand, y);
    return [...lines, ...(corner.total === null ? [] : [total]), ...(miss === null ? [] : [miss])];
  };
  const roomAt = (id: InCircles, middle: Point) =>
    about(placed(middle, radius, roomIn(figure, id)), s.slot.width, s.slot.height);
  /** Whether the tag of a circle's break in a corner covers no part's count and no card, the middle so far down. */
  const legible = (i: number, corner: Corner, stand: Stood, y: number, down: number) => {
    if (tagOf(i) === 0) return true;
    const { total } = laidOut(i, corner, stand, y);
    const wide = Math.min(tagOf(i), half);
    const high = tagHeight(s.label);
    const x = stand.by === "start" ? stand.x : stand.x + corner.width - wide;
    const over = { x, y: total.y + (total.height - high) / 2, width: wide, height: high };
    const middle = { x: middleX, y: down };
    return partsIn(figure).every((id) =>
      [roomAt(id, middle), ...cardBoxes(id, laid.get(id)?.length ?? 0, middle, radius, s)].every(
        (held) => !overlaps(over, held),
      ),
    );
  };

  // The middle of the circles as high as the first two corners let it be.
  const highest = top - first.y * radius + radius;
  const upper = [0, 1].map((i) => {
    const ways = corners(i).map((corner) => {
      const stand = stood(i, corner);
      const boxes = boxesOf(i, corner, stand, top);
      let y = highest;
      while (!free(boxes, centresAt(y)) || !legible(i, corner, stand, top, y)) y += 1;
      return { corner, stand, y };
    });
    return ways.reduce((best, way) => (way.y < best.y ? way : best), ways[0] as (typeof ways)[0]);
  });
  let down = Math.max(...upper.map((way) => way.y));
  while (upper.some(({ corner, stand }, i) => !legible(i, corner, stand, top, down))) down += 1;
  const middle = { x: middleX, y: down };
  const centres = centresAt(middle.y);
  const lowest = centres.at(-1) as Point;
  const foot = lowest.y + radius;
  // The third corner, and the part outside, at the circles' foot, lower where they need be.
  const lowered = (fits: (y: number) => boolean, height: number) => {
    let y = foot - height;
    while (!fits(y)) y += 1;
    return y;
  };
  const lower = (circles.sets.length === 3 ? corners(2) : []).map((corner) => {
    const stand = stood(2, corner);
    const fits = (y: number) =>
      free(boxesOf(2, corner, stand, y), centres) && legible(2, corner, stand, y, middle.y);
    return { corner, stand, y: lowered(fits, corner.height) };
  });
  const third = lower.reduce<(typeof lower)[0] | undefined>(
    (best, way) =>
      best !== undefined && best.y + best.corner.height <= way.y + way.corner.height ? best : way,
    undefined,
  );
  const outCards = laid.get("out") ?? [];
  const rows = Array.from({ length: Math.ceil(outCards.length / 2) }, (_, i) =>
    Math.min(2, outCards.length - 2 * i),
  );
  const outWidth = Math.max(s.slot.width, rows.length > 0 ? 2 * s.pitch : 0);
  const outHeight = Math.max(s.slot.height, rows.length * s.pitch);
  const outX = Math.min(
    right - outWidth,
    // In the middle of the room between the last circle and the edge, where it has the room.
    (lowest.x + radius + right - outWidth) / 2,
  );
  const outAt = (y: number): Box => ({ x: outX, y, width: outWidth, height: outHeight });
  const outBox = boxed
    ? outAt(lowered((y) => free([outAt(y)], centres), outHeight))
    : { x: right, y: foot, width: 0, height: 0 };
  const bottom =
    Math.max(
      foot,
      third === undefined ? foot : third.y + third.corner.height,
      boxed ? outBox.y + outBox.height : foot,
    ) + pad;
  const box = { x: at.x, y: at.y, width, height: bottom - at.y };

  const ways = [
    ...upper.map((way) => ({ ...way, y: top })),
    ...(third === undefined ? [] : [third]),
  ];
  const laidCircles = circles.sets.map((set, i): CircleLaid => {
    const { corner, stand, y } = ways[i] as (typeof ways)[number];
    const { lines, total, miss } = laidOut(i, corner, stand, y);
    const ends = corner.total === "after" ? "end" : stand.by;
    const edge = stand.by === "start" ? stand.x : stand.x + corner.width;
    const bound = i === 1 ? [middleX + s.gap / 2, right] : [left, middleX - s.gap / 2];
    return {
      id: circleIds[i] as CircleId,
      centre: centres[i] as Point,
      radius,
      label: corner.words.map((text, k) => ({
        look: "circles-label",
        text,
        x: (lines[k] as Box).x + (ends === "start" ? 0 : (lines[k] as Box).width),
        y: (lines[k] as Box).y + (type * LEADING) / 2,
        size: type,
        anchor: ends,
      })),
      total: totalLaid(set.total, fills.has(circleIds[i] as string), total),
      miss:
        outsideRoom === null || miss === null
          ? null
          : missLaid(i, miss, outsideRoom, [...lines, total]),
      tag: {
        from: stand.by === "start" ? stand.x : (bound[0] as number),
        to: stand.by === "start" ? (bound[1] as number) : edge,
        by: stand.by,
      },
    };
  });
  const regions = partsOf(circles).map((id): RegionLaid => {
    const cards = laid.get(id) ?? [];
    const room = id === "out" ? outBox : roomAt(id, middle);
    const boxes =
      id === "out"
        ? inRows(rows, { x: outBox.x + outBox.width / 2, y: outBox.y + outBox.height / 2 }, s)
        : cardBoxes(id, cards.length, middle, radius, s);
    return {
      id,
      box: id === "out" || boxes.length === 0 ? room : round(boxes),
      path: threePath(id, centres, radius, boxed ? box : null),
      cards: cards.map((card, i) => ({ id: card.id, box: boxes[i] as Box })),
      written:
        cards.length > 0
          ? null
          : totalLaid(
              circles.regions.get(id) ?? null,
              fills.has(id),
              centred(room, s.slot.width, s.slot.height),
            ),
    };
  });
  return {
    box,
    outside: boxed
      ? {
          box,
          label: head?.label ?? [],
          total: head?.total ?? null,
          at: head?.at ?? { x: left, y: at.y + pad, ...s.slot },
        }
      : null,
    circles: laidCircles as unknown as LaidCircles,
    regions,
    size: s,
    shaped: true,
  };
}

/** The part of the circles a point lies in, by the circles round it; none off the panel of them. */
export function regionAt(c: CirclesLaid, p: Point): RegionId | null {
  const at = c.regions.find(({ id }) =>
    c.circles.every(
      ({ centre, radius }, i) =>
        regionIn[id][i] === Math.hypot(p.x - centre.x, p.y - centre.y) <= radius,
    ),
  );
  const box = c.box;
  const on = p.x >= box.x && p.x <= box.x + box.width && p.y >= box.y && p.y <= box.y + box.height;
  return on ? (at?.id ?? null) : null;
}

/** A total of some parts together where it lies: its words, then its number or its "?". */
export interface PartsTotalLaid {
  readonly id: string;
  readonly box: Box;
  readonly label: readonly Words[];
  readonly total: TotalLaid;
}

/** The sizes of a total of parts: its type, its pads, its least height and the gap between two. */
const TOTAL_SIZES: Readonly<
  Record<
    Device,
    { readonly type: number; readonly pad: number; readonly high: number; readonly gap: number }
  >
> = {
  phone: { type: 12.5, pad: 6, high: 20, gap: 2 },
  ipad: { type: 15, pad: 10, high: 28, gap: 4 },
};

/** The type of a total's number, beside its words' type. */
const COUNT = 1.1;

/** The type a total of parts writes its number in. */
export const totalSize = (on: Device): number => TOTAL_SIZES[on].type * COUNT;

/**
 * The totals of some parts together, in centred lines within a width, each its words and its number
 * after them, the words in as many lines as they need; where each has a line of its own, the
 * numbers stand under one another; a fork's leaves the number the room of the tag of a break. How
 * high they are, and each where it lies from y.
 */
export function layTotals(
  circles: Circles,
  x: number,
  y: number,
  width: number,
  on: Device,
): { readonly totals: readonly PartsTotalLaid[]; readonly height: number } {
  const t = TOTAL_SIZES[on];
  const line = t.type * LEADING;
  const most = [...circles.sets, circles.outside].reduce(
    (sum, set) => sum + (typeof set?.total === "number" ? set.total : 0),
    0,
  );
  const chips = circles.totals.map((one) => {
    const breaks = circles.suppose.length > 0 && typeof one.total === "number";
    // Over a "?" the tutor's answer writes its number, which the circles' totals together bound.
    const answer = one.total === "?" ? reckon(most >= 1000 ? "0000" : "000") : 0;
    const number = Math.max(
      reckon(String(one.total)) * t.type * COUNT,
      answer * t.type * COUNT + (answer > 0 ? 4 : 0),
      breaks ? tagWidth(widestTag(circles), t.type) - 2 * t.pad : 14,
    );
    const words = wrap(one.label, width - number - 3 * t.pad, t.type).map((w) => w.trim());
    const across = Math.max(...words.map((w) => reckon(w) * t.type));
    const height = Math.max(t.high, breaks ? tagHeight(t.type) : 0, words.length * line + 4);
    return { one, words, across, number, height, width: across + number + 3 * t.pad };
  });
  let rows: (typeof chips)[] = [];
  let used = Number.POSITIVE_INFINITY;
  for (const chip of chips) {
    const last = rows.at(-1);
    if (last !== undefined && used + t.gap + chip.width <= width) {
      last.push(chip);
      used += t.gap + chip.width;
    } else {
      rows.push([chip]);
      used = chip.width;
    }
  }
  if (rows.every((row) => row.length === 1)) {
    const across = Math.max(0, ...chips.map((chip) => chip.across));
    const number = Math.max(0, ...chips.map((chip) => chip.number));
    const wide = across + number + 3 * t.pad;
    if (wide <= width) rows = chips.map((chip) => [{ ...chip, across, number, width: wide }]);
  }
  let top = y;
  const totals = rows.flatMap((row) => {
    const high = Math.max(...row.map((chip) => chip.height));
    const across = row.reduce((sum, chip) => sum + chip.width, 0) + t.gap * (row.length - 1);
    let from = x + (width - across) / 2;
    const laid = row.map((chip): PartsTotalLaid => {
      const box = { x: from, y: top, width: chip.width, height: high };
      from += chip.width + t.gap;
      return {
        id: totalId(circles.totals.indexOf(chip.one)),
        box,
        label: chip.words.map((text, i) => ({
          look: "total-words",
          text,
          // The words end at their number: a line is reckoned wider than it is written.
          x: box.x + t.pad + chip.across,
          y: top + high / 2 + (i - (chip.words.length - 1) / 2) * line,
          size: t.type,
          anchor: "end" as const,
        })),
        total: {
          box: { x: box.x + 2 * t.pad + chip.across, y: top, width: chip.number, height: high },
          shows: chip.one.total,
          slot: false,
        },
      };
    });
    top += high + t.gap;
    return laid;
  });
  return { totals, height: Math.max(0, top - t.gap - y) };
}

/** The pill of the number the tutor's answer writes over a total's "?", as wide as the number. */
export function totalPill(laid: PartsTotalLaid, n: number, on: Device): Box {
  const width = Math.max(24, reckon(String(n)) * totalSize(on) + 8);
  return { ...laid.total.box, x: laid.total.box.x - 4, width };
}

/** The tag of a total of parts a supposition breaks, over its number: what the parts hold. */
export function totalTag(
  laid: PartsTotalLaid,
  says: string,
  on: Device,
): { readonly box: Box; readonly text: Words } {
  const { type, pad } = TOTAL_SIZES[on];
  const at = laid.total.box;
  const x = at.x - pad / 2;
  const room = laid.box.x + laid.box.width - x;
  const size = Math.min(type, (room - TAG_ENDS) / reckon(says));
  const width = tagWidth(says, size);
  const height = tagHeight(type);
  const box = {
    x,
    y: at.y + (at.height - height) / 2,
    width,
    height,
  };
  return {
    box,
    text: {
      look: "broken-words",
      text: says,
      x: box.x + width / 2,
      y: box.y + height / 2,
      size,
      anchor: "middle",
    },
  };
}
