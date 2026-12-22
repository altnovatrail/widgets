// What a ring draws of its own, worked out with no DOM: the lines through its middle, short of the
// things they join; the crosses on the places crossed out; the start and the way of a count or a
// pass, as the statement's picture marks them; the ring after its turn, with what each place holds;
// and the answer of a ring's goal, read off the scene — the place that answers ringed, the line to
// the opposite place, the places a jumper lands on or a count takes numbered in order, the thing a
// turn puts on the "?" laid faded, and the thing among the options that answers framed.
import type { Scene } from "../../kinds/line/kind.js";
import type { Line } from "../../kinds/line/line.js";
import { afterPart } from "../../kinds/line/ring.js";
import { isRound, type RoundOptions } from "../../kinds/line/round.js";
import { ASKED, type Held } from "../../kinds/line/things.js";
import { placeRingAt, type Ring } from "./clear.js";
import { beside, isOmitted, LABEL, type Layout, nameOf, type Point, type Spot } from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import { ANSWER_OUT } from "./rule.js";
import { type Faded, groundOf } from "./suppose.js";
import { heldName, type Language, text } from "./text.js";

/** A stroke from a point to another. */
export type Stroke = readonly [Point, Point];

/** What the drawing lays on a ring, and on the ring after its turn. */
export interface RoundLaid {
  readonly chords: readonly Stroke[];
  /** The strokes of the crosses on the places crossed out, two a cross. */
  readonly crosses: readonly Stroke[];
  /** The place a count or a pass starts on, ringed, where no jumper stands there to say so. */
  readonly start?: { readonly at: Point; readonly r: number };
  /** The way of a count round the ring's middle, or the first pass, each a path and its head. */
  readonly way?: Arrow;
  readonly after?: {
    readonly centre: Point;
    readonly arrow: Arrow;
    readonly things: readonly AfterThing[];
  };
}

export interface Arrow {
  readonly path: string;
  readonly head: string;
}

/** What a place of the ring after its turn shows; null where the scene does not tell it. */
export interface AfterThing {
  readonly place: number;
  readonly at: Point;
  readonly held: Held;
  readonly name?: { readonly at: Point; readonly text: string; readonly room: number };
  readonly number?: { readonly at: Point; readonly text: string };
}

/** How far a line through the middle stops short of the things it joins, and a pass's arrow. */
const SHORT = 5;
/** How far a cross's strokes reach from a place's middle: a share of its thing, or on a bare place. */
const CROSS = { share: 0.44, bare: 9 } as const;
/** The radius of the arrow of a count's way, as a share of the ring's, and how far round it goes. */
const WAY = { share: 0.3, sweep: 1.5 * Math.PI } as const;
const HEAD = 10;
/** The least radius of the ring round the place a count starts on, where it holds no thing. */
const START = 9;

const round = (v: number): number => Math.round(v * 100) / 100;
const pt = (p: Point): string => `${round(p.x)} ${round(p.y)}`;
const move = (p: Point, angle: number, by: number): Point => ({
  x: p.x + Math.cos(angle) * by,
  y: p.y + Math.sin(angle) * by,
});

/** An arrow's head at a point, pointing along an angle, as an SVG path's data. */
function headAt(tip: Point, angle: number): string {
  const back = [angle + Math.PI - 0.5, angle + Math.PI + 0.5].map((a) => move(tip, a, HEAD));
  return `M ${[tip, ...back].map(pt).join(" L ")} Z`;
}

/** A straight arrow from a point to another. */
function arrow(from: Point, to: Point): Arrow {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  return { path: `M ${pt(from)} L ${pt(move(to, angle, -HEAD / 2))}`, head: headAt(to, angle) };
}

/** A start's mark round a place: clear of the number inside the ring, or of the name under a picture. */
export const startRing = (l: Layout, spot: Spot): { readonly at: Point; readonly r: number } => ({
  at: spot.at,
  r: Math.max(START, l.thing / 2 + (l.names === undefined ? 2 : 1)),
});

/** How far into the ring a place takes the room: to its number, to a name that may lie there, or its thing. */
function inner(l: Layout, spot: Spot): number {
  if (l.labelled[l.spots.indexOf(spot)] === true) return l.numberOff + LABEL / 2;
  return l.names === undefined ? l.thing / 2 : l.names.off + LABEL / 2;
}

/** The stroke between two places' things, short of both; none where they stand too close for one. */
function across(l: Layout, a: Spot, b: Spot): Stroke | undefined {
  const angle = Math.atan2(b.at.y - a.at.y, b.at.x - a.at.x);
  const [from, to] = [inner(l, a) + SHORT, inner(l, b) + SHORT];
  if (Math.hypot(b.at.x - a.at.x, b.at.y - a.at.y) <= from + to + 2 * HEAD) return undefined;
  return [move(a.at, angle, from), move(b.at, angle, -to)];
}

/** The room a number of a place keeps clear of an arrow, from its middle. */
const CLEAR = LABEL / 2 + 4;
/** How far an arrow bows towards the ring's middle, in shares of the way there, the straight one first. */
const BOWS = [0, 0.2, 0.4, 0.6, 0.8, 1] as const;

/**
 * The arrow of the first pass between two places, short of both: straight, or bowed towards the
 * ring's middle as little as keeps it off the numbers of the places it passes, by which a learner
 * counts, and off their things; none where the two stand too close for one.
 */
function passOf(l: Layout, a: Spot, b: Spot): Arrow | undefined {
  const straight = across(l, a, b);
  if (straight === undefined) return undefined;
  const mid = { x: (a.at.x + b.at.x) / 2, y: (a.at.y + b.at.y) / 2 };
  for (const bow of BOWS) {
    const by = { x: mid.x + (l.centre.x - mid.x) * bow, y: mid.y + (l.centre.y - mid.y) * bow };
    const towards = (spot: Spot) => {
      const angle = Math.atan2(by.y - spot.at.y, by.x - spot.at.x);
      return move(spot.at, angle, inner(l, spot) + SHORT);
    };
    const [from, to] = [towards(a), towards(b)];
    const on = Array.from({ length: 33 }, (_, i) => {
      const t = i / 32;
      const u = 1 - t;
      return {
        x: u * u * from.x + 2 * u * t * by.x + t * t * to.x,
        y: u * u * from.y + 2 * u * t * by.y + t * t * to.y,
      };
    });
    const off = (p: Point, room: number) =>
      on.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= room);
    const clear = l.spots.every(
      (spot, i) =>
        isOmitted(l, i) ||
        ((l.labelled[i] !== true || off(beside(spot, -l.numberOff), CLEAR)) &&
          off(spot.at, l.thing / 2)),
    );
    if (!clear) continue;
    if (bow === 0) break;
    const angle = Math.atan2(to.y - by.y, to.x - by.x);
    return {
      path: `M ${pt(from)} Q ${pt(by)} ${pt(move(to, angle, -HEAD / 2))}`,
      head: headAt(to, angle),
    };
  }
  return arrow(...straight);
}

/** The way of a count: most of a circle about the ring's middle from its top, its head at its end. */
function wayRound(l: Layout, clockwise: boolean): Arrow {
  const r = l.radius * WAY.share;
  const sign = clockwise ? 1 : -1;
  const top = -Math.PI / 2;
  const end = top + sign * WAY.sweep;
  const tip = move(l.centre, end, r);
  return {
    path: `M ${pt(move(l.centre, top, r))} A ${round(r)} ${round(r)} 0 1 ${clockwise ? 1 : 0} ${pt(tip)}`,
    head: headAt(move(tip, end + (sign * Math.PI) / 2, HEAD / 2), end + (sign * Math.PI) / 2),
  };
}

/**
 * The goal of a ring of a scene, whose answer the solver's showing lays and whose start and way the
 * stage marks; or why there is none: no goal, or a goal of another kind.
 */
export function roundGoal(scene: Scene): RoundOptions | "no-goal" | "no-rule" {
  if (scene.goal === null) return "no-goal";
  return isRound(scene.goal.goal.name) ? (scene.goal.options as RoundOptions) : "no-rule";
}

/** What a place holds after the turn, laid as a place of the first ring is. */
function afterThings(shown: Picture, l: Layout): readonly AfterThing[] {
  const line = shown.line;
  return (l.after?.spots ?? []).map((spot, i) => {
    const held = line.after?.[i] ?? null;
    const name = nameOf(held === null ? undefined : line.things.get(held));
    return {
      place: spot.number,
      at: spot.at,
      held,
      ...(name === undefined || l.names === undefined
        ? {}
        : {
            name: {
              at: { x: spot.at.x, y: spot.at.y + l.names.off },
              text: name,
              room: l.names.room,
            },
          }),
      ...(l.labelled[i] === true
        ? { number: { at: beside(spot, -l.numberOff), text: String(spot.number) } }
        : {}),
    };
  });
}

/**
 * The arrow of the first pass from where a goal starts and the place it lands on; none where the
 * goal gives no step, or where the ring does not draw that place or has it next to the start.
 */
function firstPass(
  line: Line,
  l: Layout,
  given: NonNullable<RoundOptions["given"]>,
): { readonly to: number; readonly arrow: Arrow } | undefined {
  if (given.step === undefined) return undefined;
  const n = line.places;
  const from = indexOf(line, given.from);
  const by = given.way === "clockwise" ? given.step : n - given.step;
  const at = (from + by) % n;
  if (isOmitted(l, at)) return undefined;
  const to = l.spots[at] as Spot;
  const arrow = passOf(l, l.spots[from] as Spot, to);
  return arrow === undefined ? undefined : { to: to.number, arrow };
}

/** What a ring draws of its own at a state, by the scene's goal where it is a ring's. */
export function roundLaid(shown: Picture, l: Layout, goal: RoundOptions | undefined): RoundLaid {
  const line = shown.line;
  const spotOf = (place: number) => l.spots[indexOf(line, place)] as Spot;
  const chords = line.chords.flatMap(([a, b]) => {
    const stroke = across(l, spotOf(a), spotOf(b));
    return stroke === undefined ? [] : [stroke];
  });
  const reach = l.thing > 0 ? l.thing * CROSS.share : CROSS.bare;
  const crosses = shown.out.flatMap((place): Stroke[] => {
    const { at } = spotOf(place);
    return [-1, 1].map((k) => [
      { x: at.x - reach, y: at.y - k * reach },
      { x: at.x + reach, y: at.y + k * reach },
    ]);
  });
  const given = shown.jumper === undefined ? goal?.given : undefined;
  let marks: Pick<RoundLaid, "start" | "way"> = {};
  if (given !== undefined && l.radius > 0) {
    marks = {
      start: startRing(l, spotOf(given.from)),
      way: firstPass(line, l, given)?.arrow ?? wayRound(l, given.way === "clockwise"),
    };
  }
  return {
    chords,
    crosses,
    ...marks,
    ...(l.after === undefined
      ? {}
      : {
          after: {
            centre: l.after.centre,
            arrow: arrow(l.after.arrow.from, l.after.arrow.to),
            things: afterThings(shown, l),
          },
        }),
  };
}

/** Where the answer of a ring's goal lies on the stage. */
export interface RoundAnswered {
  readonly chord?: Stroke;
  readonly rings: readonly Ring[];
  /** The order of the places landed on or taken, each on a disc at its place's corner. */
  readonly numbers: readonly { readonly at: Point; readonly text: string }[];
  /** The thing a turn puts on the "?" of the ring after it, faded. */
  readonly thing?: Faded;
}

/** The radius of the disc a number of an order stands on. */
export const ORDER = 8;

/**
 * The answer of a ring's goal laid on its places: the place that answers ringed, where the ring
 * draws it; the line to the opposite place; the places landed on, each once, or taken, numbered in
 * order — a pass that comes to a place again numbers none, as two numbers there would tell nothing
 * —; and after a turn the thing on the "?".
 */
export function roundAnswer(shown: Picture, l: Layout, goal: RoundOptions): RoundAnswered {
  const { answer, witness } = goal;
  const line = shown.line;
  const drawn = (place: number): Spot | undefined => {
    const i = indexOf(line, place);
    return isOmitted(l, i) ? undefined : l.spots[i];
  };
  const place = "place" in answer ? answer.place : null;
  const spot = place === null ? undefined : drawn(place);
  let chord: Stroke | undefined;
  if ("across" in witness) {
    const [a, b] = witness.across.map(drawn);
    if (a !== undefined && b !== undefined) chord = across(l, a, b);
  }
  const order =
    "landed" in witness ? witness.landed : "left" in witness ? witness.left : ([] as number[]);
  const once = new Set(order).size === order.length ? order : [];
  // The one last left never leaves, so it has no number among those who do.
  const taken = once.length === line.places ? once.slice(0, -1) : once;
  // At its thing's corner; on a bare ring outside it, as the place's number stands inside.
  const label = (spot: Spot): Point =>
    l.thing > 0
      ? { x: spot.at.x + l.thing / 2, y: spot.at.y - l.thing / 2 }
      : beside(spot, ORDER + 4);
  return {
    ...(chord === undefined ? {} : { chord }),
    rings:
      spot === undefined
        ? []
        : [placeRingAt(l, spot.at, Math.max(START, l.thing / 2 + ANSWER_OUT + 1))],
    numbers: taken.flatMap((one, i) => {
      const on = drawn(one);
      return on === undefined ? [] : [{ at: label(on), text: String(i + 1) }];
    }),
    ...turnedThing(line, l, goal),
  };
}

/** The thing a turn puts on the "?", faded over it, with the ground that hides the "?". */
function turnedThing(line: Line, l: Layout, goal: RoundOptions): Pick<RoundAnswered, "thing"> {
  const { answer, witness } = goal;
  const spot = l.after?.spots[line.after?.indexOf(ASKED) ?? -1];
  const thing = "thing" in answer ? line.things.get(answer.thing) : undefined;
  if (!("turn" in witness) || spot === undefined || thing === undefined) return {};
  const name = nameOf(thing);
  return {
    thing: {
      at: spot.at,
      side: l.thing,
      thing,
      ground: groundOf(l, spot.at, false),
      ...(name === undefined || l.names === undefined
        ? {}
        : {
            name: {
              at: { x: spot.at.x, y: spot.at.y + l.names.off },
              text: name,
              room: l.names.room,
            },
          }),
    },
  };
}

/**
 * What a ring draws of its own, in words for one who does not see it: the places an unseen ring
 * shows, and never its count of places, which the goal may ask; the lines through its middle; where
 * a count or a pass starts and its way, where the drawing marks them, and where the first pass lands,
 * where its arrow is drawn; and what the ring after its turn is told to hold.
 */
export function roundSaid(
  shown: Picture,
  l: Layout,
  goal: RoundOptions | string,
  lang: Language,
): readonly string[] {
  const { line } = shown;
  const said = text(lang);
  const given = typeof goal === "string" || shown.jumper !== undefined ? undefined : goal.given;
  const pass = given === undefined || l.radius === 0 ? undefined : firstPass(line, l, given);
  return [
    ...(line.unseen === null ? [] : [said.unseen(line.unseen.join(", "))]),
    ...line.chords.map(([a, b]) => said.chord(a, b)),
    ...(given === undefined ? [] : [said.counts(given.from, given.way === "clockwise")]),
    ...(given === undefined || pass === undefined ? [] : [said.firstPass(given.from, pass.to)]),
    ...(line.after === null ? [] : [said.turned]),
    ...(line.after ?? []).flatMap((held, i) =>
      held === null ? [] : [`${said.after(line.first + i, heldName(held, line.things, lang))}.`],
    ),
  ];
}

/** The place of the ring after its turn a part's ID names, by its index; -1 where it names none. */
export const afterIndex = (l: Layout, id: string): number =>
  l.after?.spots.findIndex((spot) => afterPart(spot.number) === id) ?? -1;
