// A supposition, the move of a fork whose options are guesses rather than acts on the scene: one
// operation, `suppose`, whose form the scene decides — `{part}`, which part a row repeats, on a line
// that gives things on its places; `{queue}`, which names stand on the "?", on a line whose names
// make a queue with names hidden; `{ways}`, which way each gear turns, on a line of gears. It keeps
// the supposition under "supposed" and changes nothing else, and the panel lays what it gives: the
// part along the line from its first place, against each thing the scene gives, up to the first
// that differs; the names on the "?" and the first clue they break; or each gear's way and the
// first gear that breaks the rule, which ways.ts finds. A learner makes no supposition by a tap:
// the lesson's fork plays it by its option, and the tutor by its handle.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { givenAt } from "./box.js";
import { type Clue, namesOf, queueFault } from "./clues.js";
import { ways } from "./gears.js";
import { type Line, maxPlaces, type State } from "./line.js";
import { allows, type Operation } from "./operation.js";
import { maxPart } from "./pattern.js";
import { noOptions, readNone } from "./posts.js";
import { ASKED, idPattern, maxBox } from "./things.js";
import { supposedWaysOf, waysOf } from "./ways.js";

/** The forms of a supposition, each by the member its move and its state name it by. */
export type Form = "part" | "queue" | "ways";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/**
 * The form of a supposition the line takes: the ways where it has gears; a queue where clues place
 * its names, which make one with names hidden on its "?"; else a part where it gives a thing on a
 * place; none where it does none of these. A row of named pictures with no clues is a row whose
 * part repeats.
 */
export function formOf(line: Line): Form | undefined {
  if (line.gears !== null) return "ways";
  if (line.clues.length > 0 && queueFault(line) === undefined) return "queue";
  const given = (line.holds ?? []).some((held) => held !== null && held !== ASKED);
  return given ? "part" : undefined;
}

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
    description: "A name hidden in Pip's box, by its thing's ID.",
    $ref: "#/$defs/thing-id",
  },
  minItems: 1,
  maxItems: maxBox,
  uniqueItems: true,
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

/** The part a move or a state names: 1 to 4 IDs of the line's things, or why it names none. */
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

function lcm(a: number, b: number): number {
  let [x, y] = [a, b];
  while (y !== 0) [x, y] = [y, x % y];
  return (a / x) * b;
}

/** What a supposed queue gives: the names on the "?" and the first clue they break. */
export interface QueueSupposition {
  /** Each "?" of the line, front first, with the name supposed on it. */
  readonly laid: readonly { readonly place: number; readonly name: string }[];
  /**
   * The first clue, in the statement's order, that the queue breaks, by its ID, with the places it
   * names, ascending: both names' for a pair, the name's for a clue of places; null where the queue
   * keeps every clue.
   */
  readonly breaks: { readonly clue: string; readonly places: readonly number[] } | null;
}

/** Whether a clue holds of names on places, and the places it names. */
function held(clue: Clue, at: ReadonlyMap<string, number>): [boolean, number[]] {
  if ("name" in clue) {
    const place = at.get(clue.name) as number;
    return [clue.places.includes(place) === (clue.form === "at"), [place]];
  }
  const front = at.get(clue.front) as number;
  const back = at.get(clue.back) as number;
  const kept = clue.form === "before" ? front < back : front + 1 === back;
  return [kept, [front, back].sort((a, b) => a - b)];
}

/**
 * The names of a supposed queue laid on the "?", front first, with the names the line gives on
 * their places, held against the clues in the statement's order up to the first the queue breaks.
 * The queue is one the kind took, as many names hidden as "?".
 */
export function queueSupposition(line: Line, queue: readonly string[]): QueueSupposition {
  const asked = (line.holds ?? []).flatMap((item, i) => (item === ASKED ? [line.first + i] : []));
  const laid = asked.map((place, i) => ({ place, name: queue[i] as string }));
  const at = new Map<string, number>(namesOf(line).given);
  for (const { place, name } of laid) at.set(name, place);
  for (const clue of line.clues) {
    const [kept, places] = held(clue, at);
    if (!kept) return { laid, breaks: { clue: clue.id, places } };
  }
  return { laid, breaks: null };
}

export const suppose: Operation<Form> = {
  name: "suppose",
  schema: {
    options: noOptions(
      'Suppose, the move of a fork\'s option: on a line of gears, which way each gear turns, held against the chain from the driver out, the first gear that breaks the rule marked; on a line whose names make a queue with names hidden, which names stand on the "?", the first clue they break marked; else, on a line that gives things on its places, which part repeats, laid along the line from its first place against the things the scene gives, the first that differs marked; no parameters.',
    ),
    move: {
      description:
        'Suppose a part that repeats, the names on the "?" of a queue, or the ways of the gears.',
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
          description: 'A queue, where the line\'s names make one with names hidden on its "?".',
          type: "object",
          properties: {
            queue: queueSchema(
              "The names hidden in Pip's box, each once, as many as the line's \"?\", in the order they stand on them, front first.",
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
          'things the line gives on its places, against which a part is supposed, names hidden on its "?", whose queue is supposed, or gears, whose ways are supposed',
      });
    }
    return form;
  },
  start: () => null,
  goalless: true,
  scene: [
    {
      description:
        'A supposition only where the line gives a thing on a place to hold a part against, a "?" for a name of a queue, or gears.',
      not: {
        properties: {
          operations: allows("suppose"),
          line: {
            description: 'A line that gives no thing and no "?" on its places, and has no gears.',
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
                  description: "A line of gears.",
                  properties: { gears: { description: "Gears given." } },
                  required: ["gears"],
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
    const read =
      form === "part"
        ? partOf(line, move)
        : form === "queue"
          ? queueOf(line, move)
          : waysOf(line, move);
    if (typeof read === "string") return refuse(read);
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
  // none: every part of the line's things, every queue of its names, or every way of each gear,
  // would multiply a scene's graph for nothing.
  moves: () => [],
};
