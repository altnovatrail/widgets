// The operation change: a learner plays a queue's changes on the sheet — one leaves, one joins at
// the end from the row of options, one passes the name just in front, and where the scene names
// them, two anywhere swap —, as story.ts sets them out; a scene may name the forms it plays, so a
// queue to put in order is changed by swaps alone. The state
// keeps the queue it makes, its names front first, so two orders of moves that make one queue are
// one state, as a step of a lesson that expects a queue compares it.
import { array, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { named } from "./clues.js";
import type { Line, State } from "./line.js";
import type { Operation } from "./operation.js";
import {
  type Change,
  changed,
  changeForms,
  changeOf,
  nameSchema,
  type Run,
  runOf,
} from "./story.js";

/** The forms of a change a learner plays where the scene names none: all but the swap. */
export const playedForms: readonly Change["form"][] = ["leaves", "joins", "passes"];

/** The queue the operation changes, and the forms of a change it plays. */
export interface ChangeOptions extends Run {
  readonly forms: readonly Change["form"][];
}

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
 * The operation's parameters, the forms it plays, where the line lays a queue with no "?";
 * undefined with its errors added.
 */
function readQueue(
  value: unknown,
  line: Line,
  path: string,
  errors: SceneError[],
): ChangeOptions | undefined {
  const before = errors.length;
  const o = object(value, path, errors, [], ["forms"]);
  if (o === undefined) return undefined;
  const forms: Change["form"][] = [];
  if (o.forms !== undefined) {
    const at = pointer(path, "forms");
    array(o.forms, at, errors, 1, changeForms.length)?.forEach((item, i) => {
      const form = changeForms.find((f) => f === item);
      if (form === undefined || forms.includes(form)) {
        errors.push({
          path: pointer(at, i),
          message: `a form of a change, once: ${changeForms.join(", ")}`,
        });
      } else {
        forms.push(form);
      }
    });
  }
  if (errors.length > before) return undefined;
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
  return { ...run, forms: o.forms === undefined ? playedForms : forms };
}

export const change: Operation<ChangeOptions> = {
  name: "change",
  schema: {
    options: {
      description:
        'Change the queue the line lays — a name leaves, joins at the end from the row of options, passes the one just in front, or two anywhere swap —, a queue of names given on places with no "?".',
      type: "object",
      properties: {
        forms: {
          description:
            "The forms of a change the learner plays, each once: leaves, joins and passes where left out; swaps only where named, as a queue to put in order by swaps of any two.",
          type: "array",
          items: { description: "A form of a change.", enum: [...changeForms] },
          minItems: 1,
          maxItems: changeForms.length,
          uniqueItems: true,
        },
      },
      unevaluatedProperties: false,
    },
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
  start: (_line: Line, run: ChangeOptions): Json => [...run.items],

  play(line: Line, run: ChangeOptions, state: State, move: Json): Played<State> {
    const c = changeOf(move);
    if (c === undefined) return { ok: false, reason: "not-a-change" };
    if (!run.forms.includes(c.form)) return { ok: false, reason: "no-form" };
    const next = changed(line, queueIn(line, run, state), run.room, c);
    return typeof next === "string"
      ? { ok: false, reason: next }
      : { ok: true, state: { ...state, queue: next } };
  },

  // Of the forms the scene plays: each name leaving, front first; each name of the box joining, in
  // its order, while a place is empty behind the queue; each name but the first passing; each two
  // names swapping, the nearer the front first.
  moves(line: Line, run: ChangeOptions, state: State): readonly Json[] {
    const queue = queueIn(line, run, state);
    const plays = (form: Change["form"]) => run.forms.includes(form);
    const joins =
      plays("joins") && queue.length < run.room
        ? line.box.filter((id) => named(line, id) && !queue.includes(id))
        : [];
    return [
      ...(plays("leaves") ? queue.map((id) => ({ leaves: id })) : []),
      ...joins.map((id) => ({ joins: id })),
      ...(plays("passes") ? queue.slice(1).map((id) => ({ passes: id })) : []),
      ...(plays("swaps")
        ? queue.flatMap((id, i) => queue.slice(i + 1).map((other) => ({ swaps: [id, other] })))
        : []),
    ];
  },
};
