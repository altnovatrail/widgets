// What the solver's showings of the rule of a row lay, worked out with no DOM: the copies of the
// part that repeats, each one outline round its places, and the answer of the goal of patterns —
// the thing the rule puts on each place the goal asks about, the things among the options that answer it,
// and the things a count counts once the row is continued, numbered in turn. Both are read off the
// scene with no search, as the goal's key is; the drawing lays them.
import { thingAt, toFill } from "../../kinds/line/box.js";
import type { Scene } from "../../kinds/line/kind.js";
import type { Line, State } from "../../kinds/line/line.js";
import {
  answerAt,
  answers,
  firstGiven,
  holdsWhat,
  numberOf,
  type Pattern,
  type PatternOptions,
  patternOf,
  thingOn,
} from "../../kinds/line/pattern.js";
import type { Thing } from "../../kinds/line/things.js";
import { thingCentre } from "./box.js";
import { beside, isOmitted, type Layout, loop, type Point, roundedBox } from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import { pathOff, standsClear } from "./showing.js";

/** A copy of a row's part, by its first place and its last, forward, round a ring past the last. */
export type Copy = readonly [number, number];

/**
 * Every whole copy of the part a line's row repeats, in order along the line, from the place the
 * part's first whole copy starts at back and forward — a copy that would pass an end of an open
 * line is none —; null where the row repeats no part. The rule is the one the scene's goal read,
 * where it has one, since the goal may take the part from the turns its statement tells, which the
 * row alone does not show twice; a part with no whole copy is read from the line's first place.
 */
export function copiesOf(
  line: Line,
  pattern: Pattern | string = patternOf(line),
): readonly Copy[] | null {
  if (typeof pattern === "string" || !("part" in pattern.rule)) return null;
  const p = pattern.rule.part.length;
  const n = line.places;
  const start = ((pattern.rule.copies[0] ?? line.first) - line.first) % p;
  const copies: Copy[] = [];
  for (let i = start; line.closed ? i < n : i + p <= n; i += p) {
    copies.push([line.first + i, line.first + ((i + p - 1) % n)]);
  }
  return copies;
}

/**
 * The goal of patterns of a scene, whose answer the showing lays; or why there is none to show: the
 * scene has no goal, or its goal asks no rule of a row.
 */
export function ruleGoal(scene: Scene): PatternOptions | "no-goal" | "no-rule" {
  if (scene.goal === null) return "no-goal";
  return scene.goal.goal.name === "pattern" ? (scene.goal.options as PatternOptions) : "no-rule";
}

/** The answer at a state: on each place, the thing the rule puts there and whether it is there. */
export interface Answer {
  readonly places: readonly {
    readonly place: number;
    readonly thing: Thing;
    readonly right: boolean;
  }[];
  /** The things of the row of options that answer the goal, by their IDs. */
  readonly box: readonly string[];
  /** The places that hold the thing a count counts once the row is continued, in order. */
  readonly counted: readonly number[];
}

/**
 * The answer of a goal of patterns at a state: the thing the rule puts on the "?" the goal asks
 * about, else on every place to fill, right where the place holds it or, on the "?", wherever what
 * answers it — the thing put there, else the thing chosen — meets the goal; the thing of the box it asks, or the things of the box that
 * show the number, or the place of a stage; on a line with no box, the first place that gives the thing asked past the row; and the places of the thing a count counts, none where it counts past the row.
 */
export function answerOf(line: Line, goal: PatternOptions, state: State): Answer {
  const { pattern } = goal;
  const dots = "form" in pattern.rule && pattern.rule.form === "dots";
  // A figure the scene does not draw answers by its number, on a card.
  const figures = "form" in pattern.rule && pattern.rule.form === "figure";
  const thingOf = (wanted: string | number, i: number): Thing | undefined => {
    if (typeof wanted === "string") return line.things.get(wanted);
    const drawn = figures ? thingOn(line, pattern, i) : null;
    return drawn === null ? { card: wanted, dots } : line.things.get(drawn);
  };
  // With no box, the place that gives the thing asked past the row says it: the place is like that one.
  const at =
    goal.thing !== null && line.box.length === 0 ? (firstGiven(line, goal.thing) ?? null) : goal.at;
  // A sum, a step or a place past a bound is said by an option alone: the places to fill stay the row's.
  const sums = goal.ask === "total" || goal.ask === "step" || goal.ask === "past";
  const places = Array.from({ length: line.places }, (_, i) => line.first + i).filter((place) =>
    sums ? false : at === null ? toFill(line, place) : place === at,
  );
  const chose = goal.at !== null && answers(line, goal, answerAt(line, goal.at, state));
  return {
    places: places.flatMap((place) => {
      const index = indexOf(line, place);
      const wanted = pattern.row[index] as string | number;
      const thing = thingOf(wanted, index);
      const right = chose || holdsWhat(line, pattern, thingAt(line, state, place), wanted);
      return thing === undefined ? [] : [{ place, thing, right }];
    }),
    box:
      goal.thing !== null
        ? [goal.thing]
        : (goal.at !== null || sums) && goal.value !== null
          ? line.box.filter((id) => numberOf(line.things.get(id))?.number === goal.value)
          : // The box of a row left to fill holds the row's own numbers, not places.
            goal.stage !== null && places.length === 0
            ? line.box.filter((id) => {
                const thing = line.things.get(id);
                return thing !== undefined && "card" in thing && thing.card === goal.value;
              })
            : [],
    // A count past the drawn row is read off the rule: numbering the row drawn would tell another.
    counted:
      goal.counted === null || goal.length !== null
        ? []
        : pattern.row.flatMap((id, i) => (id === goal.counted ? [line.first + i] : [])),
  };
}

/**
 * Whether the panel shows the answer of a goal of patterns: a number past the drawn row of a scene
 * with no box to frame it in leaves nothing to lay.
 */
export function laysAnswer(line: Line, goal: PatternOptions): boolean {
  const { places, box, counted } = answerOf(line, goal, { posts: [] });
  return places.length + box.length + counted.length > 0;
}

/** How far a copy's outline lies out from a thing on either side, and an answer's frame. */
export const COPY_OUT = 4;
export const ANSWER_OUT = 1;

/** What the showings of the rule lay on the stage. */
export interface RuleLaid {
  /** The outline of each copy of the part, as an SVG path's data, filled behind the things. */
  readonly copies: readonly string[];
  /**
   * The thing the answer lays on a place where the state lacks it, centred on a point, at a side,
   * on a ground as large as its frame that hides what the place holds.
   */
  readonly things: readonly {
    readonly at: Point;
    readonly side: number;
    readonly thing: Thing;
    readonly ground: string;
  }[];
  /** The answer's frame round each place it names and each thing of the box, solid where right. */
  readonly frames: readonly { readonly outline: string; readonly right: boolean }[];
  /** The numbers of the things counted, beyond each place's own number. */
  readonly numbers: readonly { readonly at: Point; readonly text: string }[];
}

/** A square round a point, a side and twice the room out wide, its corners rounded. */
const square = (at: Point, side: number, out: number) =>
  roundedBox(
    {
      x: at.x - side / 2 - out,
      y: at.y - side / 2 - out,
      width: side + 2 * out,
      height: side + 2 * out,
    },
    4,
  );

/**
 * Where the showings of the rule lie on the stage: each copy an outline along the line, which the
 * stage fills behind the things, along it to 3 CSS px short of the next copy's, so the copies read
 * apart where neighbouring things nearly touch, and out from each thing by `COPY_OUT` — on a ring
 * with corners, a square round each of its places —; the answer's things on their places, each
 * framed, and the things of the box framed in their cells; and a count's numbers where a path's lie,
 * one that would overlap a number kept — a path's laid already — left out.
 */
export function ruleLaid(
  shown: Picture,
  l: Layout,
  copies: readonly Copy[],
  answer: Answer | undefined,
  kept: readonly { readonly at: Point; readonly text: string }[] = [],
): RuleLaid {
  const line = shown.line;
  // A place a row laid in lines leaves out shows no answer and no count's number.
  const spot = (place: number) =>
    isOmitted(l, indexOf(line, place)) ? undefined : l.spots[indexOf(line, place)];
  const across = l.thing / 2 + COPY_OUT;
  const beyond = Math.max(2, l.pitch / 2 - 1.5);
  const outlines = copies.flatMap(([from, to]) => {
    const traced = loop(l, indexOf(line, from), indexOf(line, to), across, beyond, 6);
    if (traced !== undefined) return [traced];
    const places = Array.from(
      { length: ((indexOf(line, to) - indexOf(line, from) + line.places) % line.places) + 1 },
      (_, k) => line.first + ((indexOf(line, from) + k) % line.places),
    );
    return places.flatMap((place) => {
      const at = spot(place)?.at;
      return at === undefined ? [] : [square(at, l.thing, COPY_OUT)];
    });
  });
  const things: RuleLaid["things"][number][] = [];
  const frames: RuleLaid["frames"][number][] = [];
  for (const { place, thing, right } of answer?.places ?? []) {
    const at = spot(place)?.at;
    if (at === undefined) continue;
    const outline = square(at, l.thing, ANSWER_OUT);
    if (!right) things.push({ at, side: l.thing, thing, ground: outline });
    frames.push({ outline, right });
  }
  for (const id of answer?.box ?? []) {
    const index = shown.box.indexOf(id);
    if (l.box?.cells[index] === undefined) continue;
    frames.push({
      outline: square(thingCentre(l.box, index), l.box.size, ANSWER_OUT),
      right: true,
    });
  }
  const numbers: { at: Point; text: string }[] = [];
  (answer?.counted ?? []).forEach((place, i) => {
    const at = spot(place);
    const text = String(i + 1);
    if (at === undefined) return;
    const number = { at: beside(at, -pathOff(l)), text };
    if (standsClear([...kept, ...numbers], number.at, text)) numbers.push(number);
  });
  return { copies: outlines, things, frames, numbers };
}
