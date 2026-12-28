// Where the panel of tree lays a scene of places, in CSS pixels, from the scene and the width alone,
// top to bottom: a row for every place, its choices side by side, its label at the left of its row
// or, where the row leaves it no room, over it, and at its right the room of its count; the room of the one button, open or same; the room of the line of numbers a
// fork's option makes of the choices, where the scene plays suppose; the room of the orders of one
// set, where the scene may lay them; the options; and at the foot the room of the working of the
// answer, only while the solver shows it. No state moves anything: a place still to open keeps its
// row. What a state lays is placesShown.ts's. Nothing here names the DOM.

import {
  choiceOfPlace,
  mayFrame,
  orderPart,
  ordersOf,
  type Place,
  placePart,
} from "../../kinds/tree/choices.js";
import type { ChoicesScene } from "../../kinds/tree/choicesPlay.js";
import type { Scene } from "../../kinds/tree/kind.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { usual } from "../cards/task.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Board, footAt, LINE, stampIn } from "./board.js";
import { buttonTexts } from "./boardText.js";
import { isTag, layOptions, SIZES } from "./layout.js";

/** The sizes of the rows, the button and the orders of one set, in CSS px. */
interface PlaceSizes {
  /** A row, and the room between two for the branch; a choice's side and the pitch of two, at most. */
  readonly row: number;
  readonly gap: number;
  readonly thing: number;
  readonly pitch: number;
  readonly tag: number;
  /** The type of a place's label, and the room of a count at a row's right, with its type. */
  readonly label: number;
  readonly count: number;
  readonly countType: number;
  readonly button: { readonly above: number; readonly height: number; readonly size: number };
  /** An order's things, the room round it and between two, and the room round them all. */
  readonly order: { readonly thing: number; readonly pad: number; readonly between: number };
}

export const PLACE_SIZES: Readonly<Record<Device, PlaceSizes>> = {
  phone: {
    row: 30,
    gap: 24,
    thing: 24,
    pitch: 32,
    tag: 54,
    label: 13,
    count: 38,
    countType: 16,
    button: { above: 10, height: 36, size: 15 },
    order: { thing: 18, pad: 5, between: 6 },
  },
  ipad: {
    row: 44,
    gap: 34,
    thing: 36,
    pitch: 48,
    tag: 78,
    label: 17,
    count: 56,
    countType: 22,
    button: { above: 14, height: 44, size: 18 },
    order: { thing: 26, pad: 7, between: 9 },
  },
};

/** The least room a choice keeps in a row beside a label at its left; under it the label goes over. */
const LEAST_PITCH = { phone: 26, ipad: 40 } as const;

/** The room between a label and its row. */
const LABEL_ROOM = 8;

/** A choice of a place in its cell, by its part. */
export interface LaidPick {
  readonly id: string;
  readonly choice: string;
  readonly box: Box;
  readonly stamp: Stamp;
}

export interface LaidPlace {
  readonly id: string;
  readonly n: number;
  readonly place: Place;
  /** The row whole, its choices, and the room of its count. */
  readonly box: Box;
  readonly picks: readonly LaidPick[];
  readonly count: Box;
  /**
   * Where the label starts, the middle of its line, its type and the width it keeps to; null for a
   * place with none.
   */
  readonly label: {
    readonly x: number;
    readonly y: number;
    readonly size: number;
    readonly room: number;
    readonly text: string;
  } | null;
}

/** An order of one set, by its part: its box and its things. */
export interface LaidOrder {
  readonly id: string;
  readonly choices: readonly string[];
  readonly box: Box;
  readonly stamps: readonly Stamp[];
}

export interface PlacesLayout extends Board {
  readonly places: readonly LaidPlace[];
  readonly button: Box | null;
  readonly claim: Box | null;
  readonly set: { readonly box: Box; readonly orders: readonly LaidOrder[] } | null;
}

/** The rows of the places from a top, and the foot of the last. */
function layRows(scene: ChoicesScene, width: number, top: number, on: Device) {
  const s = PLACE_SIZES[on];
  const { edge } = SIZES[on];
  const { places } = scene.choices;
  const room = width - 2 * edge - s.count;
  const labels = places.map((place) => reckon(place.label ?? "") * s.label);
  const tags = [...scene.things.values()].some(isTag);
  const most = Math.max(...places.map((place) => place.row.length));
  const least = tags ? s.tag * 0.8 : LEAST_PITCH[on];
  // Reckoned by its widest letters a label is some half as wide again as it is drawn: one that fits by
  // its letters' usual widths stands beside its row too, not over it among the branches.
  const reckoned = Math.max(...labels);
  const drawn = Math.max(...places.map((place) => usual(place.label ?? "") * s.label * 1.05));
  const fits = (label: number) => label + LABEL_ROOM + most * least <= room;
  const widest = fits(reckoned) ? reckoned : drawn;
  const beside = widest > 0 && fits(widest);
  const left = beside ? widest + LABEL_ROOM : 0;
  const over = widest > 0 && !beside ? s.label + 5 : 0;
  const pitch = Math.min(tags ? s.tag : s.pitch, (room - left) / most);
  const side = Math.min(s.thing, pitch - 2);
  // The labels, the widest row and the counts stand together, in the middle of the panel.
  const block = left + most * pitch + s.count;
  const start = Math.max(edge, (width - block) / 2);
  const middle = start + left + (most * pitch) / 2;
  let y = top;
  const laid = places.map((place, i): LaidPlace => {
    const rowTop = y + over;
    y = rowTop + s.row + s.gap;
    const across = place.row.length * pitch;
    const x = middle - across / 2;
    const picks = place.row.map((choice, k): LaidPick => {
      const box: Box = { x: x + k * pitch, y: rowTop, width: pitch, height: s.row };
      const cell = { ...box, x: box.x + 2, width: pitch - 4 };
      return {
        id: choiceOfPlace(i + 1, choice),
        choice,
        box,
        stamp: stampIn(scene.things.get(choice), choice, cell, side),
      };
    });
    const labelled = labels[i] as number;
    const size = Math.min(s.label, (s.label * (room - left)) / Math.max(1, labelled));
    return {
      id: placePart(i + 1),
      n: i + 1,
      place,
      box: { x, y: rowTop, width: across, height: s.row },
      picks,
      count: { x: start + left + most * pitch, y: rowTop, width: s.count, height: s.row },
      label:
        place.label === null
          ? null
          : {
              x: start,
              y: beside ? rowTop + s.row / 2 : rowTop - 3 - s.label / 2,
              size: beside ? s.label : size,
              room: beside ? widest : width - edge - start,
              text: place.label,
            },
    };
  });
  return { laid, bottom: y - s.gap };
}

/** The orders of one set from a top, in centred lines, in the frame that holds them all. */
function layOrders(scene: ChoicesScene, width: number, top: number, on: Device) {
  const { order: o } = PLACE_SIZES[on];
  const orders = ordersOf(scene.choices);
  const tags = [...scene.things.values()].some(isTag);
  const each = tags ? o.thing * 2 : o.thing;
  const wide = scene.choices.places.length * (each + 2) + 2 * o.pad;
  const high = o.thing + 2 * o.pad;
  const room = width - 2 * SIZES[on].edge - 2 * o.between;
  const fits = Math.max(1, Math.floor((room + o.between) / (wide + o.between)));
  // Six of one line, or two lines of three: never a line of five over one.
  const perLine = fits >= orders.length ? orders.length : Math.min(fits, orders.length / 2);
  const across = perLine * (wide + o.between) - o.between;
  const left = (width - across) / 2;
  const laid = orders.map((choices, i): LaidOrder => {
    const box: Box = {
      x: left + (i % perLine) * (wide + o.between),
      y: top + o.between + Math.floor(i / perLine) * (high + o.between),
      width: wide,
      height: high,
    };
    const stamps = choices.map((choice, k) =>
      stampIn(
        scene.things.get(choice),
        choice,
        { x: box.x + o.pad + k * (each + 2) + 1, y: box.y, width: each, height: high },
        o.thing,
      ),
    );
    return { id: orderPart(i + 1), choices, box, stamps };
  });
  const lines = Math.ceil(orders.length / perLine);
  const box: Box = {
    x: left - o.between,
    y: top,
    width: across + 2 * o.between,
    height: lines * (high + o.between) + o.between,
  };
  return { box, orders: laid };
}

/** The panel laid for a scene of places at a width, with the foot's room where `foot`. */
export function placesLayout(
  scene: Scene & ChoicesScene,
  width: number,
  foot = false,
  hidden: readonly string[] = [],
  hosted = false,
): PlacesLayout {
  const on = device(width);
  const s = SIZES[on];
  const { button: b } = PLACE_SIZES[on];
  const rows = layRows(scene, width, s.top, on);
  let bottom = rows.bottom;
  let button: Box | null = null;
  if ((scene.open || scene.same) && !hosted) {
    const text = Math.max(...buttonTexts.map(usual)) * b.size;
    const wide = Math.min(width - 2 * s.edge, text + 3 * b.size);
    button = { x: (width - wide) / 2, y: bottom + b.above, width: wide, height: b.height };
    bottom = button.y + b.height;
  }
  let claim: Box | null = null;
  if (scene.suppose) {
    claim = { ...footAt(bottom + b.above / 2, width, on) };
    bottom = claim.y + claim.height;
  }
  let set: PlacesLayout["set"] = null;
  if (mayFrame(scene.choices) && (scene.same || scene.suppose)) {
    set = layOrders(scene, width, bottom + (claim === null ? b.above : 2), on);
    bottom = set.box.y + set.box.height;
  }
  const options = layOptions(scene, width, bottom, s, hidden, foot);
  bottom = options.bottom;
  return {
    device: on,
    width,
    height: bottom + (foot ? LINE[on].height + s.top : 0) + s.top,
    places: rows.laid,
    button,
    claim,
    set,
    options: options.laid,
    figures: options.figures,
    stamps: options.stamps,
    foot: foot ? footAt(bottom + s.top, width, on) : null,
  };
}
