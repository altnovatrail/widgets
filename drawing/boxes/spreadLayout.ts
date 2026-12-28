// Where the panel of things shared out lays a scene, in CSS pixels, with no DOM, top to bottom: the
// hand, a cell for each thing the scene gives, fifteen or twenty in a row, or, where it gives none,
// the line that says how many are laid; the boxes, in one line up
// to seven of them and in two past that, each with its name and a cell for each thing it may come
// to hold; the buttons, one into every box and one more; and the options. Nothing moves: a
// thing put into a box leaves its ring in the hand and fills a cell laid from the start.
import { hiddenOptions, PUT, ROUND } from "../../kinds/boxes/parts.js";
import { optionPart } from "../../kinds/boxes/scene.js";
import { fullestLaid, type SpreadScene } from "../../kinds/boxes/spread.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";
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
  /** The hand: the largest cell, and the room between its frame and its things. */
  readonly hand: { readonly cell: number; readonly pad: number };
  /** The line of how many are laid, where the scene gives no things: its height and its type. */
  readonly line: { readonly height: number; readonly words: number };
  /** Between the hand and the boxes, two lines of boxes, and the boxes and the buttons. */
  readonly between: number;
  /** A box: its most width, the room between two, inside it, its name's head and type. */
  readonly box: {
    readonly most: number;
    readonly gap: number;
    readonly pad: number;
    readonly head: number;
    readonly name: number;
    /** The largest cell of a thing, and how high the cells may stand, of one line of boxes and of two. */
    readonly cell: number;
    readonly high: readonly [number, number];
  };
  /** A button: its height, its most width, its words' type, and whether two stand in a line. */
  readonly button: {
    readonly height: number;
    readonly most: number;
    readonly words: number;
    readonly gap: number;
    readonly beside: boolean;
  };
}

export const SPREAD_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    hand: { cell: 18, pad: 5 },
    line: { height: 20, words: 14 },
    between: 10,
    box: { most: 84, gap: 5, pad: 3, head: 16, name: 12, cell: 16, high: [48, 32] },
    button: { height: 36, most: 298, words: 15, gap: 8, beside: false },
  },
  ipad: {
    hand: { cell: 22, pad: 8 },
    line: { height: 30, words: 18 },
    between: 12,
    box: { most: 130, gap: 12, pad: 5, head: 22, name: 16, cell: 26, high: [104, 40] },
    button: { height: 44, most: 400, words: 17, gap: 12, beside: true },
  },
};

/** The hand from a top: up to thirty things fifteen in a row, more of them twenty. */
function layHand(
  things: number,
  width: number,
  edge: number,
  top: number,
  { cell, pad }: Sizes["hand"],
): { readonly box: Box; readonly cells: readonly Box[] } {
  const across = Math.min(things, things <= 30 ? 15 : 20);
  const rows = Math.ceil(things / across);
  const room = { width: width - 2 * edge - 2 * pad, height: rows * cell };
  const grid = gridIn(things, room, cell, across);
  const inside = across * grid.pitch;
  const x = (width - inside) / 2;
  const box = {
    x: x - pad,
    y: top,
    width: inside + 2 * pad,
    height: rows * grid.pitch + 2 * pad,
  };
  return { box, cells: cellsOf(things, grid, { x, top: top + pad }) };
}

/** The boxes from a top, in one line or in two, with their frames and names. */
function layBoxes(
  scene: SpreadScene,
  width: number,
  edge: number,
  top: number,
  s: Sizes,
): { heaps: LaidHeap[]; figures: Drawn[]; bottom: number } {
  const b = s.box;
  const across = scene.boxes <= 7 ? scene.boxes : Math.ceil(scene.boxes / 2);
  const room = width - 2 * edge;
  const wide = Math.min(b.most, Math.floor((room - (across - 1) * b.gap) / across));
  // A fork's option may suppose one thing more in a box than the things put there.
  const holds = fullestLaid(scene) + (scene.suppose ? 1 : 0);
  const high = b.high[across < scene.boxes ? 1 : 0];
  const grid = gridIn(holds, { width: wide - 2 * b.pad, height: high }, b.cell);
  const head = scene.names === null ? 0 : b.head;
  const height = head + grid.rows * grid.pitch + 2 * b.pad;
  const xs = inLine(across, width, { width: wide, gap: b.gap });
  const figures: Drawn[] = [];
  const heaps = Array.from({ length: scene.boxes }, (_, i): LaidHeap => {
    const line = Math.floor(i / across);
    const y = top + line * (height + b.gap);
    const box = { x: xs[i % across] as number, y, width: wide, height };
    figures.push(...frameOf(box, scene.names?.[i] ?? null, head, b.name));
    const x = box.x + (wide - grid.across * grid.pitch) / 2;
    const cells = cellsOf(holds, grid, { x, foot: y + height - b.pad });
    return { place: i + 1, box, cells, count: null };
  });
  const lines = Math.ceil(scene.boxes / across);
  return { heaps, figures, bottom: top + lines * (height + b.gap) - b.gap };
}

/** The buttons from a top: one under the other on a phone, side by side on an iPad. */
function layButtons(
  scene: SpreadScene,
  width: number,
  edge: number,
  top: number,
  { button: s }: Sizes,
): { buttons: LaidMove[]; bottom: number } {
  const given = [
    ...(scene.round === null ? [] : [{ id: ROUND, face: scene.round.label, move: { round: 1 } }]),
    ...(scene.put === null ? [] : [{ id: PUT, face: scene.put.label, move: { put: 1 } }]),
  ];
  if (given.length === 0) return { buttons: [], bottom: top };
  const room = width - 2 * edge;
  const across = s.beside ? given.length : 1;
  const wide = Math.min(s.most, (room - (across - 1) * s.gap) / across);
  const xs = inLine(across, width, { width: wide, gap: s.gap });
  const buttons = given.map(({ id, face, move }, i): LaidMove => {
    const y = top + Math.floor(i / across) * (s.height + s.gap);
    const size = Math.min(s.words, (wide - 2 * s.gap) / Math.max(1, reckon(face)));
    return {
      id,
      box: { x: xs[i % across] as number, y, width: wide, height: s.height },
      face,
      size,
      move,
    };
  });
  const last = buttons.at(-1) as LaidMove;
  return { buttons, bottom: last.box.y + last.box.height };
}

/**
 * The panel laid for a scene at a width, without the options a lesson's step hides and, `hosted`,
 * on a child's task whose touches the host takes, without the buttons and their room.
 */
export function spreadLayout(
  scene: SpreadScene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): UnitsLayout {
  const on = device(width);
  const s = SPREAD_SIZES[on];
  const { edge, top, option } = SIZES[on];
  const hand = scene.things === null ? null : layHand(scene.things, width, edge, top, s.hand);
  const line =
    hand === null ? { x: edge, y: top, width: width - 2 * edge, height: s.line.height } : null;
  const over = hand?.box ?? (line as Box);
  const under = over.y + over.height + s.between;
  const boxes = layBoxes(scene, width, edge, under, s);
  const { buttons, bottom } = hosted
    ? { buttons: [], bottom: boxes.bottom }
    : layButtons(scene, width, edge, boxes.bottom + s.between, s);
  const foot = buttons.length === 0 ? boxes.bottom : bottom;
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
    mode: "spread",
    device: on,
    width,
    height: pills.bottom + top,
    hand,
    line: line === null ? null : { box: line, size: s.line.words },
    heaps: boxes.heaps,
    buttons,
    options: pills.laid,
    figures: [
      ...(hand === null
        ? []
        : [rect("hand", hand.box.x, hand.box.y, hand.box.width, hand.box.height, 10)]),
      ...boxes.figures,
      ...pills.figures,
    ],
  };
}
