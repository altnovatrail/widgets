// A figure of squared paper with half circles on its sides, or a triangle with one on each of its,
// laid on the panel of dots: the paper's squares as large as the panel holds with every bulge, so
// that a bulge moved into a hollow stays within the picture, and what a finger taps each half
// circle by.
import {
  type Arcs,
  bulgePart,
  type HalfCircle,
  hollowPart,
  middleOf,
} from "../../kinds/dots/arcs.js";
import type { Scene } from "../../kinds/dots/kind.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { LENGTH_SIZE } from "./plane.js";
import { EASE, halfArc, type LaidArcs, type LaidHalf, wordsBox } from "./roundsForm.js";
import { laySum, sumRoom } from "./under.js";

/** The room of the figure, lower over a row of options, and the most side of a square. */
const ROOM: Readonly<
  Record<Device, { readonly height: number; readonly over: number; readonly cell: number }>
> = {
  phone: { height: 210, over: 170, cell: 36 },
  ipad: { height: 340, over: 280, cell: 52 },
};
/** How far past the paper's outer lines nothing else stands. */
const RIM = 3;

const WAYS = {
  top: { along: { x: 1, y: 0 }, out: { x: 0, y: -1 } },
  right: { along: { x: 0, y: 1 }, out: { x: 1, y: 0 } },
  bottom: { along: { x: -1, y: 0 }, out: { x: 0, y: 1 } },
  left: { along: { x: 0, y: -1 }, out: { x: -1, y: 0 } },
} as const;

/** What a finger taps a half circle by: all of it, and as much deeper as a small one needs. */
function targetOf(middle: Point, radius: number, along: Point, out: Point): Box {
  const deep = Math.max(radius, EASE);
  const wide = Math.max(radius, EASE / 2);
  const at = (x: number, y: number): Point => ({
    x: middle.x + along.x * x + out.x * y,
    y: middle.y + along.y * x + out.y * y,
  });
  return boxAround([at(-wide, 0), at(wide, deep)], 0);
}

function halfLaid(
  id: string,
  one: HalfCircle,
  middle: Point,
  radius: number,
  along: Point,
  out: Point,
): LaidHalf {
  return {
    id,
    one,
    middle,
    along,
    out,
    radius,
    points: halfArc(middle, radius, along, out),
    target: targetOf(middle, radius, along, out),
  };
}

type Placed = Pick<LaidArcs, "cell" | "corners" | "grid" | "bulges" | "hollows" | "lengths"> & {
  readonly height: number;
};

function laySheet(
  { bulges, hollows }: Arcs,
  sheet: readonly [number, number],
  room: { readonly width: number; readonly height: number; readonly cell: number },
  width: number,
  top: number,
): Placed {
  const past = (side: HalfCircle["side"]) =>
    Math.max(0, ...bulges.filter((one) => one.side === side).map(({ radius }) => radius.num));
  const [left, right, over, under] = [past("left"), past("right"), past("top"), past("bottom")];
  const [wide, high] = [left + sheet[0] + right, over + sheet[1] + under];
  const cell = Math.floor(Math.min(room.cell, room.width / wide, (room.height - 2 * RIM) / high));
  const x = Math.round((width - wide * cell) / 2);
  const y = top + RIM;
  const at = (across: number, down: number): Point => ({
    x: x + (left + across) * cell,
    y: y + (over + down) * cell,
  });
  const laid = (one: HalfCircle, id: string, going: 1 | -1): LaidHalf => {
    const { along, out } = WAYS[one.side];
    const [across, down] = middleOf(sheet, one);
    const way = { x: out.x * going, y: out.y * going };
    return halfLaid(id, one, at(across, down), one.radius.num * cell, along, way);
  };
  return {
    cell,
    corners: [at(0, 0), at(sheet[0], 0), at(sheet[0], sheet[1]), at(0, sheet[1])],
    grid: [
      ...Array.from({ length: wide + 1 }, (_, i): [Point, Point] => [
        at(i - left, -over),
        at(i - left, sheet[1] + under),
      ]),
      ...Array.from({ length: high + 1 }, (_, i): [Point, Point] => [
        at(-left, i - over),
        at(sheet[0] + right, i - over),
      ]),
    ],
    bulges: bulges.map((one, i) => laid(one, bulgePart(i + 1), 1)),
    hollows: hollows.map((one, i) => laid(one, hollowPart(i + 1), -1)),
    lengths: [],
    height: high * cell + 2 * RIM,
  };
}

/**
 * A triangle by its legs, down and across, its half circles past them and through its square
 * corner.
 */
function layTriangle(
  { bulges, hollows }: Arcs,
  [down, across, long]: readonly [number, number, number],
  room: { readonly width: number; readonly height: number },
  type: number,
  width: number,
  top: number,
): Placed {
  const [wide, high] = [down / 2 + across, down + across / 2];
  const cell = Math.min(room.width / wide, (room.height - 2 * RIM) / high);
  const x = (width - wide * cell) / 2 + (down / 2) * cell;
  const y = top + RIM;
  const [tip, corner, end] = [
    { x, y },
    { x, y: y + down * cell },
    { x: x + across * cell, y: y + down * cell },
  ];
  const between = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  // The longest side's half circle stands over the triangle and passes its square corner.
  const along = { x: across / long, y: down / long };
  const [first, second] = bulges as readonly [HalfCircle, HalfCircle];
  const [third] = hollows as readonly [HalfCircle];
  const half = (of: number) => (of * cell) / 2;
  const { left, bottom } = WAYS;
  const [a, b] = [String(down), String(across)];
  return {
    cell,
    corners: [tip, end, corner],
    grid: [],
    bulges: [
      halfLaid(bulgePart(1), first, between(tip, corner), half(down), left.along, left.out),
      halfLaid(bulgePart(2), second, between(corner, end), half(across), bottom.along, bottom.out),
    ],
    hollows: [
      halfLaid(hollowPart(1), third, between(tip, end), half(long), along, {
        x: -along.y,
        y: along.x,
      }),
    ],
    lengths: [
      { words: a, box: wordsBox({ x: x + type * 0.7, y: between(tip, corner).y }, type, a) },
      {
        words: b,
        box: wordsBox({ x: x + (across * cell) / 3, y: corner.y - type * 0.7 }, type, b),
      },
    ],
    height: high * cell + 2 * RIM,
  };
}

export function layArcs(
  arcs: Arcs,
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
): LaidArcs {
  const { height, over, cell } = ROOM[on];
  const type = LENGTH_SIZE[on];
  const room = {
    width: width - 2 * edge - 2 * RIM,
    height: scene.box.length > 0 ? over : height,
    cell,
  };
  const placed =
    arcs.sheet === null
      ? layTriangle(
          arcs,
          arcs.triangle as readonly [number, number, number],
          room,
          type,
          width,
          top,
        )
      : laySheet(arcs, arcs.sheet, room, width, top);
  const goal = scene.goal !== null && "rounds" in scene.goal ? scene.goal.rounds : null;
  const sums =
    scene.plays.has("suppose") || (goal !== null && ("area" in goal || "compare" in goal));
  const foot = top + placed.height;
  const { height: _, ...rest } = placed;
  return {
    of: "arcs",
    arcs,
    goal,
    ...rest,
    type,
    sum: sums ? laySum(type, edge, width, foot) : null,
    taps: new Set(scene.plays.has("fit") ? (["fit"] as const) : []),
    bottom: foot + (sums ? sumRoom(type) : 0),
  };
}
