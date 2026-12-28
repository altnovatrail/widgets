// Where the panel of cards lays two circles that overlap, worked out from the scene and the width
// alone: the box round them with its label and total, each circle's label and its total over it,
// the two circles, and in each part the room of its cards, its count, its "?" or its slot to fill —
// a rectangle within the part, inside the circles it lies in and clear of the other, found from
// the circles' geometry —; the part outside a strip under the circles inside the box; and the box
// of numbers to fill with, a line of pills under them; and where a total a supposition breaks says
// what its parts hold. The paths of the parts are the circles' arcs, for a part's shading. What
// three circles share with two is here too, and their own layout in three.ts. Nothing here names
// the DOM.

import { partsOf } from "../../kinds/cards/circles.js";
import {
  type Card,
  type CircleId,
  type Circles,
  circleIds,
  missId,
  numberId,
  type RegionId,
  regionIn,
  type Total,
} from "../../kinds/cards/scene.js";
import type { Box, Point } from "../frame.js";
import { type Device, LEADING, reckon, wordsOf, wrap } from "./picture.js";

/** The sizes of circles and what they hold, in CSS px, on one device. */
export interface CircleSize {
  /** The most a circle's radius is, on a panel wide enough, however many cards a part holds. */
  readonly radius: number;
  /** A card in a part, square, and from one card's edge to the next. */
  readonly item: number;
  readonly pitch: number;
  /** A slot to fill, a total's box, a "?" written in a part. */
  readonly slot: { readonly width: number; readonly height: number };
  /** The type of a label, a count and a slot's number. */
  readonly label: number;
  readonly count: number;
  /** Round the circles inside the box, and from a circle's edge to what a part holds. */
  readonly pad: number;
  readonly margin: number;
  /** Between a label, its total and the circles. */
  readonly gap: number;
  /** The count outside a circle, its words and its number: its type and its height. */
  readonly miss: { readonly type: number; readonly height: number };
  /** A pill of the box of numbers: its least width, its height and the gap between two. */
  readonly pill: { readonly least: number; readonly height: number; readonly gap: number };
}

/**
 * On a phone, cards of 28 on a pitch of 30, so a part of a circle on a phone's sheet of 306 lays
 * two columns of three; slots of 40 by 32; pills of the box as a phone's options, 44 by 36. On an
 * iPad cards of 44 on 48, slots of 52 by 44 and pills of 48 by 48.
 */
export const CIRCLE_SIZES: Readonly<Record<Device, CircleSize>> = {
  phone: {
    radius: 110,
    item: 28,
    pitch: 30,
    slot: { width: 40, height: 32 },
    label: 14,
    count: 18,
    pad: 8,
    margin: 3,
    gap: 6,
    miss: { type: 13, height: 26 },
    pill: { least: 44, height: 36, gap: 4 },
  },
  ipad: {
    radius: 180,
    item: 44,
    pitch: 48,
    slot: { width: 52, height: 44 },
    label: 17,
    count: 24,
    pad: 14,
    margin: 4,
    gap: 8,
    miss: { type: 16, height: 32 },
    pill: { least: 48, height: 48, gap: 8 },
  },
};

/** The distance between the circles' centres, in radii: the middle a little wider than a part. */
export const OVERLAP = 0.85;

/** A line of words at its middle height. */
export interface Words {
  readonly look: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly anchor: "middle" | "start" | "end";
}

/** A total's box, or a slot's: given, asked, or empty to fill. */
export interface TotalLaid {
  readonly box: Box;
  /** The number written, "?" asked, or null for an empty slot. */
  readonly shows: number | "?" | null;
  /** A slot a tap fills, its "?" shown until a number is written there. */
  readonly slot: boolean;
}

/** The count outside a circle where it lies, by its words and its number, and what a tap writes it by. */
export interface MissLaid {
  readonly id: string;
  readonly box: Box;
  /** The type its words are written in. */
  readonly size: number;
  /** The circle's name, its total and the count together, clear of the circles. */
  readonly touch: Box;
}

export interface CircleLaid {
  readonly id: string;
  readonly centre: Point;
  readonly radius: number;
  readonly label: readonly Words[];
  readonly total: TotalLaid | null;
  /** The count outside it, that a tap on its name writes; none where no tap does. */
  readonly miss: MissLaid | null;
  /**
   * Where the tag of its total broken stands along the line, of three circles alone: from the left
   * bound to the right one, against the edge the label starts from.
   */
  readonly tag?: { readonly from: number; readonly to: number; readonly by: "start" | "end" };
}

export interface RegionLaid {
  readonly id: RegionId;
  /** The room of the part: its count or its slot, centred in it, or its cards' lines. */
  readonly box: Box;
  /** Its shape, for its shading: arcs of the circles, the box's edge for the part outside. */
  readonly path: string;
  /** Each card it holds, where it lies, in the scene's order. */
  readonly cards: readonly { readonly id: string; readonly box: Box }[];
  /** The count or "?" written in it, or its slot; none where it holds cards or nothing. */
  readonly written: TotalLaid | null;
}

/** The circles where they lie, two or three. */
export type LaidCircles = readonly [CircleLaid, CircleLaid, ...CircleLaid[]];

/** The box round the circles, its label and its total. */
export interface OutsideLaid {
  readonly box: Box;
  readonly label: readonly Words[];
  /** Its total beside its label; none where the scene gives none or the label says it already. */
  readonly total: TotalLaid | null;
  /** Where its total stands, or would: after its label, on the label's line. */
  readonly at: Box;
}

export interface CirclesLaid {
  /** The whole section: the box round the circles, or the circles and their labels. */
  readonly box: Box;
  /** The box round the circles, its label and its total; none where the scene names none. */
  readonly outside: OutsideLaid | null;
  readonly circles: LaidCircles;
  readonly regions: readonly RegionLaid[];
  readonly size: CircleSize;
  /** A tap finds a part by its shape and not by its room: the circles labelled in their corners. */
  readonly shaped: boolean;
}

/** Whether a box lies in a circle, every corner of it. */
export const inside = (b: Box, c: Point, r: number): boolean =>
  [
    [b.x, b.y],
    [b.x + b.width, b.y],
    [b.x, b.y + b.height],
    [b.x + b.width, b.y + b.height],
  ].every(([x, y]) => Math.hypot((x as number) - c.x, (y as number) - c.y) <= r);

/** Whether a box lies clear of a circle. */
export const clear = (b: Box, c: Point, r: number): boolean => {
  const x = Math.min(Math.max(c.x, b.x), b.x + b.width);
  const y = Math.min(Math.max(c.y, b.y), b.y + b.height);
  return Math.hypot(x - c.x, y - c.y) >= r;
};

/** A part inside a circle of two. */
export type InTwo = "in-1" | "in-1-2" | "in-2";

/**
 * The box of a part of a circle at a width and height, centred on the circles' line: inside each
 * circle the part lies in, by the margin, and clear of the other, as near the middle of the part
 * as it fits — the middle centred, a circle's own part as close to the middle as it can —; null
 * where none fits.
 */
export function regionBox(
  at: InTwo,
  centres: readonly [Point, Point],
  radius: number,
  margin: number,
  width: number,
  height: number,
): Box | null {
  const [a, b] = centres;
  const [inA, inB] = regionIn[at];
  const y = a.y - height / 2;
  const fits = (x: number) => {
    const box = { x, y, width, height };
    return (
      (inA ? inside(box, a, radius - margin) : clear(box, a, radius + margin)) &&
      (inB ? inside(box, b, radius - margin) : clear(box, b, radius + margin))
    );
  };
  if (at === "in-1-2") {
    const x = (a.x + b.x) / 2 - width / 2;
    return fits(x) ? { x, y, width, height } : null;
  }
  // From the middle outward, a pixel at a time: the first that fits is nearest the middle.
  const near = at === "in-1" ? b.x - radius - margin - width : a.x + radius + margin;
  const step = at === "in-1" ? -1 : 1;
  for (let i = 0; i <= 2 * radius; i++) {
    const x = near + step * i;
    if (fits(x)) return { x, y, width, height };
  }
  return null;
}

/** The arc path of a part: a circle's own part, the middle, or the box less both circles. */
export function regionPath(
  at: InTwo | "out",
  centres: readonly [Point, Point],
  radius: number,
  outside: Box | null,
): string {
  const [a, b] = centres;
  const half = (b.x - a.x) / 2;
  const rise = Math.sqrt(Math.max(radius * radius - half * half, 0));
  const top = { x: a.x + half, y: a.y - rise };
  const bottom = { x: a.x + half, y: a.y + rise };
  const r = radius;
  const pt = (p: Point) => `${p.x} ${p.y}`;
  // The big arc of a circle from the top meeting point to the bottom one, round its outer side.
  const outer = (sweep: 0 | 1) => `A ${r} ${r} 0 1 ${sweep} ${pt(bottom)}`;
  const inner = (sweep: 0 | 1, to: Point) => `A ${r} ${r} 0 0 ${sweep} ${pt(to)}`;
  switch (at) {
    case "in-1":
      return `M ${pt(top)} ${outer(0)} ${inner(1, top)} Z`;
    case "in-2":
      return `M ${pt(top)} ${outer(1)} ${inner(0, top)} Z`;
    case "in-1-2":
      return `M ${pt(top)} ${inner(1, bottom)} ${inner(1, top)} Z`;
    case "out": {
      const o = outside as Box;
      const box = `M ${o.x} ${o.y} H ${o.x + o.width} V ${o.y + o.height} H ${o.x} Z`;
      return `${box} M ${pt(top)} ${outer(0)} A ${r} ${r} 0 1 0 ${pt(top)} Z`;
    }
  }
}

/** The cards of a part in lines of two, or one where the part holds one, centred in its box. */
function cardsIn(cards: readonly Card[], room: Box, s: CircleSize) {
  const cols = cards.length === 1 ? 1 : 2;
  const rows = Math.ceil(cards.length / cols);
  const gap = s.pitch - s.item;
  const top = room.y + (room.height - (rows * s.pitch - gap)) / 2;
  return cards.map((card, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, cards.length - row * cols);
    const left = room.x + (room.width - (inRow * s.pitch - gap)) / 2;
    return {
      id: card.id,
      box: {
        x: left + (i % cols) * s.pitch,
        y: top + row * s.pitch,
        width: s.item,
        height: s.item,
      },
    };
  });
}

/**
 * The room of a part of a circle: two cards wide, and as many lines of them high as the fullest
 * part of the circles holds, two at least, for a tap and a mark on a part that holds a count.
 */
function roomOf(laid: ReadonlyMap<RegionId, readonly Card[]>, s: CircleSize) {
  const held = [...laid].map(([at, cards]) => (at === "out" ? 0 : cards.length));
  return { width: 2 * s.pitch, height: Math.max(2, Math.ceil(Math.max(0, ...held) / 2)) * s.pitch };
}

/** The least radius whose circles hold that room in each part, so the panel is no higher than it need be. */
function leastRadius(room: { readonly width: number; readonly height: number }, s: CircleSize) {
  for (let r = s.pitch; r < s.radius; r++) {
    const centres = [
      { x: 0, y: 0 },
      { x: OVERLAP * r, y: 0 },
    ] as const;
    const holds = (at: InTwo) =>
      regionBox(at, centres, r, s.margin, room.width, room.height) !== null;
    if (holds("in-1") && holds("in-1-2")) return r;
  }
  return s.radius;
}

/** A box of a width and a height in the middle of a room. */
export const centred = (room: Box, width: number, height: number): Box => ({
  x: room.x + (room.width - width) / 2,
  y: room.y + (room.height - height) / 2,
  width,
  height,
});

/**
 * Whether a label says a total already, as "18 children" the 18: a number of its own in it, never
 * the digits of a longer one.
 */
export const says = (label: string | null, total: Total): boolean =>
  typeof total === "number" && label?.match(/\d+/g)?.includes(String(total)) === true;

/** The least a circle's label shrinks to for its longest word to stand whole over its half. */
const LEAST_LABEL = 10;

/** The room of a tag's rounded ends beside its words. */
export const TAG_ENDS = 16;

/** The width of a tag of a type's size, its words inside its rounded ends. */
export const tagWidth = (words: string, size: number) => reckon(words) * size + TAG_ENDS;

/** The height of a tag of a type's size. */
export const tagHeight = (size: number) => Math.max(size * LEADING + 8, 24);

/**
 * The widest a tag of a broken total is in the panel's languages: three digits on each side, or
 * four where a total told or the counts supposed together have them.
 */
export function widestTag(circles: Circles): string {
  const totals = [...circles.sets, ...circles.totals, circles.outside].map((t) => t?.total ?? 0);
  const supposed = circles.suppose.map((way) => Object.values(way).reduce((sum, n) => sum + n, 0));
  const four = [...totals, ...supposed].some((n) => typeof n === "number" && n >= 1000);
  return four ? "0000, а не 0000" : "000, а не 000";
}

/** The type of a count in a slot, which three digits fill: smaller where it has more. */
export const countSize = (count: number | "?", size: number): number =>
  Math.min(size, (size * 3) / String(count).length);

/** The widest word of the labels, as wide as reckoned at a size of 1. */
export const widestWord = (labels: readonly string[]) =>
  Math.max(...labels.flatMap((label) => wordsOf(label).map(reckon)));

/** The box round boxes. */
export function round(boxes: readonly Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
  };
}

/** What the count outside a circle says: its words, then the number written, or a "?" before a tap. */
export const missWords = (words: string, n: number | "?"): string => `${words}: ${n}`;

/**
 * How wide and high the count outside a circle stands, no wider than a room, in the type that
 * takes: the box's total in it, the most it can be, so that it keeps its place once written; none
 * where no tap writes one.
 */
export function missRoom(
  circles: Circles,
  room: number,
  s: CircleSize,
): { readonly width: number; readonly height: number; readonly size: number } | null {
  if (circles.miss === null) return null;
  const all = circles.outside?.total ?? "?";
  const widest = Math.max(
    ...[all, "?" as const].map((n) => reckon(missWords(circles.miss as string, n))),
  );
  const size = Math.min(s.miss.type, (room - TAG_ENDS) / widest);
  return { width: widest * size + TAG_ENDS, height: s.miss.height, size };
}

/** The room of a total: its number, its "?" or its slot; none where it shows nothing and is no slot. */
export const totalLaid = (shows: number | "?" | null, slot: boolean, box: Box): TotalLaid | null =>
  shows === null && !slot ? null : { box, shows, slot };

/**
 * The label of the box round the circles and its total, on a line of their own from its left edge
 * within a width; none where it has neither.
 */
export function headOf(
  circles: Circles,
  at: Point,
  width: number,
  s: CircleSize,
): {
  readonly label: readonly Words[];
  readonly total: TotalLaid | null;
  readonly at: Box;
  readonly height: number;
} | null {
  const outside = circles.outside;
  if (outside === null || (outside.label === null && outside.total === null)) return null;
  // Beside the label stands its total or, where a fork may break it, the tag of the break.
  const breaks = circles.suppose.length > 0 && typeof outside.total === "number";
  const beside = breaks ? tagWidth(widestTag(circles), s.label) : s.slot.width;
  const words = outside.label === null ? [] : wrap(outside.label, width - beside - s.gap, s.label);
  const whole = says(outside.label, outside.total) ? null : outside.total;
  const line = s.label * LEADING;
  const height = Math.max(
    words.length * line,
    whole === null ? 0 : s.slot.height,
    breaks ? tagHeight(s.label) : 0,
  );
  const label = words.map((text, i) => ({
    look: "circles-label",
    text: text.trim(),
    x: at.x,
    y: at.y + height / 2 - ((words.length - 1) * line) / 2 + i * line,
    size: s.label,
    anchor: "start" as const,
  }));
  const wordsWidth = Math.max(0, ...words.map((w) => reckon(w.trim()) * s.label));
  const slot = {
    x: at.x + wordsWidth + (words.length > 0 ? s.gap : 0),
    y: at.y + (height - s.slot.height) / 2,
    ...s.slot,
  };
  return { label, total: totalLaid(whole, false, slot), at: slot, height };
}

/** The count outside a circle at a point, and what a tap writes it by: it and the boxes over it. */
export function missLaid(
  i: number,
  at: Point,
  room: { readonly width: number; readonly height: number; readonly size: number },
  over: readonly Box[],
): MissLaid {
  const box = { ...at, width: room.width, height: room.height };
  return { id: missId(i), box, size: room.size, touch: round([...over, box]) };
}

/**
 * Two circles laid at the top of a section at x, y, within a width: the box round them where the
 * scene names one, its label and total on a line of their own at its top, clear of the circles'
 * labels, the total left out where the label says it; each circle's label, wrapped over its own
 * half in as many lines as it needs, its total's box under it and then, where a tap writes it, how
 * many are outside it; the circles; and each part's room. `laid` is the cards of each part, `fills`
 * the slots a tap fills.
 */
export function layCircles(
  circles: Circles,
  laid: ReadonlyMap<RegionId, readonly Card[]>,
  at: Point,
  width: number,
  on: Device,
): CirclesLaid {
  const s = CIRCLE_SIZES[on];
  const boxed = circles.outside !== null;
  const pad = boxed ? s.pad : 0;
  const inner = width - 2 * pad;
  const room = roomOf(laid, s);
  const radius = Math.min(leastRadius(room, s), Math.floor(inner / (2 + OVERLAP)));
  const fills = new Set(circles.fill?.at ?? []);
  let y = at.y + pad;
  let outside: CirclesLaid["outside"] = null;
  const head = headOf(circles, { x: at.x + pad, y }, inner, s);
  y += head === null ? 0 : head.height + s.gap;
  // Each circle's label over its own half and near its own part, its total's box under it: farther
  // from the middle, and then in a smaller type, where its longest word, or the tag of a break
  // beside the other's, asks for the room.
  const widest = widestWord(circles.sets.map((set) => set.label));
  const tag = circles.suppose.length > 0 ? tagWidth(widestTag(circles), s.label) : 0;
  const asked = Math.max(widest * s.label, tag) + s.gap;
  const aside = Math.min(inner / 4, Math.max(radius, asked / 2 + 1));
  const halfWidth = 2 * aside - s.gap;
  const type = Math.min(s.label, Math.max(LEAST_LABEL, Math.floor((halfWidth / widest) * 2) / 2));
  const lead = type * LEADING;
  const miss = missRoom(circles, halfWidth, s);
  const labels = circles.sets.map((set, i) => {
    const words = wrap(set.label, halfWidth, type);
    const fill = fills.has(circleIds[i] as string);
    const slotH = set.total === null && !fill ? 0 : s.gap + s.slot.height;
    const missH = miss === null ? 0 : s.gap + miss.height;
    return { words, fill, height: words.length * lead + slotH + missH };
  });
  const labelsH = Math.max(...labels.map((l) => l.height));
  const middle = at.x + width / 2;
  const centres: [Point, Point] = [
    { x: middle - (OVERLAP * radius) / 2, y: y + labelsH + s.gap + radius },
    { x: middle + (OVERLAP * radius) / 2, y: y + labelsH + s.gap + radius },
  ];
  const laidCircles = circles.sets.map((set, i): CircleLaid => {
    const own = labels[i] as (typeof labels)[number];
    const cx = middle + (i === 0 ? -aside : aside);
    const label = own.words.map((text, k) => ({
      look: "circles-label",
      text: text.trim(),
      x: cx,
      y: y + lead * (k + 0.5),
      size: type,
      anchor: "middle" as const,
    }));
    const slot = {
      x: cx - s.slot.width / 2,
      y: y + own.words.length * lead + s.gap,
      ...s.slot,
    };
    return {
      id: circleIds[i] as string,
      centre: centres[i] as Point,
      radius,
      label,
      total: totalLaid(set.total, own.fill, slot),
      miss:
        miss === null
          ? null
          : missLaid(i, { x: cx - miss.width / 2, y: slot.y + slot.height + s.gap }, miss, [
              { x: cx - halfWidth / 2, y, width: halfWidth, height: own.words.length * lead },
              slot,
            ]),
    };
  }) as unknown as LaidCircles;
  const circlesBottom = centres[0].y + radius;
  // The part outside: a strip under the circles, inside the box, as high as a line of cards or a
  // slot, a count supposed there taking a slot's room.
  const outLaid = laid.get("out") ?? [];
  const outHeight = boxed
    ? Math.max(
        outLaid.length > 0 ? s.item : 0,
        circles.regions.has("out") ||
          fills.has("out") ||
          circles.suppose.some((way) => way.out !== undefined)
          ? s.slot.height
          : 0,
        s.item,
      )
    : 0;
  const bottom = boxed ? circlesBottom + s.gap + outHeight + pad : circlesBottom;
  const box = { x: at.x, y: at.y, width, height: bottom - at.y };
  if (boxed) {
    outside = {
      box,
      label: head?.label ?? [],
      total: head?.total ?? null,
      at: head?.at ?? { x: at.x + pad, y: at.y + pad, ...s.slot },
    };
  }
  const regions = (partsOf(circles) as readonly (InTwo | "out")[]).map((id): RegionLaid => {
    const roomBox =
      id === "out"
        ? { x: at.x + pad, y: circlesBottom + s.gap, width: inner, height: outHeight }
        : (regionBox(id, centres, radius, s.margin, room.width, room.height) ??
          centred(
            { x: centres[0].x, y: centres[0].y, width: 0, height: 0 },
            room.width,
            room.height,
          ));
    const cards = laid.get(id) ?? [];
    const written = circles.regions.get(id) ?? null;
    return {
      id,
      box: roomBox,
      path: regionPath(id, centres, radius, boxed ? box : null),
      cards:
        id === "out"
          ? cards.map((card, i) => ({
              id: card.id,
              box: {
                x:
                  roomBox.x +
                  (roomBox.width - (cards.length * s.pitch - (s.pitch - s.item))) / 2 +
                  i * s.pitch,
                y: roomBox.y + (roomBox.height - s.item) / 2,
                width: s.item,
                height: s.item,
              },
            }))
          : cardsIn(cards, roomBox, s),
      written:
        cards.length > 0
          ? null
          : totalLaid(written, fills.has(id), centred(roomBox, s.slot.width, s.slot.height)),
    };
  });
  return { box, outside, circles: laidCircles, regions, size: s, shaped: false };
}

/** The place of a count in a part: its "?" or slot where one is written, else the middle of its room. */
export const countBox = (region: RegionLaid, s: CircleSize): Box =>
  region.written?.box ?? centred(region.box, s.slot.width, s.slot.height);

/**
 * The tag of a total a supposition breaks, over the total: what its parts hold, "20, not 14",
 * within the section, a circle's centred on its total, in a smaller type where the other circle's
 * tag asks for the room, the box's after its label.
 */
export function brokenTag(
  c: CirclesLaid,
  broken: { readonly id: CircleId | "outside" },
  says: string,
): { readonly box: Box; readonly text: Words } {
  const s = c.size;
  const over =
    broken.id === "outside"
      ? c.outside?.at
      : c.circles.find((circle) => circle.id === broken.id)?.total?.box;
  const at = over ?? c.box;
  const [one, two] = c.circles.map((circle) => circle.label[0]?.x ?? circle.centre.x);
  const along = c.circles.find((circle) => circle.id === broken.id)?.tag;
  const room =
    along !== undefined
      ? along.to - along.from
      : broken.id === "outside"
        ? c.box.width
        : (two as number) - (one as number) - s.gap;
  const size = Math.min(s.label, (room - TAG_ENDS) / reckon(says));
  const width = tagWidth(says, size);
  const height = tagHeight(s.label);
  const left =
    along !== undefined
      ? along.by === "start"
        ? along.from
        : along.to - width
      : broken.id === "outside"
        ? at.x
        : at.x + (at.width - width) / 2;
  const box = {
    x: Math.max(c.box.x, Math.min(left, c.box.x + c.box.width - width)),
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

/** The pills of the box of numbers in centred lines, as wide as their numbers or their least. */
export function numberPills(
  numbers: readonly number[],
  x: number,
  y: number,
  width: number,
  on: Device,
): {
  readonly pills: readonly { readonly id: string; readonly n: number; readonly box: Box }[];
  readonly height: number;
} {
  const p = CIRCLE_SIZES[on].pill;
  const size = CIRCLE_SIZES[on].label;
  const widths = numbers.map((n) => Math.max(p.least, Math.ceil(reckon(String(n)) * size) + 16));
  const lines: number[][] = [];
  let used = Number.POSITIVE_INFINITY;
  widths.forEach((w, i) => {
    const last = lines.at(-1);
    if (last !== undefined && used + p.gap + w <= width) {
      last.push(i);
      used += p.gap + w;
    } else {
      lines.push([i]);
      used = w;
    }
  });
  const pills = lines.flatMap((line, row) => {
    const lineWidth =
      line.reduce((sum, i) => sum + (widths[i] as number), 0) + p.gap * (line.length - 1);
    let left = x + (width - lineWidth) / 2;
    return line.map((i) => {
      const n = numbers[i] as number;
      const box = {
        x: left,
        y: y + row * (p.height + p.gap),
        width: widths[i] as number,
        height: p.height,
      };
      left += (widths[i] as number) + p.gap;
      return { id: numberId(n), n, box };
    });
  });
  return { pills, height: lines.length * p.height + (lines.length - 1) * p.gap };
}
