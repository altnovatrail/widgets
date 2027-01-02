// Where the panel of games lays a game on places, in CSS pixels, from the scene and the width, top
// to bottom: the line of whose turn it is or what two squares are lit; the squares, in a row with
// the room of an arc under them where partners are lit, round a ring or in a board; the button of
// the opponent's own turn, where it begins; and the line that says whose colour is whose and which
// squares are out. The room is the scene's alone, so nothing moves as a game goes.
import { ANSWER } from "../../kinds/games/parts.js";
import { countOf, type Places } from "../../kinds/games/places.js";
import { saysTurn } from "../../kinds/games/placesParts.js";
import type { PlacesScene } from "../../kinds/games/placesScene.js";
import { type Device, device } from "../cards/picture.js";
import type { Box, Point, Size } from "../frame.js";
import { SIZES } from "./layout.js";

/** The sizes of the squares and of the line under them, in CSS px. */
export interface PlacesSizes {
  /** A square of a row or a board at most, and the height a board's squares keep within. */
  readonly cell: number;
  readonly tall: number;
  /** A square of a ring to eight and past it, and the room between two at least. */
  readonly seat: number;
  readonly small: number;
  readonly apart: number;
  /** The room of an arc under a row. */
  readonly arc: number;
  /** A square's number, and the line under the squares: its height, its type and a sample's side. */
  readonly number: number;
  readonly legend: {
    readonly height: number;
    readonly size: number;
    readonly sample: number;
    readonly gap: number;
  };
}

export const PLACES: Readonly<Record<Device, PlacesSizes>> = {
  phone: {
    ...{ cell: 52, tall: 176, seat: 38, small: 32, apart: 4, arc: 26, number: 17 },
    legend: { height: 20, size: 13, sample: 13, gap: 12 },
  },
  ipad: {
    ...{ cell: 68, tall: 272, seat: 54, small: 46, apart: 6, arc: 40, number: 22 },
    legend: { height: 44, size: 17, sample: 18, gap: 22 },
  },
};

/** The room the line under the squares takes at most, for the undo and reset beside it. */
const LEGEND = 330;

export interface PlacesLayout extends Size {
  readonly of: "places";
  readonly device: Device;
  readonly turn: Box | null;
  /** The squares from the first. */
  readonly squares: readonly Box[];
  /** The circle the squares of a ring stand on. */
  readonly ring: { readonly centre: Point; readonly radius: number } | null;
  /** How deep an arc between two partners of a row may hang; 0 where the squares have another line. */
  readonly arc: number;
  readonly answer: Box | null;
  /** The opponent's turn in place of the learner's undo: the right end of both, at their middle. */
  readonly undo: Point | null;
  readonly legend: Box;
}

/** The corners of the squares of a ring of a radius about 0, the first at its top, as a clock goes. */
const round = (count: number, radius: number): readonly Point[] =>
  Array.from({ length: count }, (_, i) => {
    const turn = (2 * Math.PI * i) / count;
    return { x: radius * Math.sin(turn), y: -radius * Math.cos(turn) };
  });

/** The least radius, in whole pixels, at which no two neighbours of a ring come nearer than told. */
function radiusOf(count: number, pitch: number): number {
  let radius = pitch;
  const clear = (): boolean => {
    const at = round(count, radius);
    return at.every((p, i) => {
      const next = at[(i + 1) % count] as Point;
      return Math.max(Math.abs(p.x - next.x), Math.abs(p.y - next.y)) >= pitch;
    });
  };
  while (!clear()) radius++;
  return radius;
}

const inRing = (count: number, width: number, top: number, s: PlacesSizes) => {
  const side = count > 8 ? s.small : s.seat;
  const radius = radiusOf(count, side + s.apart);
  const centre = { x: width / 2, y: top + radius + side / 2 };
  return {
    ring: { centre, radius },
    squares: round(count, radius).map(({ x, y }) => ({
      x: centre.x + x - side / 2,
      y: centre.y + y - side / 2,
      width: side,
      height: side,
    })),
  };
};

function inRows(places: Places, width: number, top: number, edge: number, s: PlacesSizes): Box[] {
  const [rows, columns] =
    places.of === "board" ? [places.rows, places.columns] : [1, countOf(places)];
  const side = Math.min(s.cell, s.tall / rows, (width - 2 * edge) / columns);
  const left = (width - columns * side) / 2;
  return Array.from({ length: rows * columns }, (_, i) => ({
    x: left + (i % columns) * side,
    y: top + Math.floor(i / columns) * side,
    width: side,
    height: side,
  }));
}

/**
 * The panel laid for a scene at a width: without the opponent's button where a step hides it, its
 * room kept, and, `hosted`, on a child's task whose touches the host takes, without that room.
 */
export function placesLayout(
  scene: PlacesScene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): PlacesLayout {
  const on = device(width);
  const { edge, top: head, gap, turn: t, button: b } = SIZES[on];
  const s = PLACES[on];
  const { places, starts } = scene.ground;
  let top = head;
  let turn: Box | null = null;
  if (saysTurn(scene)) {
    const own = Math.min(t.widest, width - 2 * edge);
    turn = { x: (width - own) / 2, y: top, width: own, height: t.height };
    top += t.height + gap;
  }
  const { ring, squares } =
    places.of === "ring"
      ? inRing(places.count, width, top, s)
      : { ring: null, squares: inRows(places, width, top, edge, s) };
  let bottom = Math.max(...squares.map(({ y, height }) => y + height));
  const arc = places.of === "row" && scene.plays.has("partner") ? s.arc : 0;
  bottom += arc + gap;
  const covers = scene.plays.has("cover") && !hosted;
  let answer: Box | null = null;
  if (covers && starts === "other") {
    const own = Math.min(b.otherMost, width - 2 * edge);
    const at = { x: (width - own) / 2, y: bottom, width: own, height: b.height };
    answer = hidden.includes(ANSWER) ? null : at;
    bottom += b.height + gap;
  }
  const { height } = s.legend;
  const aside = covers && width - 2 * edge >= LEGEND + 2 * b.undo;
  return {
    of: "places",
    device: on,
    width,
    height: bottom + height + head,
    turn,
    squares,
    ring,
    arc,
    answer,
    undo: aside ? { x: width - edge, y: bottom + height / 2 } : null,
    legend: { x: edge, y: bottom, width: width - 2 * edge, height },
  };
}
