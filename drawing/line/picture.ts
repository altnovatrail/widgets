// What the drawing of line shows, worked out from the scene and the state alone: the posts, the
// gaps between neighbouring posts, the cuts, the jumper with its start, the stretch a goal asks
// posts on, the counters with the values a goal asks of them, what each place holds where the
// line has things — on a queue that changes, the queue the state keeps —, the part, the queue,
// the gears' ways or the rails supposed with what it gives; and the parts the stage lays — each
// place, each gap and the jumper —, their IDs, labels, looks and boxes, a line of things its gaps
// between neighbouring places and the row of options with each of its things too, a line of gears
// its panel of ways with each way, a row of a notebook's letters its row of them. A lesson's step
// that hides the end of a row shows the row up to its first place hidden, as the kind's parts read
// it; one that hides things of the row of options or ways of the panel shows the others alone, so
// that no tap, key or part reaches what it hides. Nothing here names the DOM.

import { chosenOf, filledOf, thingAt } from "../../kinds/line/box.js";
import { type Brace, bracePart } from "../../kinds/line/braces.js";
import { type ChangeOptions, queueIn } from "../../kinds/line/change.js";
import { crossedOf } from "../../kinds/line/cross.js";
import type { Each } from "../../kinds/line/each.js";
import { type Square, squarePart, squaresOf } from "../../kinds/line/figure.js";
import { type Gears, type Way, wayPart } from "../../kinds/line/gears.js";
import type { CountersOptions, Stretch } from "../../kinds/line/goals.js";
import { hopped } from "../../kinds/line/hops.js";
import { type Jumper, jumpsMade } from "../../kinds/line/jump.js";
import type { Scene } from "../../kinds/line/kind.js";
import { isPlace, type Line, lastPlace, placesOf, type State } from "../../kinds/line/line.js";
import { linePart } from "../../kinds/line/lines.js";
import { listPart } from "../../kinds/line/lists.js";
import { type CutsSupposition, cutsSupposition, supposedCutsOf } from "../../kinds/line/log.js";
import { type Counter, countersOf } from "../../kinds/line/operation.js";
import {
  type Pair,
  type PairsSupposition,
  pairsOf,
  pairsSupposition,
  sumOf,
  supposedPairsOf,
  takenAway,
} from "../../kinds/line/pairs.js";
import {
  boxPart,
  boxShown,
  drawnAsPosts,
  gapId,
  gapsAreParts,
  holdsThings,
  LETTERS,
  lettersHidden,
  shownLine,
  waysShown,
} from "../../kinds/line/parts.js";
import { type PatternOptions, pastRow } from "../../kinds/line/pattern.js";
import { lineCounters } from "../../kinds/line/posts.js";
import { afterPart } from "../../kinds/line/ring.js";
import { type RunSupposition, runSupposition } from "../../kinds/line/run.js";
import { type Change, type Run, rowOf, runOf } from "../../kinds/line/story.js";
import {
  type PlaceSupposition,
  placeSupposition,
  type QueueSupposition,
  queueSupposition,
  type RailsSupposition,
  railsSupposition,
  type Supposition,
  supposedAtOf,
  supposedOf,
  supposedQueueOf,
  supposedRailsOf,
  supposedRunOf,
  supposition,
} from "../../kinds/line/suppose.js";
import type { Held } from "../../kinds/line/things.js";
import { type GearsOptions, marksOf } from "../../kinds/line/turn.js";
import { supposedWaysOf, type WaysSupposition, waysSupposition } from "../../kinds/line/ways.js";
import { boxRound } from "../frame.js";
import type { StagePart } from "../panel.js";
import { thingCentre } from "./box.js";
import type { BraceLaid } from "./braces.js";
import { endSaid } from "./ends.js";
import { squareBox } from "./figure.js";
import { WAYS } from "./gears.js";
import { hopFrames } from "./hops.js";
import {
  type Box,
  boxAround,
  gapFrame,
  isOmitted,
  JUMPER,
  LABEL,
  type Layout,
  nameOf,
  perch,
  placeBox,
  REACH,
  type Spot,
  shownNumber,
  stretchPoints,
} from "./layout.js";
import { cellLabel, cellLook, type ListsShown, listsShown } from "./lists.js";
import { pairsLaid, signedText } from "./pairs.js";
import { type StepsShown, stepSaid, stepsShown, tiles } from "./steps.js";
import {
  counterName,
  gearColour,
  heldName,
  type Language,
  text,
  thingName,
  wayName,
} from "./text.js";
import { NAME, wordsWidth } from "./words.js";

/** A counter as the widget shows it: its value, and what the goal asks of it. */
export interface Counted {
  readonly name: string;
  readonly value: number;
  /** The value the goal asks the counter to have. */
  readonly target?: number;
  /** Whether the goal asks the counter's greatest or least value. */
  readonly asks?: "max" | "min";
  /** The unit's words written after the value, where the line names one for it. */
  readonly unit?: string;
}

export { boxPart, gapId } from "../../kinds/line/parts.js";

export interface Picture {
  /** The line the step shows: the scene's, or its row up to the first place a lesson's step hides. */
  readonly line: Line;
  /** Whether the row goes on past its last place, as `goesOn` has it, and the step hides none of it. */
  readonly goesOn: boolean;
  /** Whether a lesson's step hides the row of a notebook's letters. */
  readonly lettersHidden: boolean;
  /** Whether the scene lets the learner put posts, and cut. */
  readonly post: boolean;
  readonly cut: boolean;
  /** The jumper, where the scene has one: its parameters and its place now. */
  readonly jumper?: Jumper & { readonly at: number };
  readonly posts: readonly number[];
  readonly cuts: readonly number[];
  /** Whether the scene lets the learner cross places out, and the places crossed out. */
  readonly cross: boolean;
  readonly out: readonly number[];
  /** The gaps between neighbouring posts, each by its two posts, forward; on a ring a lone post's to itself. */
  readonly gaps: readonly (readonly [number, number])[];
  /** The stretch a goal asks a post on every place of. */
  readonly stretch?: Stretch;
  readonly counters: readonly Counted[];
  /**
   * What each place holds in the state, the first place's first — a thing by its ID, the asked
   * "?" or null, empty —; null where the line names neither things nor what its places hold.
   */
  readonly held: readonly Held[] | null;
  /**
   * Whether the gaps between neighbouring places are parts: on a line of things, a line of posts
   * whose things are the row of options among them.
   */
  readonly gapped: boolean;
  /** Whether the line of things is drawn as posts beside the row of options, as `drawnAsPosts` has it. */
  readonly posted: boolean;
  /** Whether the scene lets the learner put a thing of the box on a place, and choose one by a tap. */
  readonly fill: boolean;
  readonly choose: boolean;
  /**
   * The things of the row of options a lesson's step shows, by their IDs, in its order; none where
   * the line has no box. The layout's cells of the box are theirs, index for index.
   */
  readonly box: readonly string[];
  /**
   * The ways of the panel under a line of gears a lesson's step shows, in the panel's order. The
   * layout's cells of the panel are theirs, index for index.
   */
  readonly panel: readonly Way[];
  /** The thing of the box chosen, or null. */
  readonly chosen: string | null;
  /** The part supposed last, with what it gives along the line, or null where none is. */
  readonly supposed: (Supposition & { readonly part: readonly string[] }) | null;
  /** The place supposed last to be the one asked, with the part laid before it, or null where none is. */
  readonly placed: PlaceSupposition | null;
  /** The run of places supposed last, with the named things on it, or null where none is. */
  readonly run: RunSupposition | null;
  /** The queue supposed last, its names on the "?" and the first clue it breaks, or null where none is. */
  readonly tried: QueueSupposition | null;
  /** The rails supposed last, with what they give along the posts, or null where none are. */
  readonly railed: RailsSupposition | null;
  /** The cuts of a log supposed last, with what they give along it, or null where none are. */
  readonly sawn: CutsSupposition | null;
  /**
   * The queue the state keeps where the scene lets the learner change it: its front place, its
   * names front first, and how many places it may take; null where the scene plays no change.
   */
  readonly queue: Queued | null;
  /** The line's gears with the ways marked on them, or null where the line has none. */
  readonly gears: GearsShown | null;
  /** Whether the scene lets the learner mark the way a gear turns. */
  readonly turn: boolean;
  /** Whether the scene lets the learner join cards in pairs, and the pairs the state has joined. */
  readonly pair: boolean;
  readonly joined: readonly Pair[];
  /** The pairs the stage lays, the state's or those supposed last; null on a line that has none. */
  readonly paired: PairsShown | null;
  /** The line's lists of numbers as the state has them, or null where the line has none. */
  readonly lists: ListsShown | null;
  /** Whether the scene lets the learner lay a list's next number. */
  readonly next: boolean;
  /** The steps between the row's cards as the state has them, or null where the row writes none. */
  readonly steps: StepsShown | null;
  /** Whether the scene lets the learner write the next step. */
  readonly step: boolean;
}

/** The pairs of a row's cards the stage lays, and whether they are supposed. */
export interface PairsShown extends PairsSupposition {
  readonly supposed: boolean;
}

/** The pairs supposed in a state, else those joined; null on a line whose cards are joined in none. */
function pairsShown(line: Line, state: State, supposing: boolean): PairsShown | null {
  if (!line.pairs) return null;
  const supposed = supposing ? supposedPairsOf(line, state) : null;
  return supposed === null
    ? { joined: pairsOf(line, state), doubled: null, alone: null, left: [], supposed: false }
    : { ...pairsSupposition(line, supposed), supposed: true };
}

/**
 * A line's gears as a state shows them: the ways marked, the gear a goal asks the way of, and the
 * ways supposed with the first gear that breaks the rule.
 */
export interface GearsShown {
  readonly gears: Gears;
  readonly marks: ReadonlyMap<number, Way>;
  /** The place of the gear whose way the goal asks, its "?" on its hub; null where none is asked. */
  readonly asked: number | null;
  /** The ways supposed last, or null where none are. */
  readonly supposed: WaysSupposition | null;
}

/** The gears of a scene at a state, or null where its line has none. */
function gearsShown(scene: Scene, state: State, supposing: boolean): GearsShown | null {
  const gears = scene.line.gears;
  if (gears === null) return null;
  const goal = scene.goal;
  const options = goal?.goal.name === "gears" ? (goal.options as GearsOptions) : undefined;
  const ways = supposing ? supposedWaysOf(scene.line, state) : null;
  return {
    gears,
    marks: marksOf(scene.line, state),
    asked: options !== undefined && "way" in options ? options.way : null,
    supposed: ways === null ? null : waysSupposition(scene.line, ways),
  };
}

/** A queue that changes, as a state keeps it, and the forms of a change the scene plays. */
export interface Queued {
  readonly front: number;
  readonly names: readonly string[];
  readonly room: number;
  readonly forms: readonly Change["form"][];
}

/**
 * What each place holds on a queue that changes: before its front what the scene gives, then the
 * queue's names, and on a place the queue leaves empty the thing a fill put there, if any.
 */
function changedRow(line: Line, run: Run, names: readonly string[], state: State): Held[] {
  const filled = filledOf(line, state);
  return rowOf(line, run, names).map((held, i) => held ?? filled.get(line.first + i) ?? null);
}

/** Whether the statement's row goes on past the places drawn, by the line or by what the scene's goal asks. */
export const goesOn = (scene: Scene): boolean =>
  scene.line.goesOn ||
  (scene.goal?.goal.name === "pattern" &&
    pastRow(scene.line, scene.goal.options as PatternOptions));

/**
 * What the widget shows of a state of a scene, without the parts a lesson's step hides, by their
 * IDs, where the kind hides them.
 */
export function picture(scene: Scene, state: State, hidden: readonly string[] = []): Picture {
  const line = shownLine(scene, hidden);
  const named = new Set(scene.operations.map(({ op }) => op.name));
  const posts = placesOf(line, state, "posts");
  const cuts = placesOf(line, state, "cuts").filter(
    (place) => line.closed || (place !== line.first && place !== line.first + line.places - 1),
  );
  const gaps: (readonly [number, number])[] = [];
  for (let i = 0; i + 1 < posts.length; i++)
    gaps.push([posts[i] as number, posts[i + 1] as number]);
  if (line.closed && posts.length > 0) gaps.push([posts.at(-1) as number, posts[0] as number]);

  const jumping = scene.operations.find(({ op }) => op.name === "jump");
  let jumper: Picture["jumper"];
  if (jumping !== undefined) {
    const options = jumping.options as Jumper;
    const at = state.at;
    jumper = { ...options, at: isPlace(line, at) ? at : options.from };
  }

  const goal = scene.goal;
  const asked = goal?.goal.name === "counters" ? (goal.options as CountersOptions) : undefined;
  const stretch = goal?.goal.name === "every" ? (goal.options as Stretch) : undefined;
  const targets = new Map(asked?.is.map(([, value, name]) => [name, value]));
  const measured = asked?.asks;

  // The operation change reads only a line that lays a queue, so its run is never a reason here.
  const changing = scene.operations.find(({ op }) => op.name === "change")?.options as
    | ChangeOptions
    | undefined;
  const run = changing === undefined ? undefined : (runOf(line) as Run);
  const names = run === undefined ? undefined : queueIn(line, run, state);
  const part = named.has("suppose") ? supposedOf(line, state) : null;
  const at = named.has("suppose") ? supposedAtOf(scene.line, state) : null;
  const span = named.has("suppose") ? supposedRunOf(scene.line, state) : null;
  const queue = named.has("suppose") ? supposedQueueOf(line, state) : null;
  const rails = named.has("suppose") ? supposedRailsOf(line, state) : null;
  const sawn = named.has("suppose") ? supposedCutsOf(line, state) : null;
  // The counters the line shows, where it names them; every one where it does not, but on one of
  // several rows alike those that count them all, as one row's count would be read as the answer.
  const shows = (name: string, counter: Counter<never>) =>
    line.shown === null ? line.rows === 1 || counter.rows !== true : line.shown.includes(name);
  const counters: Counted[] = [];
  const add = (name: string, counter: Counter<never>, value: number, unit?: string | null) => {
    if (!shows(name, counter)) return;
    counters.push({
      name,
      value,
      ...(targets.has(name) ? { target: targets.get(name) as number } : {}),
      ...(measured?.name === name ? { asks: measured.key } : {}),
      ...(unit == null ? {} : { unit }),
    });
  };
  // The line's own counters where the line has posts or may get them, or the goal names one; the
  // total of each cut or gap wherever the line names each, so it grows as the learner plays.
  const { total, ...own } = lineCounters;
  const ownNamed = Object.keys(own).some((n) => targets.has(n) || measured?.name === n);
  if (named.has("post") || line.posts.length > 0 || stretch !== undefined || ownNamed) {
    for (const [name, counter] of Object.entries(own))
      add(name, counter, counter.value(line, undefined, state));
  }
  if (line.each !== null && total !== undefined) {
    add("total", total, total.value(line, undefined, state), line.each.unit);
  }
  for (const { op, options } of scene.operations) {
    for (const [name, counter] of countersOf(op, line, options)) {
      if (!counter.named || targets.has(name) || measured?.name === name)
        add(name, counter, counter.value(line, options, state));
    }
  }

  return {
    line,
    goesOn: goesOn(scene) && line.places === scene.line.places,
    lettersHidden: lettersHidden(scene, hidden),
    post: named.has("post"),
    cut: named.has("cut"),
    ...(jumper === undefined ? {} : { jumper }),
    posts,
    cuts,
    cross: named.has("cross_out"),
    out: named.has("cross_out") ? crossedOf(line, state) : [],
    gaps,
    ...(stretch === undefined ? {} : { stretch }),
    counters,
    held:
      run !== undefined && names !== undefined
        ? changedRow(line, run, names, state)
        : holdsThings(line) && !drawnAsPosts(scene)
          ? Array.from({ length: line.places }, (_, i) => thingAt(line, state, line.first + i))
          : null,
    gapped: gapsAreParts(line),
    posted: drawnAsPosts(scene),
    fill: named.has("fill"),
    choose: named.has("choose"),
    box: boxShown(line, hidden),
    panel: waysShown(hidden),
    chosen: chosenOf(line, state),
    supposed: part === null ? null : { part, ...supposition(line, part) },
    placed: at === null ? null : placeSupposition(scene.line, state, at),
    run: span === null ? null : runSupposition(scene.line, span),
    tried: queue === null ? null : queueSupposition(line, queue),
    railed: rails === null ? null : railsSupposition(line, state, rails),
    sawn: sawn === null ? null : cutsSupposition(line, state, sawn),
    queue:
      run === undefined || names === undefined || changing === undefined
        ? null
        : { front: run.front, names, room: run.room, forms: changing.forms },
    gears: gearsShown(scene, state, named.has("suppose")),
    turn: named.has("turn"),
    pair: named.has("pair"),
    joined: pairsOf(line, state),
    paired: pairsShown(line, state, named.has("suppose")),
    lists: listsShown(line, state, named.has("next"), named.has("suppose")),
    next: named.has("next"),
    steps: stepsShown(scene, line, state),
    step: named.has("step"),
  };
}

/**
 * Whether a line drawn as posts plays no post, cut or jump, so that nothing but its posts and their
 * unit stands out past its places: a ring of them is laid at `POSTS_RING`'s size.
 */
export const stillPosts = (shown: Picture): boolean =>
  shown.posted && !shown.post && !shown.cut && shown.jumper === undefined;

/**
 * Whether the stage keeps room out from a line of things for posts, a cut's stroke and the
 * jumper: where the scene plays any of them, or has posts.
 */
export const raised = (shown: Picture): boolean =>
  shown.post || shown.cut || shown.jumper !== undefined || shown.line.posts.length > 0;

/**
 * Whether the bar lies under the stage and takes no room it has no use for, so that the line and the
 * options under it stand as high on a phone's sheet as they can: where the learner makes no move but
 * a choice, which another tap changes, so undo and reset would have nothing to do; and round a ring
 * where the jumps made are drawn, as an option of a lesson's fork makes them. Under cards joined in
 * pairs, which another tap parts, and under lists of numbers and a row whose steps are written, whose
 * undo stands there with it.
 */
export const barUnder = (shown: Picture): boolean =>
  !(shown.post || shown.cut || shown.cross || shown.fill || shown.turn || shown.queue !== null) &&
  (shown.jumper === undefined || (shown.line.closed && shown.jumper.trail));

/**
 * How many items of the keys' sequence lie past the places: the ways of the panel under a line of
 * gears where the scene lets the learner mark them, none under gears that take no mark, else the
 * things of the row of options.
 */
export const pastPlaces = (shown: Picture): number => {
  if (shown.gears === null) return shown.box.length;
  return shown.turn ? shown.panel.length : 0;
};

/**
 * The part of an item of the keys' sequence: a place by its index, or past them a thing of the box,
 * or under gears a way of the panel.
 */
export function itemId(shown: Picture, index: number): string {
  const places = shown.line.places;
  if (index < places) return String(shown.line.first + index);
  return shown.gears === null
    ? boxPart(shown.box[index - places] as string)
    : wayPart(shown.panel[index - places] as Way);
}

/** The label of an item of the keys' sequence, as its part has it. */
export function itemLabel(shown: Picture, index: number, lang: Language): string {
  const places = shown.line.places;
  if (index < places) return placeLabel(shown, shown.line.first + index, lang);
  if (shown.gears !== null) return wayName(shown.panel[index - places] as Way, lang, true);
  const thing = shown.box[index - places] as string;
  const name = heldName(thing, shown.line.things, lang, shown.line.untold);
  return text(lang).boxThing(name, shown.chosen === thing);
}

/** The index of a place among the line's, by its number. */
export const indexOf = (line: Line, place: number): number => place - line.first;

/** A place's label: its number, and what stands on it — its thing, the "?" or empty, a post, a cut. */
export function placeLabel(shown: Picture, place: number, lang: Language): string {
  if (shown.gears !== null) return gearLabel(shown.gears, shown.line.first, place, lang);
  if (shown.lists !== null) return cellLabel(shown.lists, place - shown.line.first, lang);
  const said = text(lang);
  const held = shown.held;
  const what = [
    ...(held === null
      ? []
      : [heldName(held[indexOf(shown.line, place)] ?? null, shown.line.things, lang)]),
    ...(shown.posts.includes(place) ? [postName(shown, lang)] : []),
    ...(shown.cuts.includes(place) ? [shown.line.body === null ? said.cutAt : said.sawnAt] : []),
    ...(shown.out.includes(place) ? [said.crossedOut] : []),
    ...(shown.jumper?.from === place ? [said.start] : []),
    ...(shown.railed?.past === place ? [said.railsPast] : []),
    ...endSaid(shown.line, place, lang),
    ...pairedSaid(shown, place, lang),
    ...rowTriedSaid(shown, place, lang),
    // The step after the last card stands over no gap, whose part would say it.
    ...(shown.steps?.asked === place && place === lastPlace(shown.line)
      ? [said.stepAskedAfter]
      : []),
    ...supposedSaid(shown, place, lang),
  ];
  const called = placeName(shown.line, place, lang);
  return what.length === 0 ? called : `${called}: ${what.join(", ")}`;
}

/**
 * What the pairs laid say of a card: its sign where it has one, the card it is joined with, or that
 * a supposition leaves it.
 */
function pairedSaid({ paired, line }: Picture, place: number, lang: Language): string[] {
  if (paired === null) return [];
  const said = text(lang);
  const sign = line.signs && place > line.first ? [said.signed(takenAway(line, place))] : [];
  if (paired.doubled === place) return [said.pairedTwice];
  if (paired.alone === place) return [...sign, paired.off ? said.pairedOff : said.pairedAlone];
  if (paired.left.includes(place)) return [...sign, said.pairedNone];
  const pair = paired.joined.find((one) => one.includes(place));
  if (pair === undefined) return sign;
  const sum = sumOf(line, pair);
  return [...sign, line.signs ? said.pairedLeaves(signedText(sum)) : said.pairedIn(sum)];
}

/** What a number held against a row says of a place: that it stands there, or the rule's number there. */
function rowTriedSaid({ steps }: Picture, place: number, lang: Language): string[] {
  const tried = steps?.tried ?? null;
  if (tried === null) return [];
  if (tried.at === place) return [text(lang).numberTried];
  const laid = tried.laid.find((on) => on.place === place);
  return laid === undefined ? [] : [text(lang).laidOn(String(laid.number))];
}

/** What a place is called: by its number, or on a log or a pole its line from the left, or its end. */
function placeName(line: Line, place: number, lang: Language): string {
  const said = text(lang);
  if (line.body !== null) {
    const words = said.body[line.body];
    if (place === line.first) return words.left;
    return place === lastPlace(line) ? words.right : words.line(place - line.first);
  }
  return line.numbers === "back" ? said.placeBack(shownNumber(line, place)) : said.place(place);
}

/** What a post is called: its picture's name, or a post where it has none. */
const postName = (shown: Picture, lang: Language): string =>
  shown.line.post === null ? text(lang).post : thingName({ picture: shown.line.post }, lang);

/** A gear's name: "Gear" and its letter, or its place's number where the gears have no letters. */
export const gearName = (shown: GearsShown, first: number, place: number, lang: Language): string =>
  text(lang).gear(shown.gears.looks?.[place - first]?.letter ?? String(place));

/**
 * A gear's label: its letter, or its place's number where the gears have no letters, its colour,
 * and what the gear does — the driver's way given, or that it turns the others; that its way is
 * asked; the way marked on it; the way supposed and whether it breaks the rule there; that it does
 * not touch the next.
 */
export function gearLabel(shown: GearsShown, first: number, place: number, lang: Language): string {
  const said = text(lang);
  const { gears, marks, supposed } = shown;
  const look = gears.looks?.[place - first];
  const name = gearName(shown, first, place, lang);
  const way = supposed?.laid[place - first]?.way;
  const what = [
    ...(gears.driver === place
      ? [gears.way === null ? said.drives : said.driven(wayName(gears.way, lang))]
      : []),
    ...(shown.asked === place ? [said.wayAsked] : []),
    ...(marks.has(place) ? [said.marked(wayName(marks.get(place) as Way, lang))] : []),
    ...(way === undefined ? [] : [said.supposedWay(wayName(way, lang))]),
    ...(supposed?.breaks === place ? [said.breaksRule] : []),
    ...(gears.apart.includes(place) ? [said.apart] : []),
  ];
  const named = look?.color === undefined ? name : `${name}, ${gearColour(look.color, lang)}`;
  return what.length === 0 ? named : `${named}: ${what.join(", ")}`;
}

/**
 * What a supposition says of a place: of a queue tried, the name it puts on a "?" and whether the
 * first clue it breaks names the place; of a place, that it is the one tried, or what the part laid
 * before it puts there; of the cuts of a log, that one is tried there, the first line they leave
 * whole or the end one falls on; of a run, that it takes the place, and a named thing there; of a part, that it agrees with the place's thing, or, where it breaks, what
 * it puts there; nothing where it lays nothing.
 */
function supposedSaid(shown: Picture, place: number, lang: Language): string[] {
  const said = text(lang);
  const tried = shown.tried;
  if (tried !== null) {
    const laid = tried.laid.find((on) => on.place === place);
    return [
      ...(laid === undefined ? [] : [said.tried(heldName(laid.name, shown.line.things, lang))]),
      ...(tried.breaks?.places.includes(place) === true ? [said.breaksClue] : []),
    ];
  }
  const placed = shown.placed;
  if (placed !== null) {
    if (placed.place === place) return [said.placeTried];
    const laid = placed.laid.find((on) => on.place === place);
    return laid === undefined ? [] : [said.laidOn(heldName(laid.thing, shown.line.things, lang))];
  }
  const sawn = shown.sawn;
  if (sawn !== null) {
    if (sawn.whole === place) return [said.leftWhole];
    if (sawn.past === place) return [said.cutPast];
    return sawn.laid.includes(place) ? [said.cutTried] : [];
  }
  const run = shown.run;
  if (run !== null) {
    if (place < run.from || place > run.to) return [];
    return [run.named.includes(place) ? said.runTakes : said.inRun];
  }
  const supposed = shown.supposed;
  if (supposed === null) return [];
  if (supposed.breaks === place)
    return [said.breaks(heldName(supposed.puts, shown.line.things, lang))];
  return supposed.laid.some((laid) => laid.place === place) ? [said.agrees] : [];
}

/** Whether a place stands on the run supposed. */
const inRun = ({ run }: Picture, place: number): boolean =>
  run !== null && place >= run.from && place <= run.to;

/** What a place shows, as text: a part changed where it differs. */
function placeLook(shown: Picture, place: number): string {
  const gears = shown.gears;
  if (gears !== null) {
    const shows = [gears.marks.get(place) ?? "", gears.supposed?.breaks === place ? "break" : ""];
    return shows.filter((what) => what !== "").join(" ");
  }
  if (shown.lists !== null) return cellLook(shown.lists, place - shown.line.first);
  const { paired } = shown;
  const shows = [
    shown.posts.includes(place) ? "post" : "",
    shown.cuts.includes(place) ? "cut" : "",
    shown.out.includes(place) ? "out" : "",
    shown.supposed?.breaks === place ||
    shown.tried?.breaks?.places.includes(place) === true ||
    shown.railed?.past === place ||
    shown.sawn?.whole === place ||
    shown.sawn?.past === place ||
    shown.run?.named.includes(place) === true ||
    paired?.doubled === place ||
    paired?.left.includes(place) === true
      ? "break"
      : "",
    shown.placed?.place === place ||
    shown.steps?.tried?.at === place ||
    shown.steps?.tried?.laid.some((on) => on.place === place) === true ||
    inRun(shown, place) ||
    shown.sawn?.laid.includes(place) === true
      ? "supposed"
      : "",
    paired?.joined.some((pair) => pair.includes(place)) === true ? "paired" : "",
  ];
  return shows.filter((what) => what !== "").join(" ");
}

/**
 * A place's box as a part: a gear's round its teeth; on a row of things the thing's own square, so
 * that a ring, a bar or an outline the host lays round it hugs the thing and stays clear of the
 * number under the hairline; elsewhere the place's target. The widget's own touch keeps the target.
 */
function partBox(l: Layout, i: number): Box {
  const { at } = l.spots[i] as Spot;
  if (l.gear !== undefined) return boxAround([at], l.gear.outer);
  if (l.shape === "row" && l.under > 0 && l.thing > 0) {
    return { x: at.x - l.thing / 2, y: at.y - l.thing / 2, width: l.thing, height: l.thing };
  }
  return placeBox(l, i);
}

/** The width of the longest name a line's things carry, as it is written; 0 where none has one. */
const longestName = (line: Line): number =>
  Math.max(0, ...[...line.things.values()].map((t) => wordsWidth(nameOf(t) ?? "", NAME)));

/** The square a place of the ring after its turn takes, as large as a place's target on a ring. */
function squareOf(l: Layout, { at }: Spot): Box {
  const side = Math.min(l.pitch, REACH);
  return { x: at.x - side / 2, y: at.y - side / 2, width: side, height: side };
}

/**
 * The parts the stage lays, by their stage boxes: each place; on a line of things each gap between
 * neighbouring places, round a ring the last's to the first; each gap between posts, one part with
 * a gap between places of the same ID, its box round both; a ring's gap between two neighbours, of
 * either sort, by the frame of its hop, its outline; each brace the step shows; each square of a
 * figure the scene makes a part; each place of the ring after its turn;
 * the row of a notebook's letters, where a step does not hide it; each line of a row laid in lines;
 * the jumper; and the row of options with each of its things. A place a row laid in lines leaves
 * out, and a gap beside one, is none. Their IDs are those of `parts` of `kinds/line/parts.ts`, but
 * for the gaps between posts, which come with the state.
 */
export function stageParts(shown: Picture, l: Layout, lang: Language): StagePart[] {
  const said = text(lang);
  const line = shown.line;
  const parts: StagePart[] = l.spots.flatMap((spot, i) =>
    isOmitted(l, i)
      ? []
      : [
          {
            id: String(spot.number),
            label: placeLabel(shown, spot.number, lang),
            look: placeLook(shown, spot.number),
            box: partBox(l, i),
          },
        ],
  );
  for (const { id, place, square, box } of squaresLaid(shown, l)) {
    const label = said.square(square.row, square.column, shownNumber(line, place), square.added);
    parts.push({ id, label, look: square.added ? "added" : "", box });
  }
  if (l.ways !== undefined) {
    parts.push({ id: WAYS, label: said.ways, look: "", box: l.ways.box });
    l.ways.ways.forEach((way, i) => {
      parts.push({
        id: wayPart(way),
        label: wayName(way, lang, true),
        look: "",
        box: l.ways?.cells[i] as Box,
      });
    });
  }
  const between = new Map<string, StagePart>();
  // A gap between posts is a part where the stage draws it, its rail or a rail supposed, or where
  // the gaps between places are parts: where nothing is drawn, the parts would count the gaps.
  const drawn = line.rails || shown.gapped || shown.railed !== null;
  // Round a ring a gap between two neighbours reports the frame a hop over it is drawn along.
  const hops = line.closed && drawn ? hopFrames(l, longestName(line)) : [];
  const turned = (i: number) => {
    const hop = hops[i];
    return hop === undefined ? undefined : { box: hop.box, outline: [hop.corners] };
  };
  const steps = new Map(tiles(shown).map((tile) => [tile.place, tile]));
  if (shown.gapped) {
    const pairs = line.closed ? l.spots.length : l.spots.length - 1;
    for (let i = 0; i < pairs; i++) {
      if (isOmitted(l, i) || isOmitted(l, (i + 1) % l.spots.length)) continue;
      const a = (l.spots[i] as Spot).number;
      const b = (l.spots[(i + 1) % l.spots.length] as Spot).number;
      const id = gapId([a, b]);
      const [na, nb] = [shownNumber(line, a), shownNumber(line, b)];
      const frame = turned(i) ?? { box: gapFrame(l, i).box };
      const step = steps.get(a);
      between.set(id, {
        id,
        label: [said.between(na, nb), ...stepSaid(shown, step, lang)].join(": "),
        look: step === undefined || step.of !== "step" ? "" : step.text,
        ...frame,
      });
    }
  }
  for (const gap of drawn ? shown.gaps : []) {
    // A gap a learner hops over keeps its own frame whatever posts stand beside it.
    if (hopped(line, gap)) continue;
    const id = gapId(gap);
    const label = said.gap(shownNumber(line, gap[0]), shownNumber(line, gap[1]));
    const [from, to] = [indexOf(line, gap[0]), indexOf(line, gap[1])];
    const frame = (from + 1) % l.spots.length === to ? turned(from) : undefined;
    if (frame !== undefined) {
      between.set(id, { id, label, look: "", ...frame });
      continue;
    }
    const box = boxAround(stretchPoints(l, from, to), 8);
    const same = between.get(id);
    between.set(id, {
      id,
      label,
      look: "",
      box: same === undefined ? box : boxRound(same.box, box),
    });
  }
  const railed = shown.railed;
  for (const [gap, word] of [
    [railed?.bare, said.railsBare],
    [railed?.twice, said.railsTwice],
  ] as const) {
    const part = gap == null ? undefined : between.get(gapId(gap));
    if (part !== undefined)
      between.set(part.id, { ...part, label: `${part.label}: ${word}`, look: "break" });
  }
  parts.push(...between.values());
  for (const brace of bracesOf(shown, l)) {
    parts.push({ id: brace.id, label: braceLabel(shown, brace, lang), look: "", box: brace.box });
  }
  l.after?.spots.forEach((spot, i) => {
    const held = heldName(line.after?.[i] ?? null, line.things, lang);
    const label =
      line.after?.[i] === null ? said.afterUntold(spot.number) : said.after(spot.number, held);
    parts.push({ id: afterPart(spot.number), label, look: "", box: squareOf(l, spot) });
  });
  const letters = lettersBox(shown, l);
  if (letters !== undefined) {
    parts.push({ id: LETTERS, label: said.letters, look: "", box: letters });
  }
  // A row a narrow stage turns has no line of its own for a part: the scene lays it in one.
  for (const [first, last] of line.lines === null ? [] : (l.lines?.rows ?? [])) {
    const [a, b] = [l.spots[first] as Spot, l.spots[last] as Spot];
    const [from, to] = [a.number, line.first + lineEnd(line, first)];
    const things = boxAround([a.at, b.at], l.thing / 2);
    // The line's last number stands under its things: a ring round the line takes it in.
    const numbered = l.labelled[last] === true ? l.numberOff + LABEL / 2 - l.thing / 2 : 0;
    parts.push({
      id: linePart(from, to),
      label: said.linePlaces(shownNumber(line, from), shownNumber(line, to)),
      look: "",
      box: { ...things, height: things.height + numbered },
    });
  }
  shown.lists?.lists.forEach(({ label }, k) => {
    const box = l.lists?.boxes[k];
    if (box !== undefined) parts.push({ id: listPart(k + 1), label, look: "", box });
  });
  if (shown.jumper !== undefined) {
    const at = perch(l, indexOf(line, shown.jumper.at));
    const r = JUMPER.radius + 4;
    parts.push({
      id: "jumper",
      label: shown.jumper.trail
        ? said.jumped(shown.jumper.at, jumpsMade(line, shown.jumper, shown.jumper.at).length)
        : said.jumper(shown.jumper.at),
      look: String(shown.jumper.at),
      box: { x: at.x - r, y: at.y - r, width: 2 * r, height: 2 * r },
    });
  }
  // The arc over a pair comes with the state, as a gap between posts does.
  for (const { id, text: sum, box } of pairsLaid(shown, l).arcs) {
    const label = line.signs ? said.pairLeaves(sum.text) : said.pairOf(sum.text);
    parts.push({ id, label, look: sum.text, box });
  }
  const laid = l.box;
  if (laid !== undefined) {
    parts.push({ id: "box", label: said.box, look: "", box: laid.box });
    shown.box.forEach((thing, i) => {
      parts.push({
        id: boxPart(thing),
        label: itemLabel(shown, line.places + i, lang),
        look: shown.chosen === thing ? "chosen" : "",
        box: laid.cells[i] as Box,
      });
    });
  }
  return parts;
}

/** The braces the step shows, in the scene's order, as the layout lays every one of the scene's. */
export function bracesOf(shown: Picture, l: Layout): readonly BraceLaid[] {
  const laid = new Map((l.braces ?? []).map((brace) => [brace.id, brace]));
  return (shown.line.braces?.runs ?? []).flatMap((run) => laid.get(bracePart(run)) ?? []);
}

/** A brace's run by its places and what it comes to, in words. */
export function braceLabel(shown: Picture, brace: BraceLaid, lang: Language): string {
  const run = shown.line.braces?.runs.find((one) => bracePart(one) === brace.id) as Brace;
  const [from, to] = [run.from, run.to].map((place) => shownNumber(shown.line, place));
  return text(lang).brace(from as number, to as number, brace.text.text);
}

/** A square of a figure on a place, as a part: its ID, where it is and the box of its cell. */
interface SquareLaid {
  readonly id: string;
  readonly place: number;
  readonly square: Square;
  readonly box: Box;
}

/** The squares of the figures the scene gives on its places, where they are parts. */
export function squaresLaid(shown: Picture, l: Layout): readonly SquareLaid[] {
  const line = shown.line;
  if (!line.squares) return [];
  return l.spots.flatMap((spot, i) => {
    const thing = line.things.get(line.holds?.[i] ?? "");
    if (thing === undefined || !("figure" in thing)) return [];
    return squaresOf(thing).map((square) => ({
      id: squarePart(spot.number, square),
      place: spot.number,
      square,
      box: squareBox(thing, square, spot.at, l.thing),
    }));
  });
}

/**
 * The index of the last place of the line a place starts, by its index, in the scene's whole row:
 * a step that hides the row's end shows a line whose room is the whole row's places.
 */
const lineEnd = (line: Line, first: number): number =>
  Math.min(line.room, first + (line.lines?.each ?? 1)) - 1;

/**
 * The box of the row of a notebook's letters: under the places shown, a slot wide at each end, as
 * high as a letter; none where the stage writes no letters or the step hides them.
 */
export function lettersBox(shown: Picture, l: Layout): Box | undefined {
  const first = l.spots[0];
  const last = l.spots.at(-1);
  if (l.letters === undefined || shown.lettersHidden || first === undefined || last === undefined) {
    return undefined;
  }
  const height = l.letters.size + 4;
  return {
    x: first.at.x - l.pitch / 2,
    y: first.at.y + l.letters.off - height / 2,
    width: last.at.x - first.at.x + l.pitch,
    height,
  };
}

/** Where a thing among the options stands on the stage, by its index in the box. */
export const boxCentre = (l: Layout, index: number) =>
  l.box === undefined ? undefined : thingCentre(l.box, index);

/** What each cut or gap takes, as the bar says it beside the spacing: "Each cut: 4 min". */
export function eachText(each: Each, lang: Language): string {
  const value = each.unit === null ? String(each.value) : `${each.value} ${each.unit}`;
  return `${text(lang).each(each.of)}: ${value}`;
}

/** A counter's label and what it shows: its name, its value, and what the goal asks of it. */
export function counterText(
  counted: Counted,
  lang: Language,
): { readonly name: string; readonly value: string; readonly asked: string } {
  const said = text(lang);
  const asked =
    counted.target !== undefined
      ? `→ ${counted.target}`
      : counted.asks === "max"
        ? said.most
        : counted.asks === "min"
          ? said.least
          : "";
  const value =
    counted.unit === undefined ? String(counted.value) : `${counted.value} ${counted.unit}`;
  return { name: counterName(counted.name, lang), value, asked };
}

/** The moves of a picture's jumper, forward and, where the scene allows it, back. */
export function jumps(shown: Picture): readonly ("forward" | "back")[] {
  if (shown.jumper === undefined) return [];
  return shown.jumper.back ? ["forward", "back"] : ["forward"];
}
