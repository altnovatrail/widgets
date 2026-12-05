// Names on places by clues: a queue of children or animals, each a thing with a name, some given on
// places and some hidden in Pip's box, each of those standing on one of the "?" of the line, and the
// clues of the statement that place them — Kim is not first, Ike stands behind Fay, Leo stands just
// in front of Eva. The line's front is its first place, so in front is a smaller number. What the
// clues read is the line's alone: queue.ts makes them a problem of the core of constraints, which
// a module of show handles, reading the line, must not reach, and the goal of a queue finds that
// some queue fits them.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import type { Change } from "./story.js";
import { ASKED, type Held, idPattern, type Thing } from "./things.js";

/** The most clues a line gives. */
export const maxClues = 12;

/** The longest ID of a clue. */
export const maxClueId = 24;

/** The clue a step names where a name stands on the place the scene gives it. */
export const GIVEN = "given";

/** The clue a step names where two names would stand on one place. */
export const ONE_EACH = "one-each";

/**
 * The forms of a clue: `at`, the name stands on one of the places, and `not`, on none of them —
 * Abi is first, Kim is not first —; `before`, the first name stands nearer the front than the
 * second, anywhere — Ike stands behind Fay, Zak is older than Ren where the oldest stands first —;
 * `just-before`, the first stands on the place just in front of the second — Leo stands just in
 * front of Eva.
 */
export const forms = ["at", "not", "before", "just-before"] as const;

/** A clue of the statement, by its ID, which the bar and a hint name it by. */
export type Clue =
  | {
      readonly id: string;
      readonly form: "at" | "not";
      readonly name: string;
      readonly places: readonly number[];
    }
  | {
      readonly id: string;
      readonly form: "before" | "just-before";
      readonly front: string;
      readonly back: string;
    };

/** What the clues read of the line: its places, the things they hold and Pip's box. */
export interface Frame {
  readonly places: number;
  readonly first: number;
  readonly closed: boolean;
  readonly things: ReadonlyMap<string, Thing>;
  readonly holds: readonly Held[] | null;
  readonly box: readonly string[];
  /** The changes of the queue, in the story's order; none where left out. */
  readonly story?: readonly Change[];
}

/** Whether a thing of the line, by its ID, is a name: a picture with a name. */
export const named = (frame: Pick<Frame, "things">, id: string | null): boolean => {
  const thing = id === null ? undefined : frame.things.get(id);
  return thing !== undefined && "name" in thing && thing.name !== undefined;
};

/**
 * The names given on places, each with its place, in place order, and the names hidden in the box:
 * those no place holds and the story does not first name joining the queue's end — such a name
 * waits in the box; one hidden on a "?" may leave and join again.
 */
export function namesOf(frame: Frame): { given: [string, number][]; hidden: string[] } {
  const given: [string, number][] = [];
  (frame.holds ?? []).forEach((held, i) => {
    if (held !== ASKED && held !== null && named(frame, held)) {
      given.push([held, frame.first + i]);
    }
  });
  const on = new Set(given.map(([id]) => id));
  const mentioned = new Set<string>();
  for (const change of frame.story ?? []) {
    if (!mentioned.has(change.name) && change.form === "joins") on.add(change.name);
    mentioned.add(change.name);
  }
  return { given, hidden: frame.box.filter((id) => named(frame, id) && !on.has(id)) };
}

/**
 * Why a line's names make no queue, or undefined where they make one: names round a ring, a name on
 * two places, no name hidden in the box, or not one hidden name in the box for each "?" — a named
 * thing of the box that no place holds stands on a "?".
 */
export function queueFault(frame: Frame): string | undefined {
  if (frame.closed) {
    return "names on an open line, never a ring";
  }
  const { given, hidden } = namesOf(frame);
  if (new Set(given.map(([id]) => id)).size < given.length) {
    return "a name on one place of the line at most";
  }
  const asked = (frame.holds ?? []).filter((held) => held === ASKED).length;
  if (hidden.length === 0) {
    return 'a name hidden in Pip\'s box, which a "?" of the line stands for';
  }
  if (hidden.length !== asked) {
    return `one "?" on the line for each name of Pip's box that no place holds: ${asked} for ${hidden.length}`;
  }
  return undefined;
}

/** The clues of a line, in the scene's order, or undefined with their errors added. */
export function readClues(
  value: unknown,
  frame: Frame,
  path: string,
  errors: SceneError[],
): Clue[] | undefined {
  const before = errors.length;
  if (frame.closed) {
    errors.push({ path, message: "names on an open line, never a ring" });
    return undefined;
  }
  const { given, hidden } = namesOf(frame);
  const names = new Set([...given.map(([id]) => id), ...hidden]);
  const nameAt = (item: unknown, at: string): string | undefined => {
    if (typeof item !== "string" || !names.has(item)) {
      errors.push({
        path: at,
        message: "a name of the queue: a thing with a name, on a place or in Pip's box",
      });
      return undefined;
    }
    return item;
  };
  const last = frame.first + frame.places - 1;
  const ids = new Set<string>();
  const clues: Clue[] = [];
  array(value, path, errors, 1, maxClues)?.forEach((item, i) => {
    const at = pointer(path, i);
    const form = forms.filter((f) => isObject(item) && Object.hasOwn(item, f));
    if (form.length !== 1) {
      errors.push({ path: at, message: `a clue of one form: ${forms.join(", ")}` });
      return;
    }
    const f = form[0] as (typeof forms)[number];
    const o = object(item, at, errors, f === "at" || f === "not" ? ["id", "name", f] : ["id", f]);
    if (o === undefined) return;
    const id = string(o.id, pointer(at, "id"), errors, idPattern, "an ID in kebab-case");
    if (id !== undefined && [...id].length > maxClueId) {
      errors.push({ path: pointer(at, "id"), message: `an ID of at most ${maxClueId} characters` });
    } else if (id === GIVEN || id === ONE_EACH) {
      errors.push({
        path: pointer(at, "id"),
        message: `an ID other than ${GIVEN} and ${ONE_EACH}`,
      });
    } else if (id !== undefined && ids.has(id)) {
      errors.push({ path: pointer(at, "id"), message: "an ID of one clue" });
    }
    if (id !== undefined) ids.add(id);
    if (f === "at" || f === "not") {
      const name = nameAt(o.name, pointer(at, "name"));
      const places: number[] = [];
      const p = pointer(at, f);
      array(o[f], p, errors, 1, frame.places)?.forEach((place, j) => {
        const read = integer(place, pointer(p, j), errors, frame.first, last);
        if (read !== undefined && places.includes(read)) {
          errors.push({ path: pointer(p, j), message: "a place named twice" });
        } else if (read !== undefined) {
          places.push(read);
        }
      });
      if (id !== undefined && name !== undefined && places.length > 0) {
        clues.push({ id, form: f, name, places: places.sort((a, b) => a - b) });
      }
      return;
    }
    const p = pointer(at, f);
    const pair = array(o[f], p, errors, 2, 2);
    const front = pair === undefined ? undefined : nameAt(pair[0], pointer(p, 0));
    const back = pair === undefined ? undefined : nameAt(pair[1], pointer(p, 1));
    if (front !== undefined && front === back) {
      errors.push({ path: p, message: "two names, not one twice" });
    } else if (id !== undefined && front !== undefined && back !== undefined) {
      clues.push({ id, form: f, front, back });
    }
  });
  const fault = errors.length > before ? undefined : queueFault(frame);
  if (fault !== undefined) {
    errors.push({ path, message: fault });
  }
  return errors.length > before ? undefined : clues;
}

/** The parts of the kind's schema that clues make: under $defs, and the line's member. */
export function cluesSchema(maxPlaces: number): {
  readonly defs: Readonly<Record<string, Schema>>;
  readonly member: Schema;
} {
  const name = (description: string): Schema => ({ description, $ref: "#/$defs/thing-id" });
  const id = {
    description: `The clue's ID, which a step of the solver's derivation, the bar and a hint name it by: kebab-case, at most ${maxClueId} characters, never ${GIVEN}, a name given on its place, or ${ONE_EACH}, two names on one place.`,
    type: "string",
    pattern: idPattern.source,
    maxLength: maxClueId,
    not: { description: "A word the kind names its own clues by.", enum: [GIVEN, ONE_EACH] },
  };
  const places = (description: string): Schema => ({
    description,
    type: "array",
    items: { description: "A place, by its number.", $ref: "#/$defs/place" },
    minItems: 1,
    maxItems: maxPlaces,
    uniqueItems: true,
  });
  const pair = (description: string): Schema => ({
    description,
    type: "array",
    prefixItems: [name("The name in front."), name("The name behind.")],
    minItems: 2,
    maxItems: 2,
  });
  const form = (description: string, properties: Record<string, Schema>) => ({
    description,
    type: "object",
    properties: { id, ...properties },
    required: ["id", ...Object.keys(properties)],
  });
  return {
    defs: {
      clue: {
        description:
          "A clue of the statement that places names of the queue, each name a thing with a name given on a place or hidden in Pip's box; the front of the queue is the line's first place.",
        oneOf: [
          form("The name stands on one of the places: Abi is first.", {
            name: name("The name."),
            at: places("The places, by their numbers."),
          }),
          form("The name stands on none of the places: Kim is not first.", {
            name: name("The name."),
            not: places("The places, by their numbers."),
          }),
          form(
            "The first name stands nearer the front than the second: Ike stands behind Fay, Zak is older than Ren where the oldest stands first.",
            { before: pair("The two names, the one in front first.") },
          ),
          form(
            "The first name stands on the place just in front of the second: Leo stands just in front of Eva.",
            { "just-before": pair("The two names, the one in front first.") },
          ),
        ],
      },
    },
    member: {
      description: `The clues of the statement that place the names of a queue, in its order, on an open line: each name given on a place or hidden in Pip's box, as many hidden as the line has "?", each standing on a "?". A queue no clue fits, or one the core of constraints does not decide within its limit of work, is refused; so are a name on two places and a clue that names no name of the queue.`,
      type: "array",
      items: { description: "A clue.", $ref: "#/$defs/clue", unevaluatedProperties: false },
      minItems: 1,
      maxItems: maxClues,
    },
  };
}
