// Where the line lies on the widget's stage, in CSS pixels: each place's point and the side its
// post stands out to, by the line's shape — a row, upright, a round ring or a ring with corners —
// and the stage's width, a row of things in slots kept for its room, a line of posts beside the row
// of options with its posts on their places and the box under them; the side of a thing on a place,
// and of a post's picture; a queue's names under their pictures; which places carry their number,
// and how far from it, a queue's none; the target each place takes a touch in, and the frame of the
// gap between two neighbouring places; the row of options under the line; a line of gears, a gear
// on each place and the panel of ways under them, as gears.ts lays them; the path along the line
// from one place to another, and the outline round a run of places; the room of the braces over a
// row, as braces.ts lays them, and of the tiles of its steps, as steps.ts does; a row with signs in one
// line or two, as signs.ts lays it; a jumper's hop; and the
// camera's framing of parts, with its scale between the stage and the screen. A row whose end a
// lesson's step hides is laid whole and shows its first places alone, so no place moves when the
// next step shows the rest; a thing among the options or a way of the panel it hides leaves its
// cell empty, and the box or the panel hidden whole, or a line of the box at its bottom, takes no
// room, so the stage grows at its bottom alone. A long row laid in lines puts its lines one under
// another, each as a row of things is laid, a half slot past each line's end for the gap to the
// next line, its last place numbered, and the lines it leaves out one mark of three dots between
// those shown. A row that writes no numbers and would lay its places closer than a target takes on
// a narrow stage turns ten a line, each place where the row has it; one that goes on past its last
// place turns whole copies of its part a line, so that no line cuts a copy. Nothing here names the DOM.
import type { Run } from "../../kinds/line/braces.js";
import type { Line } from "../../kinds/line/line.js";
import { linesOf, omitted } from "../../kinds/line/lines.js";
import type { Body } from "../../kinds/line/look.js";
import {
  boxHidden,
  boxPart,
  holdsThings,
  lettered,
  poleInner,
  waysShown,
} from "../../kinds/line/parts.js";
import { patternOf } from "../../kinds/line/pattern.js";
import { unseenAt } from "../../kinds/line/ring.js";
import { type Thing, UNTOLD } from "../../kinds/line/things.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { eased } from "../panel.js";
import { type BoxLaid, boxLayout, nameCell, nameRoom, shownBox, type Wide } from "./box.js";
import { type BraceLaid, ringBraces, rowBraces, rowRoom } from "./braces.js";
import { type GearSize, gearsLayout, shownWays, type WaysLaid } from "./gears.js";
import { type ListsLaid, listsLayout } from "./lists.js";
import { type LogSize, logSize, logStrip } from "./log.js";
import { arcsRoom } from "./pairs.js";
import { type AfterLaid, thingsRing, unseenPitch } from "./ring.js";
import { type SignsLaid, signsLayout } from "./signs.js";
import { stepsRoom, tileBox } from "./steps.js";
import { FIGURE, figureSize, labelOff, thingSize } from "./thing.js";
import { LEAST_NAME, NAME, NAME_AFTER, NAME_GAP, untoldCell, wordsWidth } from "./words.js";

export { drawnAsPosts, holdsThings, lettered } from "../../kinds/line/parts.js";
export {
  type Box,
  boxAround,
  type Fit,
  fitOf,
  framing,
  onScreen,
  onStage,
  type Point,
  type View,
  whole,
} from "../frame.js";

/** A place where it lies: its number, its point, and the unit vector its post stands out along. */
export interface Spot {
  readonly number: number;
  readonly at: Point;
  readonly normal: Point;
}

/** How the line is drawn: a row left to right, upright from the bottom, a circle, or a figure. */
export type Shape = "row" | "upright" | "round" | "figure";

export interface Layout {
  readonly shape: Shape;
  /** The stage's size, the line within it. */
  readonly width: number;
  readonly height: number;
  /** The places in order, the first first. */
  readonly spots: readonly Spot[];
  /** The ring's centre, and its radius where it is round; the stage's middle and 0 otherwise. */
  readonly centre: Point;
  readonly radius: number;
  /** The least distance between neighbouring places. */
  readonly pitch: number;
  /** The side of a thing on a place, by the pitch; 0 where the line's places hold none. */
  readonly thing: number;
  /** How far a place's number lies from it, to the side away from the post, clear of its thing. */
  readonly numberOff: number;
  /** Whether each place's number is written beside it. */
  readonly labelled: readonly boolean[];
  /** How far a thing reaches out from its place, half its side: posts, the jumper and targets stand past it. */
  readonly out: number;
  /** The side of a post's picture, standing on its place; 0 where a post is a bare post. */
  readonly picture: number;
  /** How far a post reaches out from its place's thing, its picture or its bare length. */
  readonly post: number;
  /**
   * Whether the frame of a gap runs from the middle of one place to the middle of the next, with the
   * room for a hop over it kept over the things: a row of figures of squares that are no parts, of
   * things under braces, or of posts a learner hops along.
   */
  readonly strides?: true;
  /** How far under its places a row of things draws its line, a hairline; 0 on every other line. */
  readonly under: number;
  /**
   * The row of a notebook's letters under a row of things' numbers, where a thing of the line has a
   * letter or the scene keeps room for them: how far under the places the letters' middle lies, and
   * their size; kept whatever the state, so that the row and the box stay where they are as places
   * are filled.
   */
  readonly letters?: { readonly off: number; readonly size: number };
  /**
   * A queue's names under their pictures, on a row or a round ring whose things have names: how far
   * under the places the names' middle lies, and the width a name may take, its slot less 2 px. A
   * queue writes no number of a place: the child counts from the front, and a number would give
   * away every answer of "in which place?".
   */
  readonly names?: { readonly off: number; readonly room: number };
  /**
   * The row of options under the line, where the line has one and a lesson's step shows a thing of
   * it: its cells those of the things shown alone, in the box's order, each where it lies with
   * nothing hidden, its lines down to the last that holds one.
   */
  readonly box?: BoxLaid;
  /** Every brace of the line, over its row or inside its ring; none where it has none. */
  readonly braces?: readonly BraceLaid[];
  /** A line of gears: their size, every gear's the same. */
  readonly gear?: GearSize;
  /** The panel of ways under a line of gears, where a lesson's step shows a way of it. */
  readonly ways?: WaysLaid;
  /** A long row of things laid in lines, where the scene lays it so or a narrow stage turns it. */
  readonly lines?: LinesLaid;
  /** The middle of the sign that a row of things goes on past its last place, where it does. */
  readonly onward?: Point;
  /** Lists of numbers: each one's words and its whole box. */
  readonly lists?: ListsLaid;
  /** Whether a row keeps the room of the arcs over the pairs its cards are joined in. */
  readonly arcs?: true;
  /** How wide a card of a row with signs takes a touch, whose sign stands beside it. */
  readonly touch?: number;
  /** Whether a row keeps the room of the tiles of its steps, which its gaps are framed by. */
  readonly tiles?: true;
  /** A line drawn as a log or a pole: its size. */
  readonly log?: LogSize;
  /** Which places an unseen ring or a pole leaves out of the drawing, by their indices, where it is one. */
  readonly unseen?: readonly boolean[];
  /** The ring again after its turn, where the scene draws it. */
  readonly after?: AfterLaid;
}

/** A long row of things laid in lines. */
export interface LinesLaid {
  /** The width of a place's slot along a line. */
  readonly slot: number;
  /** The lines laid, each by the indices of its first place and its last, in order. */
  readonly rows: readonly (readonly [number, number])[];
  /** How many places of the first line stand before the slot the next lines start at. */
  readonly lead: number;
  /** The places left out, by their indices, and the middle of the mark laid for them; null where none are. */
  readonly omitted: { readonly from: number; readonly to: number; readonly at: Point } | null;
}

/** The room beside an open line, and round a ring, for the posts, the jumper's hops and the words. */
export const MARGIN = 32;
export const RING_MARGIN = 64;
/**
 * How far apart a row's places lie before it gives up its margin for them, down to the least, which
 * holds the widest ring of a mark round an end: a place then takes a finger on a phone's sheet, where
 * a fence of eleven stands.
 */
export const ROW_LEAST = { pitch: 27, margin: 22 } as const;
/** A row's line lies this far down a stage this high. */
export const ROW_Y = 80;
export const ROW_HEIGHT = 124;
/** An upright line's places lie this far apart, closer where so many would pass the span. */
export const UPRIGHT_PITCH = 40;
export const UPRIGHT_SPAN = 540;
/** A round ring's greatest radius, and the greatest height of a figure's. */
export const RADIUS = 150;
export const FIGURE_HEIGHT = 300;
/** The least side of a pointer's target that WCAG 2.2 asks, in CSS pixels. */
export const TARGET = 24;
/**
 * A round ring of posts that plays no post, cut or jump, as the lesson of posts and gaps sizes it
 * beside the row of options: its radius on a phone's sheet, `narrow`, and on an iPad's, `wide`,
 * along a line between them and held beyond, so that no width steps; and the room it keeps past its
 * posts' tops from the stage's edges.
 */
export const POSTS_RING = { narrow: 298, least: 54, wide: 630, most: 92, edge: 6 } as const;
/**
 * How far under a row's braces the tops of its things keep, for the marks' rings, and of its posts,
 * for the numbers they are counted by; and how far in from a ring's numbers, or from its things or
 * line where it writes none, the braces inside it keep.
 */
export const UNDER_BRACE = { rings: 12, counts: 18, numbers: 9, bare: 8 } as const;
/** How far the spacing and its unit lie out past the posts' tops. */
export const UNIT_OFF = 10;
/**
 * A row of things: its widest slot, how far its slots keep from the stage's sides, the room above
 * its things for the marks' rings — or for posts, a cut's stroke and the jumper where the scene
 * plays them —, and how far under its things the hairline lies.
 */
export const SLOT = 64;
/** The places a line holds of a row a narrow stage turns: a child counts them in tens. */
export const TURNED = 10;
/** The widest slot of a long row laid in lines, less, so that its lines stay close under each other. */
export const LINES_SLOT = 52;
export const SLOT_EDGE = 5;
export const ABOVE = 18;
export const RAISED = 56;
export const HAIR = 5;
/**
 * The room a row of figures or one under braces keeps over a hop's top, for half its stroke: a host
 * draws a hop over a gap as half a circle on the top of the gap's frame, as wide as the frame.
 */
export const HOP_OVER = 4;
/** A thing on a round ring is at most this share of the ring's radius: on a phone's sheet, 200 across. */
export const RING_THING = 6 / 17;
/** The least side of the frame of a gap between two places along the line. */
export const GAP_LEAST = 12;
/** The greatest side of a place's target along the line, so that a long gap is no target. */
export const REACH = 48;
/** How far a place's target reaches out to its post's side, and to the other. */
export const OUT = 44;
export const IN = 20;
/** A post's length, the jumper's radius and how far out from the line it stands. */
export const POST = 30;
/**
 * A post's picture: its greatest side, and its least; the room it keeps from its neighbours', and
 * its share of a round ring's radius; and how far it stands off its place, as a bare post does.
 */
export const POST_PICTURE = { most: 44, least: 16, room: 6, ring: 0.5, off: 2 } as const;
export const JUMPER = { radius: 11, lift: 16 } as const;
/** The size of the numbers of places, and the room a digit takes at it. */
export const LABEL = 12;
export const DIGIT = 7.2;
/** How far a number lies from its place, to the side away from the post. */
export const LABEL_OFF = 18;
/**
 * A notebook's letters: their least and greatest size, a share of a thing's side between them, so
 * that a phone's row of twelve writes them 16 px high and a wide stage 22; and the room between the
 * places' numbers and the letters, and under the letters.
 */
export const LETTER = { least: 16, most: 22, share: 0.6, gap: 3, after: 2 } as const;
/** The room a path's numbers take under the numbers of a row of things' places. */
const PATH_ROOM = 15 + LABEL / 2 + 2;
/**
 * The mark of the lines a long row leaves out: the room it adds between two lines, in whose middle,
 * the room of a path's numbers over it too, it stands; its three dots' radius, and how far apart
 * they lie.
 */
export const OMITTED = { room: 20, dot: 2.5, apart: 8 } as const;

/**
 * The sign that a row goes on past its last place, three dots along the line: the share of a slot
 * it takes past the last place's, their radius, and how far apart they lie, never past the room.
 */
export const ONWARD = { room: 0.6, dot: 2, apart: 6 } as const;

/** How far apart the dots of the sign that a row goes on lie, by the row's slot. */
export const onwardApart = (l: Layout): number => Math.min(ONWARD.apart, l.pitch * 0.17);

/**
 * Where the keys' cursor lands from an item to another, by their indices: past the places a row
 * laid in lines, an unseen ring or a pole leaves out, the way it goes, as the eye steps over the mark; else
 * where it goes.
 */
export const pastOmitted = (l: Layout, from: number, to: number, key?: string): number => {
  if (l.unseen?.[to] === true) {
    // Round a ring the cursor goes on the way the key takes it, from its first place on where the
    // key is Home and back from its last where it is End.
    const n = l.spots.length;
    const back = key === "End" || (key !== "Home" && to === (from + n - 1) % n);
    let at = to;
    while (l.unseen[at] === true) at = (at + (back ? n - 1 : 1)) % n;
    return at;
  }
  const off = l.lines?.omitted;
  if (off == null || to < off.from || to > off.to) return to;
  // A view the step cuts within the places left out ends at them: the cursor stays where it is.
  const past = to > from ? off.to + 1 : off.from - 1;
  return past < l.spots.length ? past : from;
};

/** The item the keys' cursor starts on, by its index: the first place drawn. */
export const firstItem = (l: Layout): number => Math.max(0, l.unseen?.indexOf(false) ?? 0);

/** Whether a place, by its index, is one a row laid in lines, an unseen ring or a pole leaves out, which nothing draws. */
export const isOmitted = (l: Layout, index: number): boolean => {
  if (l.unseen?.[index] === true) return true;
  const off = l.lines?.omitted;
  return off != null && index >= off.from && index <= off.to;
};

/** The size of a notebook's letters under a row of things of a side. */
export const letterSize = (thing: number): number =>
  Math.min(LETTER.most, Math.max(LETTER.least, Math.round(thing * LETTER.share)));

/** The room a row of letters takes under a row of things' numbers, none where it has none. */
export const letterRoom = (letters: Layout["letters"]): number =>
  letters === undefined ? 0 : letters.size + LETTER.gap + LETTER.after;

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100];

const add = (a: Point, b: Point, k = 1): Point => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const length = (a: Point): number => Math.hypot(a.x, a.y);
const unit = (a: Point): Point => {
  const l = length(a);
  return l === 0 ? { x: 0, y: -1 } : { x: a.x / l, y: a.y / l };
};

/** The shape a line is drawn in. */
export function shapeOf(line: Line): Shape {
  if (line.closed) return line.sides === null ? "round" : "figure";
  return line.vertical ? "upright" : "row";
}

/**
 * The corners of a polygon whose sides have the lengths given, all on one circle, so that equal
 * sides make a square and a pair of each a rectangle; where no such polygon closes, the longest
 * side as long as the others together, the corners of a regular one. In units of the lengths.
 */
export function corners(sides: readonly number[]): Point[] {
  const total = sides.reduce((sum, side) => sum + side, 0);
  const longest = Math.max(...sides);
  if (2 * longest >= total) {
    return sides.map((_, i) => {
      const a = (2 * Math.PI * i) / sides.length;
      return { x: Math.cos(a), y: Math.sin(a) };
    });
  }
  const angle = (side: number, r: number) => 2 * Math.asin(Math.min(1, side / (2 * r)));
  const sum = (r: number, skip = -1) =>
    sides.reduce((s, side, i) => (i === skip ? s : s + angle(side, r)), 0);
  const at = sides.indexOf(longest);
  // The centre inside the polygon where the sides' angles at the least radius go round the circle
  // or more; else outside it, the longest side's angle the others' together.
  const inside = sum(longest / 2) >= 2 * Math.PI;
  const off = (r: number) => (inside ? sum(r) - 2 * Math.PI : sum(r, at) - angle(longest, r));
  let low = longest / 2;
  let high = total * 10;
  for (let i = 0; i < 200; i++) {
    const mid = (low + high) / 2;
    // inside: the angles fall as the radius grows; outside, the difference rises.
    if (off(mid) > 0 === inside) low = mid;
    else high = mid;
  }
  const r = (low + high) / 2;
  const points: Point[] = [];
  let phi = 0;
  sides.forEach((side, i) => {
    points.push({ x: r * Math.cos(phi), y: r * Math.sin(phi) });
    phi += !inside && i === at ? -angle(side, r) : angle(side, r);
  });
  return points;
}

// A figure's corners turned so that its first side runs right along its top, laid clockwise on
// the screen, and fitted into a box.
function placeFigure(points: readonly Point[], width: number, height: number): Point[] {
  const [p0, p1] = points as [Point, Point];
  const a = Math.atan2(p1.y - p0.y, p1.x - p0.x);
  const [c, s] = [Math.cos(-a), Math.sin(-a)];
  let turned = points.map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
  const middle = turned.reduce((m, p) => add(m, p, 1 / turned.length), { x: 0, y: 0 });
  if (middle.y < (turned[0] as Point).y) turned = turned.map((p) => ({ x: p.x, y: -p.y }));
  const xs = turned.map((p) => p.x);
  const ys = turned.map((p) => p.y);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [bw, bh] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const k = Math.min(width / (bw || 1), height / (bh || 1));
  const dx = (width - bw * k) / 2;
  return turned.map((p) => ({ x: dx + (p.x - x0) * k, y: (p.y - y0) * k }));
}

/** The air between two numbers of places side by side. */
const LABEL_GAP = 6;

/** The room a place's number takes along the line, the largest number's. */
export function labelRoom(line: Line, shape: Shape): number {
  if (shape === "upright") return LABEL + 4;
  const largest = line.numbers === "back" ? line.places : line.first + line.places - 1;
  return String(largest).length * DIGIT + LABEL_GAP;
}

/**
 * The number written at a place: its own, or counted from the line's last place where the line is
 * numbered from the back, the last 1.
 */
export const shownNumber = (line: Line, place: number): number =>
  line.numbers === "back" ? line.first + line.places - place : place;

/**
 * Which places carry their number: the first, then every number a multiple of the least step that
 * keeps the numbers apart, and an open line's last, which takes the place of the one before it
 * where both would not fit; counted from the last place where the line is numbered from the back,
 * and none where it is numbered not at all. A line under braces numbers their ends first, by
 * `bracedLabels`.
 */
export function labels(line: Line, pitch: number, room: number): boolean[] {
  const n = line.places;
  if (line.numbers === "none") return Array.from({ length: n }, () => false);
  if (line.braces !== null) return bracedLabels(line, line.braces.runs, pitch);
  if (line.numbers === "back") {
    return labels({ ...line, first: 1, numbers: "front" }, pitch, room).reverse();
  }
  const step = STEPS.find((k) => k * pitch >= room) ?? n;
  const shown: number[] = [0];
  const apart = (a: number, b: number) => Math.abs(a - b) * pitch >= room;
  for (let i = 1; i < n; i++) {
    const number = line.first + i;
    if (number % step !== 0 || !apart(i, shown.at(-1) as number)) continue;
    if (line.closed && !apart(n, i)) continue;
    shown.push(i);
  }
  const last = n - 1;
  if (!line.closed && shown.at(-1) !== last) {
    if (!apart(last, shown.at(-1) as number) && shown.length > 1) shown.pop();
    if (apart(last, shown.at(-1) as number)) shown.push(last);
  }
  return Array.from({ length: n }, (_, i) => shown.includes(i));
}

/**
 * Which places of a line under braces carry their number: the ends of every brace first, since a
 * statement tells a run by them, "from the 2nd lantern to the 6th", and a child who cannot find the
 * 2 cannot start; then the line's first and an open line's last, then each number a multiple of the
 * least step that keeps numbers of one digit apart. Each stands only where it is clear of those
 * before it, by the width of the two numbers themselves, so that a narrow row of ten writes 1 to 9
 * though two numbers of two digits would touch there.
 */
function bracedLabels(line: Line, runs: readonly Run[], pitch: number): boolean[] {
  const n = line.places;
  const digits = (i: number) => String(shownNumber(line, line.first + i)).length;
  const shown = new Set<number>();
  const clear = (a: number, b: number) => {
    const off = Math.abs(a - b);
    const places = line.closed ? Math.min(off, n - off) : off;
    return places * pitch >= ((digits(a) + digits(b)) / 2) * DIGIT + LABEL_GAP;
  };
  const step = STEPS.find((k) => k * pitch >= DIGIT + LABEL_GAP) ?? n;
  const rest = Array.from({ length: n }, (_, i) => i).filter(
    (i) => shownNumber(line, line.first + i) % step === 0,
  );
  const ends = runs.flatMap((run) => [run.from - line.first, run.to - line.first]);
  for (const i of [...ends, 0, ...(line.closed ? [] : [n - 1]), ...rest]) {
    if ([...shown].every((other) => other !== i && clear(other, i))) shown.add(i);
  }
  return Array.from({ length: n }, (_, i) => shown.has(i));
}

/** The name a thing carries, a child's or an animal's in a queue; none where it has none. */
export const nameOf = (thing: Thing | undefined): string | undefined =>
  thing !== undefined && "picture" in thing ? thing.name : undefined;

/** Whether a line names a figure of squares, for which its row's slots are wider. */
const holdsFigures = (line: Line): boolean =>
  [...line.things.values()].some((thing) => "figure" in thing);

/**
 * Whether a row's gaps are framed from the middle of one place to the middle of the next: a row of
 * figures, whose steps from stage to stage a child hops, and a row under braces, whose gaps a child
 * hops to count them; between two things of either only a few pixels lie. Where a figure's squares
 * are parts, those are what a finger takes, and the gaps stay between them.
 */
const strides = (line: Line): boolean =>
  !line.squares && (holdsFigures(line) || line.braces !== null);

/** The room over a row of things in slots of a width, from their tops, for the marks' rings and hops. */
const overThings = (line: Line, slot: number): number =>
  strides(line) ? Math.max(ABOVE, slot / 2 + HOP_OVER) : ABOVE;

/** Whether a row writes words under its things: its things' names, or those of its ends. */
const wordsUnder = (line: Line): boolean => line.endWords || named(line);

/**
 * Whether a row of things turns on a stage of a width, ten places a line: where it writes no numbers
 * of its places and one line of them would lie closer than a target takes. A row with numbers keeps
 * one line, as each line's end would need its own, and so does one with a notebook's letters.
 * `goesOn` counts the room of the sign that the row goes on.
 */
export function turns(line: Line, width: number, goesOn = false): boolean {
  const numbered = line.numbers !== "none" && (line.numbers !== null || !named(line));
  if (numbered || line.notebook || lettered(line) || line.braces !== null) return false;
  // The steps make a row over it, which a turn would cut.
  if (line.steps !== null) return false;
  // The room counts as places do, so a row that grows into it keeps each place where it was.
  const slots = Math.max(line.places, line.room);
  const pitch = Math.max(0, width - 2 * SLOT_EDGE) / (slots + (goesOn ? ONWARD.room : 0));
  const { lead, each } = turnedLines(line, goesOn);
  return pitch < TARGET && slots > each + lead;
}

/**
 * How a turned row is laid: how many places a line takes, and how many stand before the first line's.
 * Ten, as a child counts them, the thing a queue stands before, on place 0, none of them; or, of a
 * row that goes on past its last place by a part that repeats, the most whole copies of it that ten
 * places hold, from its first place whatever its number, since a line that cut a copy would show
 * another part.
 */
function turnedLines(
  line: Line,
  goesOn: boolean,
): { readonly lead: number; readonly each: number } {
  const pattern = goesOn ? patternOf(line) : "";
  if (typeof pattern !== "string" && "part" in pattern.rule) {
    return { lead: 0, each: TURNED - (TURNED % pattern.rule.part.length) };
  }
  return { lead: line.first === 0 ? 1 : 0, each: TURNED };
}

/** Whether a line is a queue for the drawing: a thing of it has a name. */
export const named = (line: Line): boolean =>
  [...line.things.values()].some((thing) => nameOf(thing) !== undefined);

/**
 * Where the line lies on a stage of a width, in CSS pixels. `raised` keeps room out from a row or a
 * ring of things for posts, a cut's stroke and the jumper, where the scene plays them or has posts;
 * `posts` lays a line of things as posts, where its scene is drawn so, `drawnAsPosts`; `still` lays
 * such a line round a ring at `POSTS_RING`'s size, where the scene plays no post, cut or jump.
 * `hidden` is a lesson's step's hidden parts, of which the layout reads the row of options and its
 * things, and the panel of ways and its ways. `goesOn` keeps room past an open row of things for
 * the sign that it goes on.
 */
export function layout(
  line: Line,
  width: number,
  raised = line.posts.length > 0,
  posts = false,
  still = false,
  hidden: readonly string[] = [],
  goesOn = false,
): Layout {
  if (line.gears !== null && !line.closed) return gearLine(line, width, hidden);
  if (line.body !== null) return logLayout(line, line.body, width, hidden);
  if (line.lists !== null) return listsStage(line, listsLayout(line, line.lists, width), hidden);
  if (line.signs) return signsStage(line, signsLayout(line, width, goesOn), width, hidden);
  const shape = shapeOf(line);
  const n = line.places;
  const number = (i: number) => line.first + i;
  // A line of posts whose things are the row of options alone is laid as posts, its box under it.
  const holds = holdsThings(line) && !posts;
  // An open line is laid for its room, so a line that grows into it keeps each place where it was.
  const slots = Math.max(n, line.room);
  let spots: Spot[];
  let height: number;
  let centre: Point;
  let radius = 0;
  let thing: number | undefined;
  let under = 0;
  let letters: Layout["letters"];
  let names: Layout["names"];
  let onward: Point | undefined;
  let after: AfterLaid | undefined;
  if (
    shape === "row" &&
    holds &&
    (line.lines !== null || (!raised && turns(line, width, goesOn)))
  ) {
    return linesLayout(line, width, hidden, goesOn);
  }
  if (shape === "row" && holds) {
    // Each place in the middle of a slot, the slots side by side and centred.
    const all = slots + (goesOn ? ONWARD.room : 0);
    const drawn = holdsFigures(line);
    const s = Math.min(drawn ? FIGURE.slot : SLOT, Math.max(0, width - 2 * SLOT_EDGE) / all);
    thing = drawn ? figureSize(s) : thingSize(s);
    const over = Math.max(
      overThings(line, s),
      line.pairs ? arcsRoom(line) : 0,
      line.steps === null ? 0 : stepsRoom,
    );
    const y = thing / 2 + (raised ? Math.max(RAISED, over) : over);
    const x0 = (width - all * s) / 2;
    if (goesOn) onward = { x: x0 + (n + ONWARD.room / 2) * s, y };
    spots = Array.from({ length: n }, (_, i) => ({
      number: number(i),
      at: { x: x0 + (i + 0.5) * s, y },
      normal: { x: 0, y: -1 },
    }));
    under = thing / 2 + HAIR;
    // A queue writes each name under its picture, and its hairline under the names.
    if (wordsUnder(line)) {
      names = { off: thing / 2 + NAME_GAP + NAME / 2, room: s - 2 };
      under = thing / 2 + NAME_GAP + NAME + NAME_AFTER;
    }
    // Under the hairline the places' numbers, under them the notebook's letters where a thing has
    // one or the scene keeps room for them, and under those a path's numbers.
    if (line.notebook || lettered(line)) {
      const size = letterSize(thing);
      letters = { off: under + 4 + LABEL + LETTER.gap + size / 2, size };
    }
    height = y + under + 4 + LABEL + PATH_ROOM + letterRoom(letters);
    centre = { x: width / 2, y };
  } else if (shape === "row") {
    const margin = rowMargin(width, slots);
    const s = (width - 2 * margin) / (slots - 1);
    spots = Array.from({ length: n }, (_, i) => ({
      number: number(i),
      at: { x: margin + i * s, y: ROW_Y },
      normal: { x: 0, y: -1 },
    }));
    height = ROW_HEIGHT;
    centre = { x: width / 2, y: ROW_Y };
  } else if (shape === "upright") {
    const s = Math.min(UPRIGHT_PITCH, UPRIGHT_SPAN / (slots - 1));
    const x = width / 2 - MARGIN;
    spots = Array.from({ length: n }, (_, i) => ({
      number: number(i),
      at: { x, y: MARGIN + (slots - 1 - i) * s },
      normal: { x: 1, y: 0 },
    }));
    height = (slots - 1) * s + 2 * MARGIN;
    centre = { x, y: height / 2 };
  } else if (shape === "round" && posts && still && line.braces === null) {
    // Above the ring its posts' reach and the unit over them, under it the reach: no hop or cut.
    radius = postsRadius(width, n);
    const reach = postReach(line, ringPitch(radius, n), radius);
    const top = reach + (line.unit === null ? 0 : UNIT_OFF + LABEL) + POSTS_RING.edge;
    centre = { x: width / 2, y: top + radius };
    spots = ringSpots(centre, radius, n, number);
    height = top + 2 * radius + reach + POSTS_RING.edge;
  } else if (shape === "round" && holds) {
    const laid = thingsRing(line, width, raised, named(line));
    ({ centre, radius, thing, height, names } = laid);
    spots = ringSpots(centre, radius, n, number);
    if (laid.after !== undefined) {
      after = { ...laid.after, spots: ringSpots(laid.after.centre, radius, n, number) };
    }
  } else if (shape === "round") {
    radius = Math.max(0, Math.min(RADIUS, width / 2 - RING_MARGIN));
    centre = { x: width / 2, y: RING_MARGIN + radius };
    spots = ringSpots(centre, radius, n, number);
    height = 2 * (RING_MARGIN + radius);
  } else {
    const sides = line.sides as readonly number[];
    const room = Math.max(0, width - 2 * RING_MARGIN);
    const placed = placeFigure(corners(sides), room, Math.min(room, FIGURE_HEIGHT)).map((p) =>
      add(p, { x: RING_MARGIN, y: RING_MARGIN }),
    );
    centre = placed.reduce((m, p) => add(m, p, 1 / placed.length), { x: 0, y: 0 });
    height = Math.max(...placed.map((p) => p.y)) + RING_MARGIN;
    // Each side's outward normal: of its two, the one away from the figure's middle.
    const normals = placed.map((p, i) => {
      const d = unit(sub(placed[(i + 1) % placed.length] as Point, p));
      const out = { x: d.y, y: -d.x };
      const mid = add(p, d);
      return length(sub(add(mid, out), centre)) >= length(sub(mid, centre))
        ? out
        : { x: -out.x, y: -out.y };
    });
    spots = [];
    sides.forEach((side, k) => {
      const from = placed[k] as Point;
      const to = placed[(k + 1) % placed.length] as Point;
      for (let t = 0; t < side; t++) {
        const normal =
          t === 0
            ? unit(
                add(normals[k] as Point, normals[(k + sides.length - 1) % sides.length] as Point),
              )
            : (normals[k] as Point);
        spots.push({
          number: number(spots.length),
          at: add(from, sub(to, from), t / side),
          normal,
        });
      }
    });
  }
  let pitch = Number.POSITIVE_INFINITY;
  const pairs = line.closed ? n : n - 1;
  for (let i = 0; i < pairs; i++) {
    const a = spots[i] as Spot;
    const b = spots[(i + 1) % n] as Spot;
    pitch = Math.min(pitch, length(sub(b.at, a.at)));
  }
  // The braces of a row take room over it, past what its own top leaves free.
  let braces: Layout["braces"];
  if (line.braces !== null && shape === "row") {
    const y = (spots[0] as Spot).at.y;
    const post = postReach(line, pitch, 0) + UNDER_BRACE.counts;
    const room = holds && !raised ? UNDER_BRACE.rings : post;
    // The hops over a row's gaps go under its braces, whatever else the scene plays there.
    const hops = holds && strides(line) ? overThings(line, pitch) : 0;
    const reach = (thing ?? 0) / 2 + Math.max(room, hops);
    const xOf = (place: number) => (spots[place - line.first] as Spot).at.x;
    const down = { x: 0, y: Math.max(0, rowRoom(line, xOf, width) + reach - y) };
    braces = rowBraces(line, xOf, width, y + down.y - reach);
    spots = spots.map((spot) => ({ ...spot, at: add(spot.at, down) }));
    centre = add(centre, down);
    height += down.y;
    if (onward !== undefined) onward = add(onward, down);
  }
  // The hops over a row of posts take room over their tops, the spacing's words over the hops.
  if (line.hops) {
    const y = (spots[0] as Spot).at.y;
    const top = Math.max(TARGET, postReach(line, pitch, 0)) + pitch / 2;
    const over = line.unit === null ? HOP_OVER : UNIT_OFF + LABEL / 2 + 1;
    const down = { x: 0, y: Math.max(0, top + over - y) };
    spots = spots.map((spot) => ({ ...spot, at: add(spot.at, down) }));
    centre = add(centre, down);
    height += down.y;
  }
  // The places an unseen ring draws lie as far apart as they are, not as its places would.
  const unseen =
    line.unseen === null ? undefined : spots.map((spot) => unseenAt(line, spot.number));
  if (line.unseen !== null) pitch = unseenPitch(line, radius);
  const side = holds ? (thing ?? thingSize(pitch)) : 0;
  // A row of things writes its numbers under its hairline; another line clear of its things.
  const written = names === undefined || shape === "row" ? 0 : NAME_GAP + NAME + NAME_AFTER;
  const numberOff =
    under > 0 ? under + 4 + LABEL / 2 : holds ? labelOff(side, LABEL_OFF) + written : LABEL_OFF;
  if (line.braces !== null && shape === "round") {
    const bare = line.numbers === "none";
    const inner = bare ? side / 2 + UNDER_BRACE.bare : numberOff + UNDER_BRACE.numbers;
    braces = ringBraces(line, { centre, radius, inner });
  }
  // The numbers of a ring lie inside it, where the room between them is less.
  const inner = shape === "round" && radius > 0 ? (pitch * (radius - numberOff)) / radius : pitch;
  const box = line.box.length > 0 ? boxLaid(line, boxOf(line, width, height), hidden) : undefined;
  const picture = line.post === null ? 0 : postPicture(pitch, radius);
  return {
    shape,
    width,
    height: box?.bottom ?? height,
    spots,
    centre,
    radius,
    pitch,
    thing: side,
    numberOff,
    // A queue writes no number where the line names none: the child counts from the front, and a
    // number would give away every "in which place?". An unseen ring numbers each place it draws.
    labelled:
      unseen !== undefined
        ? unseen.map((off) => !off && line.numbers !== "none")
        : names === undefined || line.numbers !== null || !named(line)
          ? labels(line, inner, labelRoom(line, shape))
          : Array.from({ length: n }, () => false),
    out: side / 2,
    picture,
    post: picture > 0 ? POST_PICTURE.off + picture : POST,
    ...(line.hops || (shape === "row" && holds && strides(line)) ? { strides: true } : {}),
    under,
    ...(letters === undefined ? {} : { letters }),
    ...(names === undefined ? {} : { names }),
    ...(box === undefined ? {} : { box }),
    ...(onward === undefined ? {} : { onward }),
    ...(braces === undefined ? {} : { braces }),
    ...(unseen === undefined ? {} : { unseen }),
    ...(after === undefined ? {} : { after }),
    ...(line.pairs ? { arcs: true } : {}),
    ...(line.steps === null ? {} : { tiles: true }),
  };
}

/**
 * A row with signs as a stage: one line or two of a row laid in lines, so that the keys go along
 * them, no number of a place written, and the row of options under them.
 */
function signsStage(
  line: Line,
  signs: SignsLaid,
  width: number,
  hidden: readonly string[],
): Layout {
  const { slot, thing, height, onward } = signs;
  const box = line.box.length > 0 ? boxLaid(line, boxOf(line, width, height), hidden) : undefined;
  return {
    shape: "row",
    width,
    height: box?.bottom ?? height,
    spots: signs.spots.map((at, i) => ({ number: line.first + i, at, normal: { x: 0, y: -1 } })),
    centre: { x: width / 2, y: height / 2 },
    radius: 0,
    pitch: slot,
    thing,
    numberOff: 0,
    labelled: signs.spots.map(() => false),
    out: thing / 2,
    picture: 0,
    post: POST,
    under: thing / 2 + HAIR,
    lines: { slot, rows: signs.rows, lead: 0, omitted: null },
    arcs: true,
    touch: signs.touch,
    ...(box === undefined ? {} : { box }),
    ...(onward === undefined ? {} : { onward }),
  };
}

/**
 * Lists of numbers as a stage: each list's places a line of a row laid in lines, so that the keys go
 * along a list and from one to the other, no number of a place written, and the row of options under
 * them.
 */
function listsStage(line: Line, lists: ListsLaid, hidden: readonly string[]): Layout {
  const { slot, thing, height } = lists;
  const width = 2 * ((lists.boxes[0]?.x ?? 0) + (lists.boxes[0]?.width ?? 0) / 2);
  const each = line.places / lists.boxes.length;
  const box = line.box.length > 0 ? boxLaid(line, boxOf(line, width, height), hidden) : undefined;
  return {
    shape: "row",
    width,
    height: box?.bottom ?? height,
    spots: lists.spots.map((at, i) => ({ number: line.first + i, at, normal: { x: 0, y: -1 } })),
    centre: { x: width / 2, y: height / 2 },
    radius: 0,
    pitch: slot,
    thing,
    numberOff: 0,
    labelled: lists.spots.map(() => false),
    out: thing / 2,
    picture: 0,
    post: POST,
    under: thing / 2 + HAIR,
    lines: {
      slot,
      rows: lists.boxes.map((_, k) => [k * each, (k + 1) * each - 1] as const),
      lead: 0,
      omitted: null,
    },
    lists,
    ...(box === undefined ? {} : { box }),
  };
}

/**
 * A long row of things laid in lines on a stage of a width: a line's places in slots side by side,
 * as many as a line holds and half a slot more past its end, for the gap to the next line; the
 * lines one under another, a path's numbers under each and the marks' rings of the next in one
 * room; the lines left out one mark between those shown; each line's last place numbered; the row
 * of options under the last line. The sign that the row goes on stands in the half slot past its
 * last place. A row a narrow stage turns is laid so too, ten a line or whole
 * copies of its part, the thing on place 0 before the
 * first and the next lines under its ten, its words under their things and no number written.
 */
function linesLayout(
  line: Line,
  width: number,
  hidden: readonly string[],
  goesOn: boolean,
): Layout {
  const turned = line.lines === null ? turnedLines(line, goesOn) : null;
  const lines = line.lines ?? { each: turned?.each ?? TURNED, omit: null };
  const lead = turned?.lead ?? 0;
  const each = lines.each;
  // A turned row keeps its slots as wide as the stage has them, for the targets of its places, less
  // the room of the sign that it goes on.
  const all = lead + each + (line.lines === null && !goesOn ? 0 : 0.5);
  const s = Math.min(LINES_SLOT, Math.max(0, width - 2 * SLOT_EDGE) / all);
  const thing = thingSize(s);
  const x0 = (width - all * s) / 2;
  const words = line.lines === null && wordsUnder(line);
  const under = thing / 2 + (words ? NAME_GAP + NAME + NAME_AFTER : HAIR);
  // A turned row writes no number, so a path's stand straight under its hairline.
  const numberOff = line.lines === null ? under - 5 : under + 4 + LABEL / 2;
  const high = thing / 2 + numberOff + LABEL / 2 + PATH_ROOM;
  const index = (place: number) => place - line.first;
  const rows: (readonly [number, number])[] = [];
  const spots: Spot[] = [];
  const labelled: boolean[] = [];
  let top = ABOVE;
  let mark: Point | undefined;
  const row = { places: line.places - lead, first: line.first + lead };
  for (const [tenth, to] of linesOf(row, lines)) {
    // The place before the tens opens the first line, its ten one slot on, as every line's.
    const from = tenth === row.first ? line.first : tenth;
    if (omitted(lines, from)) {
      if (mark === undefined) {
        mark = { x: x0 + (each * s) / 2, y: top + (OMITTED.room - PATH_ROOM) / 2 };
        top += OMITTED.room;
      }
      for (let place = from; place <= to; place++) {
        spots.push({ number: place, at: mark, normal: { x: 0, y: -1 } });
        labelled.push(false);
      }
      continue;
    }
    const y = top + thing / 2;
    for (let place = from; place <= to; place++) {
      const at = { x: x0 + (lead + place - tenth + 0.5) * s, y };
      spots.push({ number: place, at, normal: { x: 0, y: -1 } });
      labelled.push(place === to && line.lines !== null && line.numbers !== "none");
    }
    rows.push([index(from), index(to)]);
    top += high;
  }
  // The lines the row may grow into keep their height, so the row of options stands still.
  const grown = { ...row, places: Math.max(line.places, line.room) - lead };
  if (line.lines === null) top += (linesOf(grown, lines).length - rows.length) * high;
  const off = lines.omit;
  const end = spots.at(-1) as Spot;
  const box = line.box.length > 0 ? boxLaid(line, boxOf(line, width, top), hidden) : undefined;
  return {
    shape: "row",
    width,
    height: box?.bottom ?? top,
    spots,
    centre: { x: width / 2, y: top / 2 },
    radius: 0,
    pitch: s,
    thing,
    numberOff,
    labelled,
    out: thing / 2,
    picture: 0,
    post: POST,
    under,
    lines: {
      slot: s,
      rows,
      lead,
      omitted:
        off === null || mark === undefined
          ? null
          : { from: index(off.from), to: index(off.to), at: mark },
    },
    ...(words ? { names: { off: thing / 2 + NAME_GAP + NAME / 2, room: s - 2 } } : {}),
    ...(box === undefined ? {} : { box }),
    ...(goesOn ? { onward: { x: end.at.x + 0.75 * s, y: end.at.y } } : {}),
  };
}

/**
 * The lines of a row laid in lines that a run of places passes, each by the indices of its first
 * and last place in the run; the whole run on a line that is no row laid in lines.
 */
export function rowsOf(l: Layout, from: number, to: number): (readonly [number, number])[] {
  const [a, b] = from <= to ? [from, to] : [to, from];
  if (l.lines === undefined) return [[a, b]];
  return l.lines.rows.flatMap(([first, last]) =>
    Math.max(a, first) <= Math.min(b, last)
      ? [[Math.max(a, first), Math.min(b, last)] as const]
      : [],
  );
}

/**
 * A line of gears on a stage of a width: each place a gear, its post's side the one its arrow takes
 * — up from a row, right of a column —, its number on the other where no gear has a letter, and the
 * panel of ways under the gears. A gear is a thing as wide as its teeth reach.
 */
function gearLine(line: Line, width: number, hidden: readonly string[]): Layout {
  const laid = gearsLayout(line, width);
  const ways = shownWays(laid.ways, waysShown(hidden));
  const { size, centres } = laid;
  const upright = line.vertical;
  const normal = upright ? { x: 1, y: 0 } : { x: 0, y: -1 };
  const lettered = line.gears?.looks?.some((look) => look.letter !== undefined) === true;
  return {
    shape: upright ? "upright" : "row",
    width,
    height: ways?.bottom ?? laid.above,
    spots: centres.map((at, i) => ({ number: line.first + i, at, normal })),
    centre: { x: width / 2, y: laid.height / 2 },
    radius: 0,
    pitch: size.pitch,
    thing: 2 * size.outer,
    numberOff: size.outer + 4 + LABEL / 2,
    labelled: centres.map(() => !lettered && line.numbers !== "none"),
    out: size.outer,
    picture: 0,
    post: POST,
    under: 0,
    gear: size,
    ...(ways === undefined ? {} : { ways }),
  };
}

/** The room beside a row of a count of places on a stage of a width: less where they stand close. */
const rowMargin = (width: number, places: number): number =>
  Math.max(
    ROW_LEAST.margin,
    Math.min(MARGIN, (width - ROW_LEAST.pitch * Math.max(1, places - 1)) / 2),
  );

/**
 * A log or a pole on a stage of a width, from its first place at its left end to its last at its
 * right, and the row of options under it. It writes no number of a place: one would count the cuts.
 * A pole's inner places are left out of the drawing.
 */
function logLayout(line: Line, body: Body, width: number, hidden: readonly string[]): Layout {
  const size = logSize(width, body);
  const pitch = (width - 2 * size.edge) / (line.places - 1);
  const y = size.above + size.high / 2;
  const height = size.above + size.high + size.below;
  const box = line.box.length > 0 ? boxLaid(line, boxOf(line, width, height), hidden) : undefined;
  const spots = Array.from({ length: line.places }, (_, i) => ({
    number: line.first + i,
    at: { x: size.edge + i * pitch, y },
    normal: { x: 0, y: -1 },
  }));
  return {
    shape: "row",
    width,
    height: box?.bottom ?? height,
    spots,
    centre: { x: width / 2, y },
    radius: 0,
    pitch,
    thing: 0,
    // No number of a place stands there: a path's own numbers lie past it.
    numberOff: size.high / 2,
    labelled: spots.map(() => false),
    out: 0,
    picture: 0,
    post: POST,
    under: 0,
    log: size,
    ...(body === "pole" ? { unseen: spots.map(({ number }) => poleInner(line, number)) } : {}),
    ...(box === undefined ? {} : { box }),
  };
}

/** The places round a circle from the top, clockwise, each post standing out from the centre. */
function ringSpots(
  centre: Point,
  radius: number,
  n: number,
  number: (i: number) => number,
): Spot[] {
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const normal = { x: Math.cos(a), y: Math.sin(a) };
    return { number: number(i), at: add(centre, normal, radius), normal };
  });
}

/** How far apart neighbouring places of a round ring lie, along the chord; 0 for a lone place, as the layout measures it. */
const ringPitch = (radius: number, n: number): number =>
  n < 2 ? 0 : 2 * radius * Math.sin(Math.PI / n);

/**
 * The radius of a still ring of posts on a stage of a width: `POSTS_RING`'s, larger where its
 * neighbouring places would lie closer than a target, and never past every ring's room beside the
 * stage's sides, `RING_MARGIN`.
 */
export function postsRadius(width: number, places: number): number {
  const { narrow, least, wide, most } = POSTS_RING;
  const share = Math.min(1, Math.max(0, (width - narrow) / (wide - narrow)));
  const sized = least + (most - least) * share;
  const apart = places < 2 ? 0 : TARGET / (2 * Math.sin(Math.PI / places));
  return Math.max(0, Math.min(RADIUS, width / 2 - RING_MARGIN, Math.max(sized, apart)));
}

/** How far a post reaches out from its place, its picture or its bare length. */
const postReach = (line: Line, pitch: number, radius: number): number =>
  line.post === null ? POST : POST_PICTURE.off + postPicture(pitch, radius);

/**
 * The side of a post's picture on a line whose neighbouring places lie a pitch apart, on a round
 * ring of a radius: as large as its room beside its neighbours', at most half the ring's radius,
 * between the least and the greatest side.
 */
export function postPicture(pitch: number, radius = 0): number {
  const room = pitch - POST_PICTURE.room;
  const ring = radius > 0 ? radius * POST_PICTURE.ring : Number.POSITIVE_INFINITY;
  return Math.max(POST_PICTURE.least, Math.min(POST_PICTURE.most, room, ring));
}

/**
 * The row of options of a line under a height: the option "It cannot be told" in a cell as wide as
 * its words, taller cells where a thing of the box has a name to write under its picture, and
 * larger ones where one is a figure of squares. Where a name would pass its cell at the least size
 * a name shrinks to, every name has a cell as wide as it takes at its full size, and the box as
 * many lines as those cells need.
 */
function boxOf(line: Line, width: number, top: number): BoxLaid {
  const untold = line.box.indexOf(UNTOLD);
  const wide = untold < 0 ? [] : [{ index: untold, width: untoldCell(line.untold ?? "").width }];
  const names = line.box.flatMap((id, index) => {
    const name = nameOf(line.things.get(id));
    return name === undefined ? [] : [{ index, name }];
  });
  const figures = line.box.some((id) => "figure" in (line.things.get(id) ?? {}));
  const lay = (own: readonly Wide[]) =>
    boxLayout(line.box.length, width, top, own, names.length > 0, [], figures);
  const laid = lay(wide);
  const squeezed = ({ index, name }: { readonly index: number; readonly name: string }) =>
    wordsWidth(name, LEAST_NAME) > nameRoom(laid, index);
  if (figures || !names.some(squeezed)) return laid;
  return lay([...wide, ...names.map(({ index, name }) => ({ index, width: nameCell(name) }))]);
}

/**
 * The row of options with only the things a lesson's step shows: their cells alone, in the box's
 * order, each where it lies with nothing hidden, the box down to its last line that holds one; none
 * where the step shows none, so it takes no room.
 */
function boxLaid(line: Line, laid: BoxLaid, hidden: readonly string[]): BoxLaid | undefined {
  const off = boxHidden(line, hidden);
  const shown = (i: number) => !off.members.has(boxPart(line.box[i] ?? ""));
  const cut = off.whole ? null : shownBox(laid, shown);
  return cut === null ? undefined : { ...cut, cells: cut.cells.filter((_, i) => shown(i)) };
}

/**
 * Whether two cells of a box or of the panel of ways touch on one line, as two neighbours do with
 * no cell hidden between them: a hairline parts them.
 */
export const adjoining = (a: Box | undefined, b: Box): boolean =>
  a !== undefined && a.y === b.y && Math.abs(a.x + a.width - b.x) < 1e-6;

/**
 * The layout of a whole line with only its first places shown, where a lesson's step hides the end
 * of its row: every place shown, and the stage, stay where the whole line lays them.
 */
export function firstPlaces(l: Layout, places: number): Layout {
  if (places >= l.spots.length) return l;
  const lines = l.lines;
  return {
    ...l,
    spots: l.spots.slice(0, places),
    labelled: l.labelled.slice(0, places),
    ...(lines === undefined
      ? {}
      : {
          lines: {
            ...lines,
            rows: lines.rows.flatMap(([first, last]) =>
              first < places ? [[first, Math.min(last, places - 1)] as const] : [],
            ),
            // Places left out past the view are no mark: the dots stand for lines still shown
            // after.
            omitted:
              lines.omitted === null || lines.omitted.to + 1 >= places ? null : lines.omitted,
          },
        }),
  };
}

/** A point beside a place: out along its post's side, or in, the other way, where negative. */
export function beside(spot: Pick<Spot, "at" | "normal">, out: number): Point {
  return add(spot.at, spot.normal, out);
}

/** The places from one to another by their indices, forward, round a ring past the last one. */
export function along(l: Layout, from: number, to: number): number[] {
  const n = l.spots.length;
  const closed = l.shape === "round" || l.shape === "figure";
  if (!closed) {
    const [a, b] = from <= to ? [from, to] : [to, from];
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }
  const count = (((to - from) % n) + n) % n;
  return Array.from({ length: (count === 0 ? n : count) + 1 }, (_, i) => (from + i) % n);
}

const pt = (p: Point) => `${round(p.x)} ${round(p.y)}`;
const round = (v: number) => Math.round(v * 100) / 100;

/**
 * The path along the line from a place to another, by their indices: forward, and on a ring the
 * whole way round where both are one place; as an SVG path's data.
 */
export function between(l: Layout, from: number, to: number): string {
  const spots = l.spots;
  const a = spots[from] as Spot;
  if (l.shape === "round") {
    const n = spots.length;
    const count = (((to - from) % n) + n) % n;
    const r = round(l.radius);
    if (count === 0) {
      const opposite = beside(a, -2 * l.radius);
      return `M ${pt(a.at)} A ${r} ${r} 0 1 1 ${pt(opposite)} A ${r} ${r} 0 1 1 ${pt(a.at)}`;
    }
    const large = 2 * count > n ? 1 : 0;
    return `M ${pt(a.at)} A ${r} ${r} 0 ${large} 1 ${pt((spots[to] as Spot).at)}`;
  }
  if (l.lines !== undefined) {
    return rowsOf(l, from, to)
      .map(([a, b]) => {
        const ends = [a, b].map((i) => pt(beside(spots[i] as Spot, -l.under)));
        return `M ${ends.join(" L ")}`;
      })
      .join(" ");
  }
  const route = along(l, from, to).map((i) => beside(spots[i] as Spot, -l.under));
  return `M ${route.map(pt).join(" L ")}`;
}

/**
 * The stretch a goal asks a post on every place of, by its places' indices, as an SVG path's data:
 * where it starts and ends on one place it is that place alone, never the way round a ring, and a
 * path of no length, which the band's round caps draw as a dot.
 */
export function band(l: Layout, from: number, to: number): string {
  if (from !== to) return between(l, from, to);
  const at = pt(beside(l.spots[from] as Spot, -l.under));
  return `M ${at} L ${at}`;
}

/** The whole line as an SVG path's data. */
export function track(l: Layout): string {
  if (l.shape === "row" || l.shape === "upright") return between(l, 0, l.spots.length - 1);
  return `${between(l, 0, 0)}${l.shape === "figure" ? " Z" : ""}`;
}

/**
 * The points a stretch of the line passes from a place to another, forward: the places, a row of
 * things' on its hairline under them, and on a round ring the arc's points between them, so
 * that a box round them holds the arc.
 */
export function stretchPoints(l: Layout, from: number, to: number): Point[] {
  const route = along(l, from, to);
  if (l.shape !== "round") return route.map((i) => beside(l.spots[i] as Spot, -l.under));
  const n = l.spots.length;
  const points: Point[] = [];
  route.forEach((i, k) => {
    const spot = l.spots[i] as Spot;
    points.push(spot.at);
    if (k === route.length - 1) return;
    for (const f of [0.25, 0.5, 0.75]) {
      const a = -Math.PI / 2 + (2 * Math.PI * (i + f)) / n;
      points.push(add(l.centre, { x: Math.cos(a), y: Math.sin(a) }, l.radius));
    }
  });
  return points;
}

/**
 * The middle of the line from a place to another, forward, halfway along its length — on a ring the
 * whole way round where both are one place —, with the unit vector there out to the posts' side.
 */
export function midway(l: Layout, from: number, to: number): Pick<Spot, "at" | "normal"> {
  const points = stretchPoints(l, from, to);
  const first = points[0] as Point;
  const steps = points.slice(1).map((p, i) => length(sub(p, points[i] as Point)));
  let left = steps.reduce((sum, step) => sum + step, 0) / 2;
  let at = first;
  let side = { x: 0, y: 0 };
  for (const [i, step] of steps.entries()) {
    const a = points[i] as Point;
    const b = points[i + 1] as Point;
    if (left <= step) {
      at = step === 0 ? a : add(a, sub(b, a), left / step);
      side = sub(b, a);
      break;
    }
    left -= step;
  }
  if (l.shape === "row" || l.shape === "upright") {
    return { at, normal: (l.spots[from] as Spot).normal };
  }
  const radial = unit(sub(at, l.centre));
  if (l.shape === "round" || length(side) === 0) return { at, normal: radial };
  // On a side of a figure, square to the side and out of the ring, whatever its corners' centre.
  const across = unit({ x: side.y, y: -side.x });
  const outward = across.x * radial.x + across.y * radial.y >= 0;
  return { at, normal: outward ? across : { x: -across.x, y: -across.y } };
}

/**
 * The target a place takes a touch in: along the line as far as halfway to its neighbours, no
 * farther than the reach or its thing, and across it out over its post and in over its number, wherever a thing
 * moves the number, a row's no higher than its stage's top; on a ring a square on the place.
 */
export function placeBox(l: Layout, index: number): Box {
  if (l.log !== undefined) return logStrip(l, index);
  const { at } = l.spots[index] as Spot;
  // A gear takes a touch in a square its pitch on a side, so that neighbours' targets meet.
  if (l.gear !== undefined) {
    const half = l.gear.pitch / 2;
    return { x: at.x - half, y: at.y - half, width: l.gear.pitch, height: l.gear.pitch };
  }
  // A figure of squares is larger than the reach, and takes a touch wherever it is drawn.
  const side = l.touch ?? Math.min(l.pitch, Math.max(REACH, l.thing));
  // Over a card of a list lie the list's words, and over one joined in pairs the arcs.
  if (l.lists !== undefined || l.arcs) {
    const high = Math.max(TARGET, l.thing + 2 * HAIR);
    return { x: at.x - side / 2, y: at.y - high / 2, width: side, height: high };
  }
  const inward = IN + l.numberOff - LABEL_OFF;
  if (l.shape === "row") {
    // A line of a row laid in lines takes a touch no higher than its own top.
    const out = Math.min(OUT + l.out, l.lines === undefined ? at.y : ABOVE + l.out);
    return { x: at.x - side / 2, y: at.y - out, width: side, height: out + inward };
  }
  const out = OUT + l.out;
  if (l.shape === "upright") {
    return { x: at.x - inward, y: at.y - side / 2, width: out + inward, height: side };
  }
  return { x: at.x - side / 2, y: at.y - side / 2, width: side, height: side };
}

const inBox = (b: Box, p: Point) =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/** The place a point on the stage touches: the nearest whose target holds it, if any. */
export function nearest(l: Layout, p: Point): number | undefined {
  let best: number | undefined;
  let distance = Number.POSITIVE_INFINITY;
  l.spots.forEach((spot, i) => {
    const d = length(sub(p, spot.at));
    if (d < distance && !isOmitted(l, i) && inBox(placeBox(l, i), p)) {
      best = i;
      distance = d;
    }
  });
  return best;
}

/** Where the jumper stands on a place: out from it along its post's side, past its thing. */
export function perch(l: Layout, index: number): Point {
  return beside(l.spots[index] as Spot, JUMPER.lift + l.out);
}

/** A frame between two neighbours, its sides along the way from one to the other and across it. */
export interface Frame {
  readonly box: Box;
  readonly along: number;
  readonly across: number;
  /** Its four corners, turned with the way, as a part's outline takes them. */
  readonly corners: readonly Point[];
  readonly outline: string;
}

/**
 * A frame about a middle, its sides along a unit vector and across it, turned with it; as a box on
 * the stage, round its corners as they are laid: a box worked out from the middle and the sizes
 * leaves a corner out of it by the rounding, and the host refuses an outline out of its box.
 */
export function turnedFrame(mid: Point, u: Point, along: number, across: number): Frame {
  const n = { x: -u.y, y: u.x };
  const corner = (s: number, t: number) => add(add(mid, u, (s * along) / 2), n, (t * across) / 2);
  const corners = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  return {
    box: boxAround(corners, 0),
    along,
    across,
    corners,
    outline: `M ${corners.map(pt).join(" L ")} Z`,
  };
}

/**
 * The frame between two neighbours by their middles, each a thing of a side across the way between
 * them: centred between the two, as high across the way as a thing and along it the room between
 * the things, at least `GAP_LEAST`, so over their edges where they stand closer or touch. The gaps
 * of a line of things and the joints of a chain of tiles are framed alike.
 */
export function frameBetween(a: Point, b: Point, thing: number): Frame {
  const d = sub(b, a);
  return turnedFrame(add(a, d, 0.5), unit(d), Math.max(GAP_LEAST, length(d) - thing), thing);
}

/**
 * The frame of the gap between a place and the next, by the first's index, round a ring past the
 * last: on a line of things between the things, on a row of figures from the middle of one place to
 * the middle of the next, so that a hop over it is a stride from stage to stage, as on a row of posts
 * a learner hops along, there up to the posts' tops, on a row whose steps are written the tile of the
 * step over it, on another line of posts
 * between the posts — as high as a post, out from the line, and along it the room between their
 * pictures, at least `GAP_LEAST`.
 */
export function gapFrame(l: Layout, index: number): Frame {
  const a = l.spots[index] as Spot;
  const b = l.spots[(index + 1) % l.spots.length] as Spot;
  // The gap from a line's last place to the next line's first lies in the half slot past its end.
  const end = l.lines?.rows.some(([, last]) => last === index) === true;
  // A turned row's lines end at the stage's edge, so there the frame stands as far in as it needs.
  if (end && l.lines !== undefined) {
    const edge = 2 * (l.width - GAP_LEAST / 2 - 1) - a.at.x;
    return frameBetween(a.at, { x: Math.min(a.at.x + l.lines.slot, edge), y: a.at.y }, l.thing);
  }
  if (l.tiles) {
    const tile = tileBox(l, index);
    const mid = { x: tile.x + tile.width / 2, y: tile.y + tile.height / 2 };
    return turnedFrame(mid, { x: 1, y: 0 }, tile.width, tile.height);
  }
  const d = sub(b.at, a.at);
  // Over posts the hop starts from their tops, where the frame ends.
  if (l.strides && l.thing === 0) {
    const high = Math.max(TARGET, l.post);
    return turnedFrame(add(add(a.at, d, 0.5), a.normal, high / 2), unit(d), length(d), high);
  }
  if (l.strides) {
    return turnedFrame(add(a.at, d, 0.5), unit(d), length(d), Math.max(TARGET, l.thing));
  }
  if (l.thing > 0) return frameBetween(a.at, b.at, l.thing);
  const normal = unit(add(a.normal, b.normal));
  const mid = add(add(a.at, d, 0.5), normal, l.post / 2);
  const along = Math.max(GAP_LEAST, length(d) - Math.max(l.picture, 8));
  return turnedFrame(mid, unit(d), along, l.post);
}

/**
 * What outlines the gap between a place and the next where a mark shows it: its frame, or on a row
 * whose gaps run from middle to middle the hop over it, half a circle on the frame's top as a host
 * draws one, since the frame's sides would cut the figures on both places.
 */
export function gapOutline(l: Layout, index: number): string {
  const { box, outline } = gapFrame(l, index);
  if (!l.strides) return outline;
  const r = round(box.width / 2);
  return `M ${pt(box)} A ${r} ${r} 0 0 1 ${pt({ x: box.x + box.width, y: box.y })}`;
}

/** A rectangle with rounded corners, as an SVG path's data. */
export function roundedBox(b: Box, corner: number): string {
  const r = round(Math.max(0, Math.min(corner, b.width / 2, b.height / 2)));
  const { x, y, width: w, height: h } = b;
  const arc = (to: Point) => `A ${r} ${r} 0 0 1 ${pt(to)}`;
  return [
    `M ${pt({ x: x + r, y })}`,
    `L ${pt({ x: x + w - r, y })}`,
    arc({ x: x + w, y: y + r }),
    `L ${pt({ x: x + w, y: y + h - r })}`,
    arc({ x: x + w - r, y: y + h }),
    `L ${pt({ x: x + r, y: y + h })}`,
    arc({ x, y: y + h - r }),
    `L ${pt({ x, y: y + r })}`,
    arc({ x: x + r, y }),
    "Z",
  ].join(" ");
}

/** How near the stage's side an outline's line runs: half its stroke, so that none is cut there. */
const SIDE = 2;

/**
 * The outline round the places from one to another, by their indices, forward, round a ring past
 * its last: out from the line as far as `across` on either side, along it as far as `beyond` past
 * the end places, or to the stage's side; on a row or an upright line a rectangle with corners rounded by `corner`, on a
 * round ring a band along the arc, its ends square to it, the whole ring two circles. As an SVG
 * path's data; undefined on a ring with corners, whose sides turn under it.
 */
export function loop(
  l: Layout,
  from: number,
  to: number,
  across: number,
  beyond: number,
  corner: number,
): string | undefined {
  if (l.lines !== undefined) {
    const traced = rowsOf(l, from, to).map(([first, last]) =>
      loop({ ...l, lines: undefined }, first, last, across, beyond, corner),
    );
    return traced.length === 0 ? undefined : traced.join(" ");
  }
  const a = (l.spots[from] as Spot).at;
  const b = (l.spots[to] as Spot).at;
  if (l.shape === "row" || l.shape === "upright") {
    const x0 = Math.min(a.x, b.x);
    const x1 = Math.max(a.x, b.x);
    const y0 = Math.min(a.y, b.y);
    const y1 = Math.max(a.y, b.y);
    const [dx, dy] = l.shape === "row" ? [beyond, across] : [across, beyond];
    const left = Math.max(SIDE, x0 - dx);
    const right = Math.min(l.width - SIDE, x1 + dx);
    return roundedBox(
      { x: left, y: y0 - dy, width: right - left, height: y1 - y0 + 2 * dy },
      corner,
    );
  }
  if (l.shape !== "round" || l.radius <= across) return undefined;
  const n = l.spots.length;
  const c = l.centre;
  const count = (((to - from) % n) + n) % n;
  const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
  const outer = l.radius + across;
  const inner = l.radius - across;
  const at = (a: number, r: number) => add(c, { x: Math.cos(a), y: Math.sin(a) }, r);
  const start = angle(from) - beyond / l.radius;
  const sweep = (2 * Math.PI * count) / n + (2 * beyond) / l.radius;
  if (sweep >= 2 * Math.PI) {
    const circle = (r: number) =>
      `M ${pt(at(0, r))} A ${round(r)} ${round(r)} 0 1 1 ${pt(at(Math.PI, r))} A ${round(r)} ${round(r)} 0 1 1 ${pt(at(0, r))} Z`;
    return `${circle(outer)} ${circle(inner)}`;
  }
  const end = start + sweep;
  const large = sweep > Math.PI ? 1 : 0;
  const R = round(outer);
  const r = round(inner);
  return [
    `M ${pt(at(start, outer))}`,
    `A ${R} ${R} 0 ${large} 1 ${pt(at(end, outer))}`,
    `L ${pt(at(end, inner))}`,
    `A ${r} ${r} 0 ${large} 0 ${pt(at(start, inner))}`,
    "Z",
  ].join(" ");
}

/**
 * A hop of the jumper from a place to another, by their indices, as a curve that rises out from
 * the line: its start, its control point and its end.
 */
export function hopCurve(
  l: Layout,
  from: number,
  to: number,
): { readonly from: Point; readonly control: Point; readonly to: Point } {
  const a = perch(l, from);
  const b = perch(l, to);
  const d = sub(b, a);
  const mid = add(a, d, 0.5);
  if (l.shape === "round" || l.shape === "figure") {
    // Round the ring's outside, its top as far out as the ring and a little more, the short way
    // round, which a hop across the middle takes forward.
    const v = sub(mid, l.centre);
    const out = length(v) > 1 ? unit(v) : unit({ x: d.y, y: -d.x });
    const reach = Math.max(length(sub(a, l.centre)), length(sub(b, l.centre)));
    return { from: a, control: add(l.centre, out, 2 * reach - length(v) + 24), to: b };
  }
  const n = (l.spots[from] as Spot).normal;
  return { from: a, control: add(mid, n, Math.min(0.5 * length(d), 80) + 16), to: b };
}

/** How long the jumper's hop takes, in milliseconds. */
export const HOP_MS = 420;

/** The point of a hop at a share of its time, 0 to 1, eased at both ends. */
export function hopAt(curve: ReturnType<typeof hopCurve>, share: number): Point {
  const t = eased(share);
  const u = 1 - t;
  return {
    x: u * u * curve.from.x + 2 * u * t * curve.control.x + t * t * curve.to.x,
    y: u * u * curve.from.y + 2 * u * t * curve.control.y + t * t * curve.to.y,
  };
}

/**
 * The place a stroke across the line cuts, as a saw's: the place nearest the stroke's middle,
 * where it starts on one side of the line and ends on the other, each end out far enough; none
 * where it does not cross so.
 */
export function crossed(l: Layout, a: Point, b: Point): number | undefined {
  const index = nearest(l, add(a, sub(b, a), 0.5));
  if (index === undefined) return undefined;
  const spot = l.spots[index] as Spot;
  const side = (p: Point) => (p.x - spot.at.x) * spot.normal.x + (p.y - spot.at.y) * spot.normal.y;
  const [sa, sb] = [side(a), side(b)];
  return sa * sb < 0 && Math.min(Math.abs(sa), Math.abs(sb)) >= STROKE ? index : undefined;
}

/** How far out from the line each end of a cutting stroke lies, at least. */
export const STROKE = 8;
