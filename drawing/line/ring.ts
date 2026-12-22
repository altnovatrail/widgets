// The sizes of a round ring of things on a stage of a width: its radius, the side of its things and
// the room its names take under their pictures, so that no name lies on a neighbour's picture; an
// unseen ring's things by how far apart the places it draws are; and the ring again after its turn,
// beside the first where the stage has the width for two and else under it, an arrow from the one to
// the other. Nothing here names the DOM.
import type { Line } from "../../kinds/line/line.js";
import type { Point } from "../frame.js";
import { ABOVE, RADIUS, RING_MARGIN, RING_THING, type Spot } from "./layout.js";
import { MOST_THING, thingSize } from "./thing.js";
import { NAME, NAME_AFTER, NAME_GAP } from "./words.js";

/** The ring after its turn: its middle and its places as the first ring has them, and the arrow to it. */
export interface AfterLaid {
  readonly centre: Point;
  readonly spots: readonly Spot[];
  readonly arrow: { readonly from: Point; readonly to: Point };
}

export interface RingSizes {
  readonly centre: Point;
  readonly radius: number;
  readonly thing: number;
  readonly height: number;
  readonly names: { readonly off: number; readonly room: number } | undefined;
  readonly after?: Omit<AfterLaid, "spots">;
}

/** How far a ring with names keeps from the stage's sides: half the widest name and a little room. */
export const NAMED_EDGE = 32;
/** The room a name takes under its picture. */
export const NAME_LINE = NAME_GAP + NAME + NAME_AFTER;
/** The widest a name on a ring is written, and how much wider than its picture. */
export const NAME_ROOM = { most: 60, past: 10 } as const;
/** The least side of a ring's thing beside its names. */
const LEAST = 16;
/**
 * Two rings: the least width that lays them side by side, the room between them for the arrow, how
 * far a ring keeps from its half's edges, and the greatest radius, so that both stand on one sheet.
 */
export const TWICE = { wide: 500, between: 44, edge: 6, radius: 110, stacked: 84 } as const;
/** The arrow from the ring to the ring after its turn: its length. */
export const ARROW = 26;

/** How far apart two places of a ring lie on the stage, by their count of places apart. */
const chord = (radius: number, places: number, apart: number): number =>
  2 * radius * Math.sin((Math.PI * apart) / places);

/** The least distance between two places an unseen ring draws; its width where it draws one alone. */
export function unseenPitch(line: Pick<Line, "unseen" | "places">, radius: number): number {
  const shown = line.unseen ?? [];
  let least = 2 * radius;
  shown.forEach((a, i) => {
    for (const b of shown.slice(i + 1)) {
      least = Math.min(least, chord(radius, line.places, b - a));
    }
  });
  return least;
}

/** The width a name takes at most under a picture of a side, among neighbours a pitch apart. */
const nameRoomOf = (thing: number, pitch: number): number =>
  Math.min(NAME_ROOM.most, thing + NAME_ROOM.past, pitch - 2);

/**
 * The greatest side of a ring's pictures with a name under each that keeps every two neighbours
 * apart: side by side past their pictures and the wider name, or one under the other's name.
 * `drawn` is the places the ring draws, by their indices, every place where left out.
 */
export function namedThing(
  radius: number,
  places: number,
  drawn: readonly number[] = Array.from({ length: places }, (_, i) => i),
): number {
  const at = (i: number) => {
    const a = (2 * Math.PI * i) / places;
    return { x: radius * Math.sin(a), y: -radius * Math.cos(a) };
  };
  const pairs = drawn.flatMap((i, k) => drawn.slice(k + 1).map((j) => [at(i), at(j)] as const));
  const pitch = Math.min(2 * radius, ...pairs.map(([a, b]) => Math.hypot(a.x - b.x, a.y - b.y)));
  const fits = (side: number) =>
    pairs.every(([a, b]) => {
      const beside = (side + nameRoomOf(side, pitch)) / 2;
      return Math.abs(a.x - b.x) >= beside || Math.abs(a.y - b.y) >= side + NAME_LINE;
    });
  let side = MOST_THING;
  while (side > LEAST && !fits(side)) side -= 1;
  return side;
}

/**
 * The sizes of a round ring of things on a stage of a width: `raised` keeps room out from it for
 * posts, a cut's stroke and the jumper, `named` room under each picture for a name.
 */
export function thingsRing(
  line: Pick<Line, "places" | "first" | "unseen" | "after">,
  width: number,
  raised: boolean,
  named: boolean,
): RingSizes {
  const n = line.places;
  const twice = line.after !== null;
  const beside = twice && width >= TWICE.wide;
  const half = beside ? (width - TWICE.between) / 4 : width / 2;
  let radius = Math.min(RADIUS, half - (named && !raised ? NAMED_EDGE : RING_MARGIN));
  if (twice && !named) {
    // The things stand half their side out past the ring, at most their share of its radius.
    radius = (half - TWICE.edge) / (1 + RING_THING / 2);
  }
  if (twice) radius = Math.min(beside ? TWICE.radius : TWICE.stacked, radius);
  radius = Math.max(0, radius);
  const pitch = line.unseen === null ? chord(radius, n, 1) : unseenPitch(line, radius);
  const thing = named
    ? namedThing(
        radius,
        n,
        line.unseen?.map((place) => place - line.first),
      )
    : Math.min(thingSize(pitch), Math.floor(radius * RING_THING));
  const margin = raised ? RING_MARGIN : thing / 2 + ABOVE;
  const under = margin + (named ? NAME_LINE : 0);
  const names = named
    ? { off: thing / 2 + NAME_GAP + NAME / 2, room: nameRoomOf(thing, pitch) }
    : undefined;
  const high = margin + 2 * radius + under;
  const y = margin + radius;
  if (!twice) return { centre: { x: width / 2, y }, radius, thing, height: high, names };
  if (beside) {
    const x = width / 2 - TWICE.between / 2 - half;
    const from = { x: (width - ARROW) / 2, y };
    return {
      centre: { x, y },
      radius,
      thing,
      height: high,
      names,
      after: {
        centre: { x: width - x, y },
        arrow: { from, to: { x: from.x + ARROW, y } },
      },
    };
  }
  const top = high + ARROW;
  const x = width / 2;
  return {
    centre: { x, y },
    radius,
    thing,
    height: top + high,
    names,
    after: {
      centre: { x, y: top + y },
      arrow: { from: { x, y: high - ABOVE / 2 }, to: { x, y: high - ABOVE / 2 + ARROW } },
    },
  };
}
