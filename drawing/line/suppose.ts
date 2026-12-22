// What a supposition lays on the stage, worked out with no DOM: on each place the part is held
// against, the part's thing small at the thing's corner — out from the line and forward along it —
// on a disc of the stage's surface, so the thing given stays whole beside it; and a ring round the
// first place whose given thing is not the part's. Where every given thing agrees, the part goes
// round to the place to fill, which it leaves to the learner. A queue tried lays its names faded on
// the "?", each a whole thing with its name under it, and rings each place of the first clue it
// breaks; the solver's showings of a queue lay names faded the same way. The ways supposed of a
// line of gears ring the first gear that breaks the rule. A place supposed to be the one asked lays
// the part faded on the places to fill before it, and rings the place with its number. A run
// supposed is one dashed ring along the line, a piece on each line it takes, and a ring round each
// named thing on it.
import type { Thing } from "../../kinds/line/things.js";
import {
  type Box,
  beside,
  isOmitted,
  type Layout,
  labelRoom,
  loop,
  named,
  nameOf,
  type Point,
  shownNumber,
} from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import { NAME, NAME_GAP } from "./words.js";

/** The side of a supposed thing: a share of the thing on its place, but never under the least. */
export const SUPPOSED = { share: 0.4, least: 12 } as const;

/** How far the break's ring lies out from the thing on its place. */
export const BREAK_OUT = 3;

export interface SupposedLaid {
  /** Each supposed thing, centred on a point, at a side, on a disc of a radius. */
  readonly things: readonly {
    readonly at: Point;
    readonly side: number;
    readonly thing: Thing;
    readonly disc: number;
  }[];
  /** The ring round the place where the part breaks, or none. */
  readonly breaks?: { readonly at: Point; readonly r: number };
}

/** The side of a supposed thing beside a thing of a side. */
export const supposedSide = (thing: number): number =>
  Math.max(SUPPOSED.least, Math.round(thing * SUPPOSED.share));

/** Where a supposition lies on the stage: nothing where none is made. */
export function supposedLaid(shown: Picture, l: Layout): SupposedLaid {
  const supposed = shown.supposed;
  if (supposed === null) return { things: [] };
  const line = shown.line;
  const side = supposedSide(l.thing);
  // The corner a small thing's middle stands at, a tenth of it in from the thing's own corner.
  const corner = l.thing / 2 - side / 10;
  const things = supposed.laid.flatMap(({ place, thing: id }) => {
    const spot = l.spots[indexOf(line, place)];
    const thing = line.things.get(id);
    // A place a row laid in lines leaves out shows nothing supposed on it.
    if (spot === undefined || thing === undefined || isOmitted(l, indexOf(line, place))) return [];
    const { normal } = spot;
    const at = {
      x: spot.at.x + (normal.x - normal.y) * corner,
      y: spot.at.y + (normal.y + normal.x) * corner,
    };
    return [{ at, side, thing, disc: side / 2 + 2 }];
  });
  const index = supposed.breaks === null ? -1 : indexOf(line, supposed.breaks);
  const spot = index < 0 || isOmitted(l, index) ? undefined : l.spots[index];
  return spot === undefined
    ? { things }
    : { things, breaks: { at: spot.at, r: l.thing / 2 + BREAK_OUT } };
}

/**
 * A name laid faded on a place: the thing at its place's point and side, its name where it is
 * written and the width it may take, and the ground of the stage's colour under both, as wide as
 * the slot less 2 px, so a thing the learner put on the place does not show through.
 */
export interface Faded {
  readonly at: Point;
  readonly side: number;
  readonly thing: Thing;
  readonly name?: { readonly at: Point; readonly text: string; readonly room: number };
  readonly ground: Box;
}

/** The ground of a name laid faded on a place, as high as the thing and, where one is written, its name. */
export function groundOf(l: Layout, at: Point, named: boolean): Box {
  const room = l.names?.room ?? l.thing;
  return {
    x: at.x - Math.max(room, l.thing) / 2,
    y: at.y - l.thing / 2 - 1,
    width: Math.max(room, l.thing),
    height: l.thing + 2 + (named ? NAME_GAP + NAME : 0),
  };
}

/** A thing of the line laid faded on a place, by its ID; undefined off the line or with no such thing. */
export function faded(shown: Picture, l: Layout, place: number, id: string): Faded | undefined {
  const spot = l.spots[indexOf(shown.line, place)];
  const thing = shown.line.things.get(id);
  if (spot === undefined || thing === undefined) return undefined;
  const name = nameOf(thing);
  const names = l.names;
  const written =
    name === undefined || names === undefined
      ? undefined
      : { at: { x: spot.at.x, y: spot.at.y + names.off }, text: name, room: names.room };
  return {
    at: spot.at,
    side: l.thing,
    thing,
    ground: groundOf(l, spot.at, written !== undefined),
    ...(written === undefined ? {} : { name: written }),
  };
}

export interface TriedLaid {
  /** Each name tried on a "?", faded over what the place holds. */
  readonly names: readonly Faded[];
  /** The rings round the places of the first clue the queue breaks, none where it keeps every clue. */
  readonly rings: readonly { readonly at: Point; readonly r: number }[];
}

/**
 * The ring round the first gear whose way supposed breaks the rule, past its teeth as a ring round a
 * thing is past the thing; none where no ways are supposed or every gear keeps the rule. The ways
 * themselves lie faded on the gears' hubs, as gears.ts draws them.
 */
export function waysBreak(
  shown: Picture,
  l: Layout,
): { readonly at: Point; readonly r: number } | undefined {
  const breaks = shown.gears?.supposed?.breaks ?? null;
  const spot = breaks === null ? undefined : l.spots[indexOf(shown.line, breaks)];
  return spot === undefined || l.gear === undefined
    ? undefined
    : { at: spot.at, r: l.gear.outer + BREAK_OUT };
}

export interface PlacedLaid {
  /** Each thing the part laid on puts on a place to fill, faded. */
  readonly things: readonly Faded[];
  readonly ring: { readonly at: Point; readonly r: number };
  /** The place's number, where the line writes numbers, and the room that keeps others clear of it. */
  readonly number?: { readonly at: Point; readonly text: string; readonly room: number };
}

/** Where a place supposed lies on the stage; undefined where none is, or the step hides it. */
export function placedLaid(shown: Picture, l: Layout): PlacedLaid | undefined {
  const { placed, line } = shown;
  const spot = placed === null ? undefined : l.spots[indexOf(line, placed.place)];
  if (placed === null || spot === undefined) return undefined;
  const written = line.numbers !== "none" && (l.names === undefined || !named(line));
  return {
    things: placed.laid.flatMap(({ place, thing }) => faded(shown, l, place, thing) ?? []),
    ring: { at: spot.at, r: l.thing / 2 + BREAK_OUT },
    ...(written
      ? {
          number: {
            at: beside(spot, -l.numberOff),
            text: String(shownNumber(line, spot.number)),
            room: labelRoom(line, l.shape),
          },
        }
      : {}),
  };
}

/** How far a run's ring lies out from its things, clear of the rings round those with names. */
export const RUN_OUT = BREAK_OUT + 3;
/** How far a ring round a named thing on a run is lifted, so that it stays off the name under it. */
const LIFT = 2;

export interface RunLaid {
  /** The ring round the run, as an SVG path's data. */
  readonly outline: string;
  /** The rings round the named things on it. */
  readonly rings: readonly { readonly at: Point; readonly r: number }[];
}

/** Where a run supposed lies on the stage; undefined where none is, or the step hides its places. */
export function runLaid(shown: Picture, l: Layout): RunLaid | undefined {
  const { run, line } = shown;
  if (run === null) return undefined;
  const last = Math.min(indexOf(line, run.to), l.spots.length - 1);
  const from = indexOf(line, run.from);
  if (from > last) return undefined;
  const out = l.thing / 2 + RUN_OUT;
  // Under a row with names the ring goes round them too, down to its hairline.
  const under = l.names === undefined ? out : l.names.off + NAME / 2 + 1;
  const [across, down] = [(out + under) / 2, (under - out) / 2];
  const spots = l.spots.map((spot) => ({ ...spot, at: beside(spot, -down) }));
  // Along the row the ring ends short of the next thing's middle, so that who is out of it is seen.
  const beyond = Math.min(out, Math.max(l.thing / 2, l.pitch / 2) + 1);
  const outline = loop({ ...l, spots }, from, last, across, beyond, 8);
  const rings = run.named.flatMap((place) => {
    const spot = l.spots[indexOf(line, place)];
    return spot === undefined ? [] : [{ at: beside(spot, LIFT), r: l.thing / 2 + BREAK_OUT - 1 }];
  });
  return outline === undefined ? undefined : { outline, rings };
}

/** Where a queue tried lies on the stage: nothing where none is tried. */
export function triedLaid(shown: Picture, l: Layout): TriedLaid {
  const tried = shown.tried;
  if (tried === null) return { names: [], rings: [] };
  const line = shown.line;
  const names = tried.laid.flatMap(({ place, name }) => faded(shown, l, place, name) ?? []);
  const rings = (tried.breaks?.places ?? []).flatMap((place) => {
    const spot = l.spots[indexOf(line, place)];
    return spot === undefined ? [] : [{ at: spot.at, r: l.thing / 2 + BREAK_OUT }];
  });
  return { names, rings };
}
