// A supposition, the move of a fork whose options are guesses rather than acts on the scene: one
// operation, `suppose`, whose form the scene decides — `{part}`, which part a row repeats, on a
// line that gives things on its places, or `{at}`, which of the row's places is the one asked, on a
// line whose things repeat a part or keep a step, or `{run}`, which places in a row the question
// counts, on an open line of things; `{queue}`, which names stand on the "?", on a line whose names
// make a queue with names hidden; `{ways}`, which way each gear turns, on a line of gears;
// `{gaps}`, how many rails join the posts, on a line that gives posts and no things on its places;
// or `{cuts}`, how many cuts a log takes, on a line drawn as one; `{pairs}`, how many pairs a row's
// cards make from its ends inward, or from its left where they stand with signs, on a row joined in
// pairs; or `{number}`, the number that stands in every list, on lists of numbers, or on the place
// asked, on a row whose steps are written. It keeps the supposition under
// "supposed" and changes nothing else, and the panel lays what it gives: the part along the line
// from its first place, against each thing the scene gives, up to the first that differs; the part
// the row itself repeats, or the numbers its step comes to, faded on each place to fill before the
// place supposed, and that place ringed; the names on the "?" and the first clue they break; each
// gear's way and the first gear that breaks the rule, which ways.ts finds; the run ringed whole and
// each named thing on it, as run.ts reads it; or the rails from the first post forward, the first
// gap left bare or laid twice, or the last post a rail goes past; or the cuts from the line's first
// end, the first inner place left whole, or the end a cut falls on, as log.ts reads them; or the
// pairs with their sums and the cards they leave, as pairs.ts reads them; or the number's place in
// each list, or between which two of its numbers it falls, as lists.ts reads it, or its place on the
// row gone on by its rule, or the two it falls between, as steps.ts reads it. A learner
// makes no supposition by a tap: the lesson's fork plays it by its option, and the tutor by its
// handle.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { givenAt, thingAt } from "./box.js";
import { clueHeld, hidingPlaces, namesOf, queueFault } from "./clues.js";
import { ways } from "./gears.js";
import { type Line, maxPlaces, moveAt, placesOf, type State } from "./line.js";
import { omitted } from "./lines.js";
import { numberNamed, supposedNumberOf } from "./lists.js";
import { cutsNamed, maxCuts, supposedCutsOf, takesCuts } from "./log.js";
import { allows, type Operation } from "./operation.js";
import { maxSigned, pairsNamed, supposedPairsOf } from "./pairs.js";
import { maxPart, type Pattern, patternOf, thingOn } from "./pattern.js";
import { noOptions, readNone } from "./posts.js";
import { runIn, runNamed, type Span } from "./run.js";
import { type RowTried, rowTried } from "./steps.js";
import { ASKED, idPattern, maxBox, maxLineCard } from "./things.js";
import { supposedWaysOf, waysOf } from "./ways.js";

/** The forms of a supposition, each by the member its move and its state name it by. */
export type Form = "part" | "queue" | "ways" | "gaps" | "cuts" | "pairs" | "number";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/**
 * The form of a supposition the line takes: a number where it is lists of numbers or its steps are
 * written; the pairs where
 * its cards are joined so; the ways where it has gears; a queue where clues place
 * its names, which make one with names hidden on its "?"; a part where it gives a thing on a
 * place; else the rails where it gives posts; the cuts where it is drawn as a log or a pole; none
 * where it does none of these. A row of named pictures with no clues is a row whose part repeats.
 */
export function formOf(line: Line): Form | undefined {
  if (line.lists !== null || line.steps !== null) return "number";
  if (line.pairs) return "pairs";
  if (line.gears !== null) return "ways";
  if (line.clues.length > 0 && queueFault(line) === undefined) return "queue";
  const given = (line.holds ?? []).some((held) => held !== null && held !== ASKED);
  if (given) return "part";
  if (line.posts.length > 0) return "gaps";
  return takesCuts(line) ? "cuts" : undefined;
}

/** The number held against a row whose steps are written, with what it gives, or null where none is. */
export function supposedRowOf(line: Line, state: State): RowTried | null {
  const number = line.steps === null ? "no-number" : numberNamed(state.supposed);
  return typeof number === "string" ? null : rowTried(line, patternOf(line), number);
}

/** The most rails a supposition lays. */
export const maxRails = maxPlaces;

const railsSchema = (description: string) => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxRails,
});

/** The rails a move or a state names, 1 to the most, or why it names none. */
function railsOf(value: unknown): number | "no-rails" {
  if (!only(value, "gaps")) return "no-rails";
  const gaps = value.gaps;
  return Number.isInteger(gaps) && (gaps as number) >= 1 && (gaps as number) <= maxRails
    ? (gaps as number)
    : "no-rails";
}

/**
 * The rails supposed in a state, or null: what names no count of rails, or a count on a line of
 * another form, counts as none.
 */
export function supposedRailsOf(line: Line, state: State): number | null {
  const rails = formOf(line) === "gaps" ? railsOf(state.supposed) : "no-rails";
  return typeof rails === "string" ? null : rails;
}

/** What supposed rails give along the posts. */
export interface RailsSupposition {
  /** The gaps the rails lie on, each by its two posts, forward from the first post, each once. */
  readonly laid: readonly (readonly [number, number])[];
  /** The first gap a rail is missing from, where the rails are fewer than the gaps. */
  readonly bare: readonly [number, number] | null;
  /** The first gap a rail lies on again, round a ring, where they are more than its gaps. */
  readonly twice: readonly [number, number] | null;
  /** The last post of an open line, past which a rail more has no post to go to. */
  readonly past: number | null;
}

/**
 * Rails laid on the posts of a state from the first forward, one on each gap between neighbouring
 * posts — round a ring past the last post to the first —: up to the first gap left bare where they
 * are fewer than the gaps; where more, round a ring the first gap again, on an open line the last
 * post, which a rail more goes past. A lone post round a ring has its one gap, to itself.
 */
export function railsSupposition(line: Line, state: State, rails: number): RailsSupposition {
  const on = placesOf(line, state, "posts");
  const gaps: (readonly [number, number])[] = [];
  for (let i = 0; i + 1 < on.length; i++) gaps.push([on[i] as number, on[i + 1] as number]);
  if (line.closed && on.length > 0) gaps.push([on.at(-1) as number, on[0] as number]);
  const more = rails > gaps.length;
  return {
    laid: gaps.slice(0, rails),
    bare: rails < gaps.length ? (gaps[rails] as readonly [number, number]) : null,
    twice: more && line.closed ? (gaps[0] ?? null) : null,
    past: more && !line.closed ? (on.at(-1) ?? null) : null,
  };
}

const cutsSchema = (description: string) => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxCuts,
});

const pairsSupposed = (description: string) => ({
  pairs: { description, type: "integer", minimum: 1, maximum: maxSigned / 2 },
  alone: {
    description:
      "Whether the one card the pairs leave, the middle one, or with signs the last, is added alone; false where left out.",
    type: "boolean",
  },
  off: {
    description:
      "Whether that card is taken away alone in place of added, of a row with signs; false where left out, and never beside alone.",
    type: "boolean",
  },
});

const numberSupposed = (description: string) => ({
  number: { description, type: "integer", minimum: 0, maximum: maxLineCard },
});

const partSchema = (description: string) => ({
  description,
  type: "array",
  items: { description: "A thing of the part, by its ID.", $ref: "#/$defs/thing-id" },
  minItems: 1,
  maxItems: maxPart,
});

const queueSchema = (description: string) => ({
  description,
  type: "array",
  items: {
    description: "A name hidden in the row of options, by its thing's ID.",
    $ref: "#/$defs/thing-id",
  },
  minItems: 1,
  maxItems: maxBox,
  uniqueItems: true,
});

const runSchema = (description: string) => ({
  description,
  type: "array",
  items: { description: "A place, by its number.", $ref: "#/$defs/place" },
  minItems: 2,
  maxItems: 2,
});

const waysSchema = (description: string) => ({
  description,
  type: "array",
  items: { description: "A gear's way.", type: "string", enum: [...ways] },
  minItems: 1,
  maxItems: maxPlaces,
});

const only = (value: unknown, member: Form): value is { readonly [name: string]: unknown } =>
  isObject(value) && Object.keys(value).every((name) => name === member);

/** The part a move or a state names: 1 to `maxPart` IDs of the line's things, or why it names none. */
function partOf(line: Line, value: unknown): readonly string[] | "no-part" | "no-thing" {
  if (!only(value, "part")) return "no-part";
  const part = value.part;
  if (
    !Array.isArray(part) ||
    part.length === 0 ||
    part.length > maxPart ||
    part.some((id) => typeof id !== "string")
  ) {
    return "no-part";
  }
  return part.every((id) => line.things.has(id as string)) ? (part as string[]) : "no-thing";
}

/**
 * The queue a move or a state names: the names hidden in the box, each once, as many as the "?",
 * front first; or why it names none.
 */
function queueOf(line: Line, value: unknown): readonly string[] | "no-queue" | "not-hidden" {
  if (!only(value, "queue")) return "no-queue";
  const queue = value.queue;
  const { hidden } = namesOf(line);
  if (
    !Array.isArray(queue) ||
    queue.length !== hidden.length ||
    queue.some((id) => typeof id !== "string") ||
    new Set(queue).size !== queue.length
  ) {
    return "no-queue";
  }
  return queue.every((id) => hidden.includes(id as string)) ? (queue as string[]) : "not-hidden";
}

/**
 * The part supposed in a state, or null. A state reported from outside the kind may hold anything
 * under "supposed": what names no part of the line's things, or a part on a line of the other form,
 * counts as none.
 */
export function supposedOf(line: Line, state: State): readonly string[] | null {
  const part = formOf(line) === "part" ? partOf(line, state.supposed) : "no-part";
  return typeof part === "string" ? null : part;
}

/**
 * The queue supposed in a state, or null. What names no queue of the names hidden counts as none,
 * as a part does.
 */
export function supposedQueueOf(line: Line, state: State): readonly string[] | null {
  const queue = formOf(line) === "queue" ? queueOf(line, state.supposed) : "no-queue";
  return typeof queue === "string" ? null : queue;
}

/** What a supposition gives along the line: the thing the part puts on each place checked. */
export interface Supposition {
  /** Each place the scene gives a thing, in order up to the break, with the part's thing for it. */
  readonly laid: readonly { readonly place: number; readonly thing: string }[];
  /** The first place whose given thing is not the part's, or null where every one agrees. */
  readonly breaks: number | null;
  /** The part's thing for the place where it breaks, going round a ring as far as it takes. */
  readonly puts: string | null;
}

/**
 * The part laid along the line from its first place — round a ring from the top —, against each
 * place the scene gives a thing: up to and with the first whose thing differs, or, where none
 * does, every such place. A place to fill takes nothing, so the answer the fork leads to stays the
 * learner's to give. Round a ring the part goes on past the first place until it comes back to its
 * own start there, so a part whose length the ring's does not hold breaks at the join.
 */
export function supposition(line: Line, part: readonly string[]): Supposition {
  const laid: { place: number; thing: string }[] = [];
  const round = line.closed ? lcm(line.places, part.length) : line.places;
  for (let i = 0; i < round; i++) {
    const place = line.first + (i % line.places);
    const given = givenAt(line, place);
    if (given === null || given === ASKED) continue;
    const thing = part[i % part.length] as string;
    if (i < line.places) laid.push({ place, thing });
    if (thing !== given) return { laid, breaks: place, puts: thing };
  }
  return { laid, breaks: null, puts: null };
}

/**
 * The rule a line's row goes on by up to a place, or null where it has none, or where its step
 * comes to a number that no thing of the line shows, on a place before it that the scene leaves to
 * fill.
 */
function goesTo(line: Line, at: number): Pattern | null {
  const pattern = patternOf(line);
  if (typeof pattern === "string") return null;
  for (let place = line.first; place < at; place++) {
    const given = givenAt(line, place);
    if (given !== null && given !== ASKED) continue;
    if (thingOn(line, pattern, place - line.first) === null) return null;
  }
  return pattern;
}

/** The place a move or a state supposes to be the one asked, or why it names none. */
function supposableAt(line: Line, value: unknown): number | "no-place" | "left-out" | "no-repeat" {
  const at = moveAt(line, value as Json);
  if (at === undefined) return "no-place";
  if (omitted(line.lines, at)) return "left-out";
  return goesTo(line, at) === null ? "no-repeat" : at;
}

/**
 * The place supposed in a state, or null: what names no place of the line, one its lines leave out
 * or one of a row that goes on by no rule counts as none.
 */
export function supposedAtOf(line: Line, state: State): number | null {
  const at = formOf(line) === "part" ? supposableAt(line, state.supposed) : "no-place";
  return typeof at === "string" ? null : at;
}

/** The run of places supposed in a state, by its first and last, or null. */
export const supposedRunOf = (line: Line, state: State): Span | null =>
  formOf(line) === "part" ? runIn(line, state) : null;

/** What a place supposed gives along the line. */
export interface PlaceSupposition {
  readonly place: number;
  /** Each place before it that holds nothing in the state, in order, with the rule's thing for it. */
  readonly laid: readonly { readonly place: number; readonly thing: string }[];
}

/**
 * The rule of the row gone on with from the row's first place up to the place supposed, on
 * each place that holds nothing yet: a place the scene gives a thing or the learner filled keeps
 * it, and the place supposed itself takes nothing, so what stands there stays the learner's to say.
 */
export function placeSupposition(line: Line, state: State, at: number): PlaceSupposition {
  const pattern = goesTo(line, at) as Pattern;
  const laid: { place: number; thing: string }[] = [];
  for (let place = line.first; place < at; place++) {
    const held = thingAt(line, state, place);
    if (held !== null && held !== ASKED) continue;
    laid.push({ place, thing: thingOn(line, pattern, place - line.first) as string });
  }
  return { place: at, laid };
}

function lcm(a: number, b: number): number {
  let [x, y] = [a, b];
  while (y !== 0) [x, y] = [y, x % y];
  return (a / x) * b;
}

/** What a supposed queue gives: the names on the "?" and the first clue they break. */
export interface QueueSupposition {
  /** Each place that hides a name, front first, with the name supposed on it. */
  readonly laid: readonly { readonly place: number; readonly name: string }[];
  /**
   * The first clue, in the statement's order, that the queue breaks, by its ID, with the places it
   * names, ascending: both names' for a pair, the name's for a clue of places; null where the queue
   * keeps every clue.
   */
  readonly breaks: { readonly clue: string; readonly places: readonly number[] } | null;
}

/**
 * The names of a supposed queue laid on the places that hide them, front first, with the names
 * given on their places, held against the clues in the statement's order up to the first the queue
 * breaks. The queue is one the kind took, as many names hidden as places that hide them.
 */
export function queueSupposition(line: Line, queue: readonly string[]): QueueSupposition {
  const laid = hidingPlaces(line).map((place, i) => ({ place, name: queue[i] as string }));
  const at = new Map<string, number>(namesOf(line).given);
  for (const { place, name } of laid) at.set(name, place);
  for (const clue of line.clues) {
    const [kept, places] = clueHeld(
      clue,
      (name) => at.get(name) as number,
      line.closed ? line.places : undefined,
    );
    if (!kept) return { laid, breaks: { clue: clue.id, places } };
  }
  return { laid, breaks: null };
}

export const suppose: Operation<Form> = {
  name: "suppose",
  schema: {
    options: noOptions(
      'Suppose, the move of a fork\'s option: on a line of gears, which way each gear turns, held against the chain from the driver out, the first gear that breaks the rule marked; on a line whose names make a queue with names hidden, which names stand on the "?", the first clue they break marked; else, on a line that gives things on its places, which part repeats, laid along the line from its first place against the things the scene gives, the first that differs marked, or, where they repeat a part or keep a step, which place is the one asked, the rule of the row laid on every place to fill before it and that place ringed, or on an open line which places in a row the question counts, all ringed as one and each thing with a name among them marked; else, on a line that gives posts, how many rails join them, laid from the first post forward, the first gap left bare or laid twice, or the last post a rail goes past, marked; else, on a log or a pole, how many cuts it takes, laid on its inner places from its first end, the first place left whole, or the end a cut falls on, marked; on a row of cards joined in pairs, how many pairs its cards make, joined from its ends inward, each card they leave marked, the middle one too where a pair more joins it with itself, or, "alone", added by itself, or, where the cards stand with signs, how many pairs of neighbours from the left, the last card left out, added by itself or, "off", taken away; on lists of numbers, which number stands in every one, its place in each ringed, or the two numbers it falls between; on a row whose steps are written, which number is the one asked, the row gone on by its rule as far as it, its place ringed, or the two numbers it falls between; no parameters.',
    ),
    move: {
      description:
        'Suppose a part that repeats, the place asked, the places in a row the question counts, the names on the "?" of a queue, the ways of the gears, the rails that join the posts, the cuts of a log, the pairs of a row, or the number in every list or on the place asked of a row.',
      oneOf: [
        {
          description: "A part that repeats, where the line gives things on its places.",
          type: "object",
          properties: {
            part: partSchema(
              `The part supposed: 1 to ${maxPart} things of the line, by their IDs, in the order it repeats from the line's first place.`,
            ),
          },
          required: ["part"],
        },
        {
          description:
            "The place the statement asks about, where the line gives things on its places that repeat a part, or that keep a step whose number on each place to fill before it a thing of the line shows.",
          type: "object",
          properties: {
            at: {
              description:
                "The place supposed, by its number: a place of the line, none its lines leave out.",
              $ref: "#/$defs/place",
            },
          },
          required: ["at"],
        },
        {
          description:
            "The places in a row the question counts, as those between two, where an open line gives things on its places.",
          type: "object",
          properties: {
            run: runSchema(
              "The first place and the last of the run, by their numbers, the first no later than the last; one place where both are one. Neither is a place the lines leave out.",
            ),
          },
          required: ["run"],
        },
        {
          description: 'A queue, where the line\'s names make one with names hidden on its "?".',
          type: "object",
          properties: {
            queue: queueSchema(
              'The names hidden in the row of options, each once, as many as the line\'s "?" — round a ring its "?" and its empty places —, in the order they stand on them, front first.',
            ),
          },
          required: ["queue"],
        },
        {
          description: "The ways of the gears, where the line has gears.",
          type: "object",
          properties: {
            ways: waysSchema(
              "A way for each gear, one for each of the line's places, from its first place on: clockwise, anticlockwise or still, the driver's among them.",
            ),
          },
          required: ["ways"],
        },
        {
          description:
            "How many rails join the posts, where the line gives posts and no thing on its places.",
          type: "object",
          properties: {
            gaps: railsSchema(
              `The rails supposed, 1 to ${maxRails}, laid from the first post forward, one on each gap between neighbouring posts.`,
            ),
          },
          required: ["gaps"],
        },
        {
          description: "How many cuts a log takes, where the line is drawn as a log or a pole.",
          type: "object",
          properties: {
            cuts: cutsSchema(
              `The cuts supposed, 1 to ${maxCuts}, laid on the inner places one after another from the line's first end.`,
            ),
          },
          required: ["cuts"],
        },
        {
          description: "How many pairs a row's cards make, where they are joined in pairs.",
          type: "object",
          properties: pairsSupposed(
            "The pairs supposed, joined from the row's ends inward; on a row of an odd count one more than its pairs joins the middle card with itself. With signs, neighbours joined from the left, no more than the row has.",
          ),
          required: ["pairs"],
        },
        {
          description:
            "The number in every list, where the line is lists of numbers, or on the place asked, where the row's steps are written.",
          type: "object",
          properties: numberSupposed(
            "The number held against each list, or against the row, which must come to it or past it on the places drawn.",
          ),
          required: ["number"],
        },
      ],
      unevaluatedProperties: false,
    },
    state: {
      member: "supposed",
      schema: {
        description: "The supposition made last, or null where none is.",
        oneOf: [
          {
            description: "A part that repeats, supposed.",
            type: "object",
            properties: { part: partSchema("The part, by its things' IDs.") },
            required: ["part"],
          },
          {
            description: "The place asked, supposed.",
            type: "object",
            properties: {
              at: { description: "The place, by its number.", $ref: "#/$defs/place" },
            },
            required: ["at"],
          },
          {
            description: "The places in a row the question counts, supposed.",
            type: "object",
            properties: { run: runSchema("The run's first place and its last.") },
            required: ["run"],
          },
          {
            description: 'A queue supposed on the "?".',
            type: "object",
            properties: { queue: queueSchema("The names, front first, by their things' IDs.") },
            required: ["queue"],
          },
          {
            description: "The ways of the gears supposed.",
            type: "object",
            properties: { ways: waysSchema("A way for each gear, from the line's first place.") },
            required: ["ways"],
          },
          {
            description: "The rails supposed.",
            type: "object",
            properties: { gaps: railsSchema("The count of rails.") },
            required: ["gaps"],
          },
          {
            description: "The cuts supposed.",
            type: "object",
            properties: { cuts: cutsSchema("The count of cuts.") },
            required: ["cuts"],
          },
          {
            description: "The pairs supposed.",
            type: "object",
            properties: pairsSupposed("The count of pairs."),
            required: ["pairs"],
          },
          {
            description: "The number in every list, or on the place asked of a row, supposed.",
            type: "object",
            properties: numberSupposed("The number."),
            required: ["number"],
          },
          { description: "No supposition.", type: "null" },
        ],
        unevaluatedProperties: false,
      },
    },
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    if (readNone(value, path, errors) === undefined) return undefined;
    const form = formOf(line);
    if (form === undefined) {
      errors.push({
        path,
        message:
          'things the line gives on its places, against which a part is supposed, names hidden on its "?", whose queue is supposed, gears, whose ways are supposed, posts, whose rails are supposed, a log or a pole, whose cuts are supposed, or lists of numbers',
      });
    }
    // A number is held against a row by its rule, so a row that keeps none takes none.
    if (line.steps !== null) {
      const rule = patternOf(line);
      const why =
        typeof rule === "string"
          ? rule
          : "form" in rule.rule
            ? undefined
            : "a row that keeps a step";
      if (why !== undefined) {
        errors.push({ path, message: why });
        return undefined;
      }
    }
    return form;
  },
  start: () => null,
  goalless: true,
  scene: [
    {
      description:
        'A supposition only where the line gives a thing on a place to hold a part against, a "?" for a name of a queue, a ring of names by clues, gears, posts for rails, is a log or a pole for cuts, or is lists of numbers.',
      not: {
        properties: {
          operations: allows("suppose"),
          line: {
            description:
              'A line that gives no thing and no "?" on its places, has no gears, no posts and no lists of numbers, and is no log and no pole.',
            not: {
              anyOf: [
                {
                  description: 'A line that gives a thing or the "?" on a place.',
                  properties: {
                    holds: {
                      description: 'Places of which one holds a thing or the "?".',
                      contains: {
                        description: 'A thing by its ID, or the "?".',
                        type: "string",
                        pattern: `${idPattern.source}|^\\?$`,
                      },
                    },
                  },
                  required: ["holds"],
                },
                {
                  description: "A ring whose clues place names on its empty places.",
                  properties: {
                    closed: { description: "A ring.", const: true },
                    clues: { description: "Clues given." },
                  },
                  required: ["closed", "clues"],
                },
                {
                  description: "A line of gears.",
                  properties: { gears: { description: "Gears given." } },
                  required: ["gears"],
                },
                {
                  description: "A line that gives posts.",
                  properties: {
                    posts: { description: "A post or more given.", type: "array", minItems: 1 },
                  },
                  required: ["posts"],
                },
                {
                  description: "A line drawn as a log or a pole.",
                  properties: { body: { description: "Given." } },
                  required: ["body"],
                },
                {
                  description: "Lists of numbers.",
                  properties: { lists: { description: "Given." } },
                  required: ["lists"],
                },
              ],
            },
          },
        },
        required: ["operations", "line"],
      },
    },
  ],

  play(line: Line, form: Form, state: State, move: Json): Played<State> {
    if (form === "gaps") {
      const rails = railsOf(move);
      if (typeof rails === "string") return refuse(rails);
      if (supposedRailsOf(line, state) === rails) return { ok: true, state };
      return { ok: true, state: { ...state, supposed: { gaps: rails } } };
    }
    if (form === "cuts") {
      const cuts = cutsNamed(move);
      if (typeof cuts === "string") return refuse(cuts);
      if (supposedCutsOf(line, state) === cuts) return { ok: true, state };
      return { ok: true, state: { ...state, supposed: { cuts } } };
    }
    if (form === "pairs") {
      const pairs = pairsNamed(line, move);
      if (typeof pairs === "string") return refuse(pairs);
      const before = supposedPairsOf(line, state);
      const same = (["pairs", "alone", "off"] as const).every((m) => before?.[m] === pairs[m]);
      if (same) return { ok: true, state };
      const supposed = {
        pairs: pairs.pairs,
        ...(pairs.alone ? { alone: true } : {}),
        ...(pairs.off ? { off: true } : {}),
      };
      return { ok: true, state: { ...state, supposed } };
    }
    if (form === "number") {
      const number = numberNamed(move);
      if (typeof number === "string") return refuse(number);
      if (line.steps !== null && rowTried(line, patternOf(line), number) === null)
        return refuse("off-row");
      const before =
        line.steps === null ? supposedNumberOf(line, state) : supposedRowOf(line, state)?.number;
      if (before === number) return { ok: true, state };
      return { ok: true, state: { ...state, supposed: { number } } };
    }
    if (form === "part" && isObject(move) && "run" in move && !("part" in move)) {
      const run = runNamed(line, move);
      if (typeof run === "string") return refuse(run);
      if (supposedRunOf(line, state)?.join() === run.join()) return { ok: true, state };
      return { ok: true, state: { ...state, supposed: { run: [...run] } } };
    }
    if (form === "part" && isObject(move) && "at" in move && !("part" in move)) {
      const at = supposableAt(line, move);
      if (typeof at === "string") return refuse(at);
      if (supposedAtOf(line, state) === at) return { ok: true, state };
      return { ok: true, state: { ...state, supposed: { at } } };
    }
    const read =
      form === "part"
        ? partOf(line, move)
        : form === "queue"
          ? queueOf(line, move)
          : waysOf(line, move);
    if (typeof read === "string") return refuse(read);
    // A part that breaks on a place the lines leave out would break where nothing is drawn.
    if (form === "part" && line.lines !== null) {
      const { breaks } = supposition(line, read);
      if (breaks !== null && omitted(line.lines, breaks)) return refuse("left-out");
    }
    const before =
      form === "part"
        ? supposedOf(line, state)
        : form === "queue"
          ? supposedQueueOf(line, state)
          : supposedWaysOf(line, state);
    if (before !== null && before.join() === read.join()) return { ok: true, state };
    return { ok: true, state: { ...state, supposed: { [form]: [...read] } } };
  },

  // A supposition brings no goal closer and changes no state a goal reads, so the search tries
  // none: every part of the line's things, every queue of its names, every way of each gear, or
  // every count of rails or of cuts, would multiply a scene's graph for nothing.
  moves: () => [],
};
