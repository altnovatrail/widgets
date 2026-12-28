// Where the panel of heaps lays a scene, in CSS pixels, with no DOM, top to bottom: the line that
// says how many things are laid; over each box its buttons that put things in, the box with its
// number and a cell for each thing it may hold, five in a row, and under it the buttons that take
// things out; and the options. The boxes stand in one line from the emptiest to the fullest, and
// nothing moves.
import { type HeapsScene, maxTotal } from "../../kinds/boxes/heaps.js";
import { countsOf, hiddenOptions, moveButton } from "../../kinds/boxes/parts.js";
import { optionPart } from "../../kinds/boxes/scene.js";
import { type Device, device } from "../cards/picture.js";
import { pillsUnder } from "../panel.js";
import { SIZES } from "./layout.js";
import {
  cellsOf,
  frameOf,
  gridIn,
  inLine,
  type LaidHeap,
  type LaidMove,
  type UnitsLayout,
} from "./units.js";

interface Sizes {
  /** The line of the total: its height and its type. */
  readonly line: { readonly height: number; readonly words: number };
  /** A box: its most width, the room between two, few or many, inside it, and its number's head. */
  readonly box: {
    readonly most: number;
    readonly gap: number;
    readonly close: number;
    readonly pad: number;
    readonly head: number;
    readonly count: number;
    /** The largest cell of a thing, and how high the cells may stand. */
    readonly cell: number;
    readonly high: number;
  };
  /** A box's button: its height, its type, and the room round it. */
  readonly button: { readonly height: number; readonly words: number; readonly gap: number };
}

export const HEAPS_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    line: { height: 20, words: 14 },
    box: { most: 72, gap: 6, close: 3, pad: 3, head: 20, count: 15, cell: 11, high: 72 },
    button: { height: 28, words: 14, gap: 4 },
  },
  ipad: {
    line: { height: 30, words: 18 },
    box: { most: 110, gap: 14, close: 8, pad: 6, head: 30, count: 22, cell: 18, high: 140 },
    button: { height: 40, words: 18, gap: 6 },
  },
};

/** How many boxes stand with the wider room between them. */
const FEW = 6;

/** The words on a button: "+1", "−5", its minus the sign, not a hyphen. */
const faceOf = (op: "give" | "take", count: number): string =>
  `${op === "give" ? "+" : "\u2212"}${count}`;

/**
 * The panel laid for a scene at a width, without the options a lesson's step hides and, `hosted`,
 * on a child's task whose touches the host takes, without the buttons and their room.
 */
export function heapsLayout(
  scene: HeapsScene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): UnitsLayout {
  const on = device(width);
  const s = HEAPS_SIZES[on];
  const { edge, top, option } = SIZES[on];
  const { box: b, button: k } = s;
  const room = width - 2 * edge;
  const gap = scene.boxes <= FEW ? b.gap : b.close;
  const wide = Math.min(b.most, Math.floor((room - (scene.boxes - 1) * gap) / scene.boxes));
  const xs = inLine(scene.boxes, width, { width: wide, gap });
  // The buttons of a side stand in rows, five at once farther from the box than one.
  const counts = countsOf(scene);
  const rows = (op: "give" | "take"): readonly number[] => (scene[op] && !hosted ? counts : []);
  const step = k.height + k.gap;
  const above = rows("give");
  const line = { x: edge, y: top, width: room, height: s.line.height };
  const first = line.y + line.height + k.gap;
  const boxTop = first + above.length * step;
  // Never fewer cells than a row of five; never past the most things a scene holds.
  const holds = Math.min(maxTotal, scene.total);
  const inside = { width: wide - 2 * b.pad, height: b.high };
  const grid = gridIn(holds, inside, b.cell, 5);
  const height = b.head + Math.max(b.high, grid.rows * grid.pitch) + b.pad;
  const under = boxTop + height + k.gap;
  const heaps = xs.map(
    (x, i): LaidHeap => ({
      place: i + 1,
      box: { x, y: boxTop, width: wide, height },
      cells: cellsOf(holds, grid, {
        x: x + (wide - 5 * grid.pitch) / 2,
        foot: boxTop + height - b.pad,
      }),
      count: { x: x + wide / 2, y: boxTop + b.head / 2 + 1, size: b.count },
    }),
  );
  const buttons = xs.flatMap((x, i): LaidMove[] => {
    const button = (op: "give" | "take", count: number, y: number): LaidMove => ({
      id: moveButton(op, i + 1, count),
      box: { x, y, width: wide, height: k.height },
      face: faceOf(op, count),
      size: k.words,
      move: op === "give" ? { give: { box: i + 1, count } } : { take: { box: i + 1, count } },
    });
    return [
      ...above.map((count, row) => button("give", count, first + (above.length - 1 - row) * step)),
      ...rows("take").map((count, row) => button("take", count, under + row * step)),
    ];
  });
  const taking = rows("take").length;
  const foot = taking === 0 ? boxTop + height : under + taking * step - k.gap;
  const gone = hiddenOptions(scene, hidden);
  const pills = pillsUnder(
    scene.options,
    width,
    edge,
    foot,
    option,
    (o) => !gone.has(optionPart(o.id)),
  );
  return {
    mode: "heaps",
    device: on,
    width,
    height: pills.bottom + top,
    hand: null,
    line: { box: line, size: s.line.words },
    heaps,
    buttons,
    options: pills.laid,
    figures: [...heaps.flatMap(({ box }) => frameOf(box, null, 0, 0)), ...pills.figures],
  };
}
