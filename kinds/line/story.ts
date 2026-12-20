// A queue that changes: one leaves and those behind move up a place, one joins at the end, on the
// first empty place behind the queue, one passes the name just in front of it and they swap. The
// story of a statement — Tom gets his balloon and goes, then Kai joins the end — is a member of the
// line, read here, which the goal of a queue plays after the clues, and change.ts lets a learner
// play the same changes on the sheet. What the story reads is the line's alone and reaches no
// solver: a module of show handles reads the line.
import { array, isObject, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Frame, named, namesOf, queueFault } from "./clues.js";
import type { Schema } from "./operation.js";
import { ASKED, type Held } from "./things.js";

/** The most changes a story tells. */
export const maxStory = 12;

/**
 * The forms of a change: `leaves`, the name leaves the queue, and those behind it move up a place;
 * `joins`, the name, waiting in the row of options, stands on the first empty place behind the queue;
 * `passes`, the name swaps places with the one just in front of it.
 */
export const changeForms = ["leaves", "joins", "passes"] as const;

/** A change of the queue, by its form and the name it moves. */
export interface Change {
  readonly form: (typeof changeForms)[number];
  readonly name: string;
}

/**
 * The queue a line lays: its front place, the first that holds a name or a "?", what the queue's
 * places hold from it on, side by side, and how many places it may take, from its front to the
 * line's last place. The places before the front hold what has no name — a bus, a flag, nothing.
 */
export interface Run {
  readonly front: number;
  readonly items: readonly string[];
  readonly room: number;
}

/**
 * The queue a line lays, or why it lays none: names round a ring, no name on a place or "?", a
 * queue with a gap, or with a thing behind it, where a name joining at its end would stand, or a
 * name on two of its places.
 */
export function runOf(frame: Frame): Run | string {
  if (frame.closed) return "names on an open line, never a ring";
  const holds = frame.holds ?? [];
  const inQueue = (held: Held | undefined) => held === ASKED || named(frame, held ?? null);
  const start = holds.findIndex(inQueue);
  if (start === -1) return 'a queue: a name or a "?" on a place of the line';
  let end = start;
  while (end < holds.length && inQueue(holds[end])) end++;
  if (holds.slice(end).some((held) => held !== null)) {
    return 'a queue of names and "?" side by side from its front, with only empty places behind it';
  }
  const names = holds.slice(start, end).filter((held) => held !== ASKED);
  if (new Set(names).size < names.length) return "a name on one place of the line at most";
  return {
    front: frame.first + start,
    items: holds.slice(start, end) as string[],
    room: frame.places - start,
  };
}

/** The queue after a change, or the short code of why the change cannot be made. */
export function changed(
  frame: Frame,
  queue: readonly string[],
  room: number,
  change: Change,
): string[] | string {
  const { form, name } = change;
  const at = queue.indexOf(name);
  if (form === "joins") {
    if (!frame.box.includes(name)) return "not-in-box";
    if (!named(frame, name)) return "not-a-name";
    if (at !== -1) return "in-queue";
    if (queue.length >= room) return "full";
    return [...queue, name];
  }
  if (at === -1) return "not-in-queue";
  if (form === "leaves") return queue.filter((_, i) => i !== at);
  if (at === 0) return "first";
  const next = [...queue];
  next[at - 1] = name;
  next[at] = queue[at - 1] as string;
  return next;
}

/** A change a move or a story's item holds, or undefined where it holds none. */
export function changeOf(value: unknown): Change | undefined {
  if (!isObject(value)) return undefined;
  const keys = Object.keys(value);
  const form = changeForms.find((f) => f === keys[0]);
  const name = form === undefined ? undefined : value[form];
  return keys.length === 1 && form !== undefined && typeof name === "string"
    ? { form, name }
    : undefined;
}

/**
 * What each place of the line holds with the queue on its places: before the front as the scene
 * gives it, then the names, then nothing.
 */
export function rowOf(frame: Frame, run: Run, queue: readonly string[]): Held[] {
  return Array.from({ length: frame.places }, (_, i) => {
    const place = frame.first + i;
    if (place < run.front) return frame.holds?.[i] ?? null;
    return queue[place - run.front] ?? null;
  });
}

// What a refusal of a change of the story says.
const refusals: Readonly<Record<string, string>> = {
  "not-in-queue": "a name in the queue when the change comes",
  first: "a name behind the first when it passes: the first passes nobody",
  "not-in-box": "a name among the options, where it waits to join",
  "not-a-name": "a name among the options, where it waits to join",
  "in-queue": "a name out of the queue when it joins",
  full: "an empty place behind the queue when a name joins",
};

/** What a refusal of a change of the story says, by its short code. */
export const refusal = (code: string): string => refusals[code] ?? code;

/**
 * The story of a line, its changes in the statement's order, or undefined with its errors added.
 * Where the queue lays every name on its place, the story is played on it; where a "?" hides a
 * name, only who is in the queue can be told without the clues, and the goal plays the rest.
 */
export function readStory(
  value: unknown,
  frame: Frame,
  path: string,
  errors: SceneError[],
): Change[] | undefined {
  const before = errors.length;
  const names = new Set(
    [...(frame.holds ?? []), ...frame.box].filter(
      (id): id is string => id !== null && named(frame, id),
    ),
  );
  const story: Change[] = [];
  array(value, path, errors, 1, maxStory)?.forEach((item, i) => {
    const at = pointer(path, i);
    const change = changeOf(item);
    if (change === undefined) {
      errors.push({ path: at, message: `a change of one form: ${changeForms.join(", ")}` });
    } else if (!names.has(change.name)) {
      errors.push({
        path: pointer(at, change.form),
        message: "a name of the queue: a thing with a name, on a place or in the row of options",
      });
    } else {
      story.push(change);
    }
  });
  if (errors.length > before) return undefined;
  const withStory = { ...frame, story };
  const run = runOf(withStory);
  const fault = typeof run === "string" ? run : queueFault(withStory);
  if (typeof run === "string" || (run.items.includes(ASKED) && fault !== undefined)) {
    errors.push({ path, message: fault as string });
    return undefined;
  }
  // Who stands in the queue is known with its names hidden: the hidden stand on the "?".
  const hidden = run.items.includes(ASKED);
  let queue = hidden
    ? [...run.items.filter((item) => item !== ASKED), ...namesOf(withStory).hidden]
    : [...run.items];
  story.forEach((change, i) => {
    if (errors.length > before) return;
    const next =
      hidden && change.form === "passes"
        ? queue.includes(change.name)
          ? queue
          : "not-in-queue"
        : changed(frame, queue, run.room, change);
    if (typeof next === "string") {
      errors.push({ path: pointer(pointer(path, i), change.form), message: refusal(next) });
    } else {
      queue = next;
    }
  });
  return errors.length > before ? undefined : story;
}

/** A name of the queue in the kind's schema, by its thing's ID. */
export const nameSchema = (description: string): Schema => ({
  description,
  $ref: "#/$defs/thing-id",
});

/** The parts of the kind's schema that a story makes: under $defs, and the line's member. */
export function storySchema(): {
  readonly defs: Readonly<Record<string, Schema>>;
  readonly member: Schema;
} {
  const form = (description: string, member: string): Schema => ({
    description,
    type: "object",
    properties: { [member]: nameSchema("The name.") },
    required: [member],
  });
  return {
    defs: {
      change: {
        description:
          'A change of the queue, by the name it moves: the queue is the names side by side from the line\'s first place that holds a name or a "?", with only empty places behind it.',
        oneOf: [
          form("The name leaves the queue, and those behind it move up a place.", "leaves"),
          form(
            "The name, waiting in the row of options, joins on the first empty place behind the queue.",
            "joins",
          ),
          form("The name swaps places with the one just in front of it.", "passes"),
        ],
      },
    },
    member: {
      description: `The changes of the queue the statement tells, in its order, on an open line, which the goal of a queue plays after the clues: each name given on a place, hidden on a "?" or, for one that joins, waiting in the row of options. A story the queue cannot play — a name that leaves or passes out of the queue, the first that passes, a name that joins in the queue or with no empty place behind it — is refused.`,
      type: "array",
      items: { description: "A change.", $ref: "#/$defs/change", unevaluatedProperties: false },
      minItems: 1,
      maxItems: maxStory,
    },
  };
}
