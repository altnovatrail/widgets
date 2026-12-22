// Where the panel of cards lays two circles that overlap, worked out from the scene and the width
// alone: the box round them with its label and total, each circle's label and its total over it,
// the two circles, and in each part the room of its cards, its count, its "?" or its slot to fill —
// a rectangle within the part, inside the circles it lies in and clear of the other, found from
// the circles' geometry —; the part outside a strip under the circles inside the box; and the box of
// numbers to fill with, a line of pills under them. The paths of the parts are the circles' arcs,
// for a part's shading. Nothing here names the DOM.
import { partsOf } from "../../kinds/cards/circles.js";
import {
  type Card,
  type Circles,
  circleIds,
  numberId,
  type RegionId,
  regionIn,
} from "../../kinds/cards/scene.js";
import type { Box, Point } from "../frame.js";
import { type Device, LEADING, reckon, wrap } from "./picture.js";

/** The sizes of two circles and what they hold, in CSS px, on one device. */
export interface CircleSize {
  /** The most a circle's radius is, on a panel wide enough. */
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
    label: 12.5,
    count: 18,
    pad: 8,
    margin: 3,
    gap: 6,
    pill: { least: 44, height: 36, gap: 4 },
  },
  ipad: {
    radius: 180,
    item: 44,
    pitch: 48,
    slot: { width: 52, height: 44 },
    label: 15,
    count: 24,
    pad: 14,
    margin: 4,
    gap: 8,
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
  readonly anchor: "middle" | "start";
}

/** A total's box, or a slot's: given, asked, or empty to fill. */
export interface TotalLaid {
  readonly box: Box;
  /** The number written, "?" asked, or null for an empty slot. */
  readonly shows: number | "?" | null;
  /** A slot a tap fills, its "?" shown until a number is written there. */
  readonly slot: boolean;
}

export interface CircleLaid {
  readonly id: string;
  readonly centre: Point;
  readonly radius: number;
  readonly label: readonly Words[];
  readonly total: TotalLaid | null;
}

export interface RegionLaid {
  readonly id: RegionId;
  /** The room of the part: its cards' lines, its count or its slot, centred in it. */
  readonly box: Box;
  /** Its shape, for its shading: arcs of the circles, the box's edge for the part outside. */
  readonly path: string;
  /** Each card it holds, where it lies, in the scene's order. */
  readonly cards: readonly { readonly id: string; readonly box: Box }[];
  /** The count or "?" written in it, or its slot; none where it holds cards or nothing. */
  readonly written: TotalLaid | null;
}

export interface CirclesLaid {
  /** The whole section: the box round the circles, or the circles and their labels. */
  readonly box: Box;
  /** The box round the circles, its label and its total; none where the scene names none. */
  readonly outside: {
    readonly box: Box;
    readonly label: readonly Words[];
    readonly total: TotalLaid | null;
  } | null;
  readonly circles: readonly [CircleLaid, CircleLaid];
  readonly regions: readonly RegionLaid[];
  readonly size: CircleSize;
}

const inside = (b: Box, c: Point, r: number): boolean =>
  [
    [b.x, b.y],
    [b.x + b.width, b.y],
    [b.x, b.y + b.height],
    [b.x + b.width, b.y + b.height],
  ].every(([x, y]) => Math.hypot((x as number) - c.x, (y as number) - c.y) <= r);

const clear = (b: Box, c: Point, r: number): boolean => {
  const x = Math.min(Math.max(c.x, b.x), b.x + b.width);
  const y = Math.min(Math.max(c.y, b.y), b.y + b.height);
  return Math.hypot(x - c.x, y - c.y) >= r;
};

/**
 * The box of a part of a circle at a width and height, centred on the circles' line: inside each
 * circle the part lies in, by the margin, and clear of the other, as near the middle of the part
 * as it fits — the middle centred, a circle's own part as close to the middle as it can —; null
 * where none fits.
 */
export function regionBox(
  at: Exclude<RegionId, "out">,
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
  at: RegionId,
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

const centred = (room: Box, width: number, height: number): Box => ({
  x: room.x + (room.width - width) / 2,
  y: room.y + (room.height - height) / 2,
  width,
  height,
});

/**
 * Two circles laid at the top of a section at x, y, within a width: the box round them where the
 * scene names one, its label and total on a line at its top; each circle's label, wrapped in two
 * lines at most over its own half, and its total's box under it; the circles; and each part's room.
 * `laid` is the cards of each part, `fills` the slots a tap fills.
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
  const radius = Math.min(s.radius, Math.floor(inner / (2 + OVERLAP)));
  const fills = new Set(circles.fill?.at ?? []);
  const line = s.label * LEADING;
  const total = (shows: number | "?" | null, fill: boolean, box: Box): TotalLaid | null =>
    shows === null && !fill ? null : { box, shows, slot: fill };
  let y = at.y + pad;
  // The box's label and total on a line of their own at its top, the label from its left edge.
  let outside: CirclesLaid["outside"] = null;
  let head: { label: Words[]; total: TotalLaid | null } | null = null;
  if (
    circles.outside !== null &&
    (circles.outside.label !== null || circles.outside.total !== null)
  ) {
    const words =
      circles.outside.label === null
        ? []
        : wrap(circles.outside.label, inner - s.slot.width - s.gap, s.label);
    const rowH = Math.max(words.length * line, circles.outside.total === null ? 0 : s.slot.height);
    const label = words.map((text, i) => ({
      look: "circles-label",
      text: text.trim(),
      x: at.x + pad,
      y: y + rowH / 2 - ((words.length - 1) * line) / 2 + i * line,
      size: s.label,
      anchor: "start" as const,
    }));
    const wordsWidth = Math.max(0, ...words.map((w) => reckon(w.trim()) * s.label));
    const slot = {
      x: at.x + pad + wordsWidth + (words.length > 0 ? s.gap : 0),
      y: y + (rowH - s.slot.height) / 2,
      ...s.slot,
    };
    head = { label, total: total(circles.outside.total, false, slot) };
    y += rowH + s.gap;
  }
  // Each circle's label over its own half, its total's box under it.
  const halfWidth = inner / 2 - s.gap;
  const labels = circles.sets.map((set, i) => {
    const words = wrap(set.label, halfWidth, s.label).slice(0, 2);
    const fill = fills.has(circleIds[i] as string);
    const slotH = set.total === null && !fill ? 0 : s.gap + s.slot.height;
    return { words, fill, height: words.length * line + slotH };
  });
  const labelsH = Math.max(...labels.map((l) => l.height));
  const middle = at.x + width / 2;
  const centres: [Point, Point] = [
    { x: middle - (OVERLAP * radius) / 2, y: y + labelsH + s.gap + radius },
    { x: middle + (OVERLAP * radius) / 2, y: y + labelsH + s.gap + radius },
  ];
  const laidCircles = circles.sets.map((set, i): CircleLaid => {
    const own = labels[i] as (typeof labels)[number];
    const cx = i === 0 ? at.x + pad + inner / 4 : at.x + pad + (3 * inner) / 4;
    const label = own.words.map((text, k) => ({
      look: "circles-label",
      text: text.trim(),
      x: cx,
      y: y + line * (k + 0.5),
      size: s.label,
      anchor: "middle" as const,
    }));
    const slot = {
      x: cx - s.slot.width / 2,
      y: y + own.words.length * line + s.gap,
      ...s.slot,
    };
    return {
      id: circleIds[i] as string,
      centre: centres[i] as Point,
      radius,
      label,
      total: total(set.total, own.fill, slot),
    };
  }) as unknown as [CircleLaid, CircleLaid];
  const circlesBottom = centres[0].y + radius;
  // The part outside: a strip under the circles, inside the box, as high as a line of cards or a slot.
  const outLaid = laid.get("out") ?? [];
  const outHeight = boxed
    ? Math.max(
        outLaid.length > 0 ? s.item : 0,
        circles.regions.has("out") || fills.has("out") ? s.slot.height : 0,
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
    };
  }
  const room = { width: 2 * s.pitch, height: 3 * s.pitch };
  const regions = partsOf(circles).map((id): RegionLaid => {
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
          : total(written, fills.has(id), centred(roomBox, s.slot.width, s.slot.height)),
    };
  });
  return { box, outside, circles: laidCircles, regions, size: s };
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
