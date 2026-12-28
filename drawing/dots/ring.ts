// Where the panel of dots lays a ring of points to be joined by lines, in CSS pixels, from the scene
// and the width alone: the points round an oval, the first at the top and the others clockwise, each
// a disc with its name; past it the number of lines it is to have, or how many of those it has
// already; the square of each a finger taps; and under the ring the line of a sum. A state lays the
// lines drawn, an option's in their place, and the point chosen for the next tap. Nothing here names
// the DOM.
import {
  askTooMuch,
  countsOf,
  endsOf,
  type Ring,
  ringNames,
  ringPart,
} from "../../kinds/dots/degrees.js";
import type { Scene } from "../../kinds/dots/kind.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { pathOf } from "./geometry.js";
import { NODE, spacing } from "./stroke.js";
import { type Language, linesLook, pointLabel, said } from "./text.js";
import { laySum, type SumLine, sumRoom, sumWords } from "./under.js";

/** Half the oval across and down, down on a phone over a row, and the size of a point's number. */
const OVAL = {
  phone: { across: 90, down: 70, size: 14 },
  ipad: { across: 170, down: 130, size: 17 },
} as const;
const OVER_OPTIONS = 54;
/** The room between a point's disc and its number, and past the disc in the box of its part. */
const PAST = 4;
const ROUND = 1;
/** The least and the most side of the square round a point that a finger taps. */
const LEAST = 24;
const MOST = 44;

interface LaidPoint {
  readonly name: string;
  readonly at: Point;
  readonly box: Box;
  readonly target: Box;
  /** The middle of its number. */
  readonly number: Point;
}

export interface LaidRing {
  readonly ring: Ring;
  readonly radius: number;
  readonly type: number;
  readonly size: number;
  readonly points: readonly LaidPoint[];
  /** Whether each number says how many of its lines a point has, before any option's: the scene draws them. */
  readonly counts: boolean;
  /** Whether a tap joins: the scene plays link, and the square of every point holds a finger. */
  readonly links: boolean;
  readonly sum: SumLine | null;
  /** What the answer writes of the points' numbers; null where the scene has no goal. */
  readonly answer: {
    readonly sum: string;
    readonly never: boolean;
    /** The number of the point that wears a "?", where the goal asks it. */
    readonly asked: number | null;
  } | null;
  readonly bottom: number;
}

/** How many equal numbers side by side a sum writes as a product: fewer are read at a glance. */
const MANY = 4;

/** The numbers added, each run of many equal ones as a product: "10 + 4 × 3 + 6 × 4". */
function added(numbers: readonly number[]): string {
  const runs: { readonly number: number; count: number }[] = [];
  for (const number of numbers) {
    const last = runs.at(-1);
    if (last?.number === number) last.count++;
    else runs.push({ number, count: 1 });
  }
  return runs
    .flatMap(({ number, count }) =>
      count < MANY ? Array.from({ length: count }, () => String(number)) : [`${count} × ${number}`],
    )
    .join(" + ");
}

/** The answer of a goal as a sum: the ends of the lines, two for each. */
function answerOf({ wants, drawn }: Ring, scene: Scene): LaidRing["answer"] {
  const { goal } = scene;
  if (goal === null || !("ring" in goal)) return null;
  const known = wants.filter((want) => want !== null);
  const ends = known.reduce((a, b) => a + b, 0);
  const sum = `${added(known)} = ${ends}`;
  if (typeof goal.ring === "object") {
    const all = 2 * goal.ring.lines;
    return {
      sum: `2 × ${goal.ring.lines} − ${ends} = ${all - ends}`,
      never: false,
      asked: all - ends,
    };
  }
  if (goal.ring === "lines") return { sum: `${sum} = 2 × ${ends / 2}`, never: false, asked: null };
  if (drawn !== null) return { sum, never: false, asked: null };
  // An odd sum says never by itself; an even one, by the points that ask more than the others give.
  const over = askTooMuch(known);
  return ends % 2 === 1 || over === null
    ? { sum, never: true, asked: null }
    : {
        sum: `${over.asked.join(" + ")} > ${over.given.join(" + ") || "0"}`,
        never: true,
        asked: null,
      };
}

/** The ring of a scene from a height down; null on any other scene. */
export function layRing(
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
): LaidRing | null {
  const { ring } = scene;
  if (ring === null) return null;
  const { across, down, size } = OVAL[on];
  const { radius, type } = NODE[on];
  const counts = scene.plays.has("link");
  const counted = counts || scene.plays.has("suppose");
  // Each number has the room of the widest of as many digits, in either language.
  const rooms = ring.wants.map((want) => {
    const most = Math.max(8, want ?? 0);
    return Math.max(
      ...(["en", "ru"] as const).map((lang) =>
        wordsWidth(numberWords(most, most, counted, lang), size),
      ),
    );
  });
  const past = radius + PAST;
  const rx = Math.max(radius, Math.min(across, width / 2 - edge - past - Math.max(...rooms)));
  const ry = on === "phone" && scene.box.length > 0 ? OVER_OPTIONS : down;
  const middle = { x: width / 2, y: top + size + past + ry };
  const places = ring.wants.map((_, i) => {
    const turn = (2 * Math.PI * i) / ring.wants.length;
    // The way out of the oval from its middle, by which the point and its number are set.
    const [x, y] = [Math.sin(turn), -Math.cos(turn)];
    const at = { x: middle.x + rx * x, y: middle.y + ry * y };
    // As far out as leaves the words' box clear of the disc whichever way it lies.
    const out = past + (Math.abs(x) * (rooms[i] as number) + Math.abs(y) * size) / 2;
    const number = { x: at.x + x * out, y: at.y + y * out };
    return { name: ringNames[i] as string, at, number };
  });
  const side = Math.min(MOST, spacing(places));
  const foot = Math.max(...places.map(({ number }) => number.y)) + size / 2 + 2;
  const answer = answerOf(ring, scene);
  return {
    ring,
    radius,
    type,
    size,
    points: places.map((place) => ({
      ...place,
      box: boxAround([place.at], radius + ROUND),
      target: boxAround([place.at], side / 2),
    })),
    counts,
    links: scene.plays.has("link") && side >= LEAST,
    sum: answer === null ? null : laySum(size, edge, width, foot),
    answer,
    bottom: foot + (answer === null ? 0 : sumRoom(size)),
  };
}

/** A point's number: "?" asked, "3", or how many of its lines it has, "2 of 3". */
const numberWords = (want: number | null, has: number, counts: boolean, lang: Language): string =>
  want === null ? "?" : counts ? `${has} ${said(lang).of} ${want}` : String(want);

/** What a state lays of a ring: its lines, an option's in their place, and the point chosen. */
export interface RingHeld {
  readonly links: readonly string[];
  readonly supposed: readonly string[] | null;
  readonly chosen: string | undefined;
}

/** Whether the numbers count the lines at a state: the learner draws them, or an option lies there. */
const countsAt = (laid: LaidRing, held: RingHeld): boolean => laid.counts || held.supposed !== null;

const linesLaid = (held: RingHeld): readonly string[] => held.supposed ?? held.links;

const lineFigures = (laid: LaidRing, look: string, lines: readonly string[]): Drawn[] =>
  lines.map((line) => {
    const ends = endsOf(line).map(
      (name) => (laid.points.find((point) => point.name === name) as LaidPoint).at,
    );
    return path(look, pathOf(ends, false));
  });

/** The lines a state lays, the points over them, and each point's number. */
export function ringFigures(laid: LaidRing, held: RingHeld, lang: Language): Drawn[] {
  const { ring, points, radius, type, size } = laid;
  const lines = linesLaid(held);
  const has = countsOf(points.length, lines);
  return [
    ...lineFigures(laid, held.supposed === null ? "drawn-line" : "link supposed", lines),
    ...points.flatMap(({ name, at, number }, i) => {
      const want = ring.wants[i] ?? null;
      const look = held.chosen === ringPart(i) ? " pencil" : "";
      // Of a point an option leaves short, or gives a line too many, the number says so.
      const off = held.supposed !== null && want !== null && has[i] !== want ? " off" : "";
      const said = numberWords(want, has[i] as number, countsAt(laid, held), lang);
      return [
        circle(`node${look}`, at.x, at.y, radius),
        words(`node-name${look}`, at.x, at.y, type, name),
        words(`length${off}`, number.x, number.y, size, said),
      ];
    }),
  ];
}

/** The lines the tutor shows, a band in the solver's green under those the state lays. */
export const linksShown = (laid: LaidRing, lines: readonly string[]): Drawn[] =>
  lineFigures(laid, "stroke-band shown", lines);

/** The answer's sum under the ring, and that no lines give it, where none do. */
export const ringSum = ({ sum, answer }: LaidRing, lang: Language): Drawn[] =>
  sum === null || answer === null
    ? []
    : [sumWords("told", sum, answer.never ? `${answer.sum} — ${said(lang).never}` : answer.sum)];

/** What the answer says on the points: the number asked, or on every point that no lines give theirs. */
export function ringTold({ ring, answer }: LaidRing, lang: Language): [string, string][] {
  const w = said(lang);
  if (answer === null) return [];
  if (answer.never) return ring.wants.map((_, i) => [ringPart(i), `${w.answer}: ${w.never}`]);
  return answer.asked === null
    ? []
    : [[ringPart(ring.wants.indexOf(null)), `${w.answer}: ${answer.asked}`]];
}

/** Each point of the ring at a state, with its lines and that it is chosen. */
export function ringStageParts(laid: LaidRing, held: RingHeld, lang: Language): StagePart[] {
  const w = said(lang);
  const has = countsOf(laid.points.length, linesLaid(held));
  return laid.points.map(({ name, box }, i) => {
    const want = laid.ring.wants[i] ?? null;
    const lines = numberWords(want, has[i] as number, countsAt(laid, held), lang);
    return {
      id: ringPart(i),
      label: pointLabel(name, lang),
      look: [
        want === null ? w.asked : linesLook(lines, lang),
        ...(held.chosen === ringPart(i) ? [w.chosen] : []),
      ].join("; "),
      box,
    };
  });
}
