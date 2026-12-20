// The operation change: a learner plays a queue's changes on the sheet — one leaves, one joins at
// the end from the row of options, one passes the name just in front —, as story.ts sets them out. The state
// keeps the queue it makes, its names front first, so two orders of moves that make one queue are
// one state, as a step of a lesson that expects a queue compares it.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { named } from "./clues.js";
import type { Line, State } from "./line.js";
import type { Operation } from "./operation.js";
import { noOptions, readNone } from "./posts.js";
import { changed, changeOf, nameSchema, type Run, runOf } from "./story.js";
import { ASKED } from "./things.js";

/** The queue of names a state holds: the change's member, else the queue as the line lays it. */
export function queueIn(line: Line, run: Run, state: State): string[] {
  const value = state.queue;
  if (!Array.isArray(value)) return [...run.items];
  // A state reported from outside the kind may hold anything there: an item that is no name of the
  // line, or a name again, counts as none, and the queue holds no more names than its places.
  const queue: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && named(line, item) && !queue.includes(item)) queue.push(item);
  }
  return queue.slice(0, run.room);
}

/**
 * The operation's parameters, none, where the line lays a queue with no "?"; undefined with its
 * error added.
 */
function readQueue(value: unknown, line: Line, path: string, errors: SceneError[]) {
  const read = readNone(value, path, errors);
  if (read === undefined) return undefined;
  const run = runOf(line);
  if (typeof run === "string" || run.items.includes(ASKED)) {
    errors.push({
      path,
      message:
        typeof run === "string"
          ? run
          : 'a queue with no "?": the changes move names the scene gives on places',
    });
    return undefined;
  }
  return run;
}

export const change: Operation<Run> = {
  name: "change",
  schema: {
    options: noOptions(
      'Change the queue the line lays — a name leaves, joins at the end from the row of options, or passes the one just in front —, a queue of names given on places with no "?"; no parameters.',
    ),
    move: {
      description: "Change the queue.",
      $ref: "#/$defs/change",
      unevaluatedProperties: false,
    },
    state: {
      member: "queue",
      schema: {
        description: "The names of the queue now, front first, from the queue's front place on.",
        type: "array",
        items: nameSchema("A name."),
        uniqueItems: true,
      },
    },
  },
  read: readQueue,
  start: (_line: Line, run: Run): Json => [...run.items],

  play(line: Line, run: Run, state: State, move: Json): Played<State> {
    const c = changeOf(move);
    if (c === undefined) return { ok: false, reason: "not-a-change" };
    const next = changed(line, queueIn(line, run, state), run.room, c);
    return typeof next === "string"
      ? { ok: false, reason: next }
      : { ok: true, state: { ...state, queue: next } };
  },

  // Each name leaving, front first; each name of the box joining, in its order, while a place is
  // empty behind the queue; each name but the first passing.
  moves(line: Line, run: Run, state: State): readonly Json[] {
    const queue = queueIn(line, run, state);
    const joins =
      queue.length < run.room
        ? line.box.filter((id) => named(line, id) && !queue.includes(id))
        : [];
    return [
      ...queue.map((id) => ({ leaves: id })),
      ...joins.map((id) => ({ joins: id })),
      ...queue.slice(1).map((id) => ({ passes: id })),
    ];
  },
};
