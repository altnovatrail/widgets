// What the panel of cards lays for a scene of things, worked out from the scene and the width
// alone: a thing's card at a size of its own, the picture of the line's set it names,
// how many cards a line of a holder takes, how many holders stand side by side, and the sizes of
// each holder's light backdrop, which `drawing/holders.ts` draws as figures in its box. Nothing
// here names the DOM: the drawing lays the figures.

import type { Card, Group, Holder } from "../../kinds/cards/scene.js";
import { pictures } from "../../kinds/line/things.js";
import type { HolderSizes } from "../holders.js";
import type { Drawn } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import type { Device } from "./picture.js";

/** The sizes of things and their holders in CSS px, on one device. */
export interface ThingSize {
  /** A thing's card, square. */
  readonly side: number;
  /** From a card's left edge to the next one's in a line, and from a line's top to the next. */
  readonly pitch: number;
  /** The room a card leaves round its picture. */
  readonly inset: number;
  /** The type of a number written on a card. */
  readonly number: number;
  /** The room a holder's backdrop leaves round its things. */
  readonly pad: number;
  /** Between two holders side by side. */
  readonly gap: number;
  /** How far a tree's trunk reaches below its crown. */
  readonly trunk: number;
  /** A card's corners. */
  readonly corner: number;
}

/**
 * The sizes the lesson of counting lays: on a phone a card of 28 on a pitch of 32 and its number
 * 11 px, so two holders of a phone's sheet of 306 take four things to a line, three take three and
 * a group of 20 alone three lines, nine to a line; on an iPad a card of 44 on a pitch of 50.
 */
export const THING_SIZES: Readonly<Record<Device, ThingSize>> = {
  phone: { side: 28, pitch: 32, inset: 2, number: 11, pad: 2, gap: 3, trunk: 6, corner: 6 },
  ipad: { side: 44, pitch: 50, inset: 3, number: 14, pad: 8, gap: 16, trunk: 10, corner: 8 },
};

/** The fewest things a line of a holder takes, so that holders stand side by side only while it holds. */
export const LEAST_IN_LINE = 3;

/** Whether a card is a thing, drawn by its picture. */
export const isThing = (card: Card): boolean => card.picture !== null;

/** Whether a group is one of things in a holder: every card of it a thing. */
export const isThings = (group: Group): boolean =>
  group.cards.length > 0 && group.cards.every(isThing);

const known: ReadonlySet<string> = new Set(pictures);

/**
 * The figures of a thing's picture in a square of 100 by 100, as the line draws it; none for a name
 * the set lacks, whose card is drawn as its face alone.
 */
export function thingDrawn(card: Card): readonly Drawn[] {
  const name = card.picture;
  if (name === null || !known.has(name)) return [];
  return thingFigures({ picture: name as (typeof pictures)[number] });
}

/** How many things a line of a holder takes within a width. */
export function perLine(width: number, on: Device): number {
  const t = THING_SIZES[on];
  return Math.max(1, Math.floor((width - 2 * t.pad + t.pitch - t.side) / t.pitch));
}

/** The width each of a count of holders side by side has within a width. */
export const share = (count: number, width: number, on: Device): number =>
  (width - THING_SIZES[on].gap * (count - 1)) / count;

/**
 * How many holders stand side by side in a line within a width: as many of those given as still
 * take three things to a line each, one at least.
 */
export function holdersInLine(count: number, width: number, on: Device): number {
  for (let n = count; n > 1; n -= 1) {
    if (perLine(share(n, width, on), on) >= LEAST_IN_LINE) return n;
  }
  return 1;
}

/** How far a holder's backdrop reaches below the box its things take: a tree's trunk alone. */
export const below = (holder: Holder | null, on: Device): number =>
  holder === "tree" ? THING_SIZES[on].trunk : 0;

/** The sizes of a holder's figures on a device: its rim, lid or edge, and a tree's trunk. */
export const holderSizes = (on: Device): HolderSizes => ({
  edge: on === "phone" ? 3 : 5,
  trunk: THING_SIZES[on].trunk,
});
