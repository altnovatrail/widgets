// Names on places by clues: a queue of children or animals, each a thing with a name, some given on
// places and some hidden in the row of options, each of those standing on one of the "?" of the line, and the
// clues of the statement that place them — Kim is not first, Ike stands behind Fay, Leo stands just
// in front of Eva. The line's front is its first place, so in front is a smaller number. What the
// clues read is the line's alone: queue.ts makes them a problem of the core of constraints, which
// a module of show handles, reading the line, must not reach, and the goal of a queue finds that
// some queue fits them. Round a ring the names sit on its places, none of them first: a name hidden
// sits on any place the scene leaves to fill, the "?" the one it asks about, and the clues tell who
// sits next to whom and who opposite. The kind logic reads the clues of its row of places into the
// same clues, so that one code makes them constraints and holds them.
import { divideWithRemainder } from "../../cores/arith.js";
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
 * front of Eva —, round a ring the second the next clockwise; `next-to` and `not-next-to`, the
 * name on a place next to the other's, and on none; `opposite` and `not-opposite`, half the ring
 * from the other's place, and not.
 */
export const forms = [
  ...["at", "not", "before", "just-before"],
  ...["next-to", "not-next-to", "opposite", "not-opposite"],
] as readonly Form[];

/** The form of a clue, by the member a scene names it by. */
export type Form = Clue["form"];

/** The forms of two names of which neither stands in front, the clue read either way round. */
const mutual: readonly Form[] = ["next-to", "not-next-to", "opposite", "not-opposite"];

/** The forms of names half a ring apart, or not, which a ring of an even count of places alone has. */
const halfway: readonly Form[] = ["opposite", "not-opposite"];

/**
 * A clue of the statement, by its ID, which the bar and a hint name it by. Its places are the name's
 * values to the core of constraints: a line's places by their numbers, logic's members of what by
 * their index.
 */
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
    }
  | {
      readonly id: string;
      readonly form: "next-to" | "not-next-to" | "opposite" | "not-opposite";
      readonly name: string;
      readonly other: string;
    };

/**
 * Whether a clue holds of names on places, each name's place given by `at`, and the places it
 * names, ascending: the name's for a clue of places, both names' for a pair. `ring` is the count of
 * places of a ring, whose last is next to its first; left out, the places are a row's.
 */
export function clueHeld(
  clue: Clue,
  at: (name: string) => number,
  ring?: number,
): [boolean, number[]] {
  let a: number;
  let b: number;
  switch (clue.form) {
    case "at":
    case "not": {
      const place = at(clue.name);
      return [clue.places.includes(place) === (clue.form === "at"), [place]];
    }
    case "before":
    case "just-before":
      [a, b] = [at(clue.front), at(clue.back)];
      break;
    default:
      [a, b] = [at(clue.name), at(clue.other)];
  }
  // How many places on the second stands from the first, round a ring the way its numbers grow.
  const on = ring === undefined ? b - a : divideWithRemainder(b - a, ring).remainder;
  const near = Math.abs(on) === 1 || (ring !== undefined && on === ring - 1);
  const kept = {
    before: a < b,
    "just-before": on === 1,
    "next-to": near,
    "not-next-to": !near,
    opposite: ring !== undefined && 2 * on === ring,
    "not-opposite": ring === undefined || 2 * on !== ring,
  }[clue.form];
  return [kept, [a, b].sort((x, y) => x - y)];
}

/**
 * A clue's ID, or undefined with its error added: kebab-case, at most maxClueId characters, never
 * GIVEN or ONE_EACH, and none of the IDs read before, to which it is added.
 */
export function readClueId(
  value: unknown,
  path: string,
  errors: SceneError[],
  ids: Set<string>,
): string | undefined {
  const id = string(value, path, errors, idPattern, "an ID in kebab-case");
  if (id === undefined) return undefined;
  let fault: string | undefined;
  if ([...id].length > maxClueId) fault = `an ID of at most ${maxClueId} characters`;
  else if (id === GIVEN || id === ONE_EACH) fault = `an ID other than ${GIVEN} and ${ONE_EACH}`;
  else if (ids.has(id)) fault = "an ID of one clue";
  ids.add(id);
  if (fault === undefined) return id;
  errors.push({ path, message: fault });
  return undefined;
}

/** The schema of a clue's ID. */
export const clueIdSchema: Schema = {
  description: `The clue's ID, which a step of the solver's derivation, the bar and a hint name it by: kebab-case, at most ${maxClueId} characters, never ${GIVEN}, a name given on its place, or ${ONE_EACH}, two names on one place.`,
  type: "string",
  pattern: idPattern.source,
  maxLength: maxClueId,
  not: { description: "A word the kind names its own clues by.", enum: [GIVEN, ONE_EACH] },
};

/** What the clues read of the line: its places, the things they hold and the row of options. */
export interface Frame {
  readonly places: number;
  readonly first: number;
  readonly closed: boolean;
  /** A ring's sides, where it has corners; none where left out or null. */
  readonly sides?: readonly number[] | null;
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
    if (change.with !== undefined) mentioned.add(change.with);
  }
  return { given, hidden: frame.box.filter((id) => named(frame, id) && !on.has(id)) };
}

/**
 * The places the names hidden stand on, by their numbers: the "?" of an open line, whose empty
 * places are no one's; round a ring every place the scene leaves to fill, the "?" among them.
 */
export function hidingPlaces(
  frame: Pick<Frame, "places" | "first" | "closed" | "holds">,
): number[] {
  const { first, closed, holds } = frame;
  return Array.from(holds ?? { length: closed ? frame.places : 0 }, (held, i) =>
    held === ASKED || (closed && held == null) ? [first + i] : [],
  ).flat();
}

/**
 * Why a line's names make no queue, or undefined where they make one: a ring with corners, a name on two places, no name
 * hidden in the box, or not one hidden name in the box for each place that hides one — a named
 * thing of the box that no place holds stands on such a place.
 */
export function queueFault(frame: Frame): string | undefined {
  // The drawing writes a name under its picture on a row and a round ring alone.
  if (frame.sides != null) return "names on an open line or a round ring, one with no sides";
  const { given, hidden } = namesOf(frame);
  if (new Set(given.map(([id]) => id)).size < given.length) {
    return "a name on one place of the line at most";
  }
  const asked = hidingPlaces(frame).length;
  if (hidden.length === 0) {
    return 'a name hidden in the row of options, which a "?" of the line stands for';
  }
  if (hidden.length !== asked && frame.closed) {
    return `one "?" or empty place of the ring for each name among the options that no place holds: ${asked} for ${hidden.length}`;
  }
  if (hidden.length !== asked) {
    return `one "?" on the line for each name among the options that no place holds: ${asked} for ${hidden.length}`;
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
  const { given, hidden } = namesOf(frame);
  const names = new Set([...given.map(([id]) => id), ...hidden]);
  const nameAt = (item: unknown, at: string): string | undefined => {
    if (typeof item !== "string" || !names.has(item)) {
      errors.push({
        path: at,
        message: "a name of the queue: a thing with a name, on a place or in the row of options",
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
    const f = form[0] as Form;
    const o = object(item, at, errors, f === "at" || f === "not" ? ["id", "name", f] : ["id", f]);
    if (o === undefined) return;
    const id = readClueId(o.id, pointer(at, "id"), errors, ids);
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
    if (f === "before" && frame.closed) {
      errors.push({
        path: pointer(at, f),
        message: "a clue of an open line: round a ring no name stands in front of another",
      });
    } else if (halfway.includes(f) && (!frame.closed || frame.places % 2 !== 0)) {
      errors.push({
        path: pointer(at, f),
        message: "a clue of a ring of an even count of places, where each has one opposite",
      });
    }
    const p = pointer(at, f);
    const pair = array(o[f], p, errors, 2, 2);
    const front = pair === undefined ? undefined : nameAt(pair[0], pointer(p, 0));
    const back = pair === undefined ? undefined : nameAt(pair[1], pointer(p, 1));
    if (front !== undefined && front === back) {
      errors.push({ path: p, message: "two names, not one twice" });
    } else if (id !== undefined && front !== undefined && back !== undefined) {
      clues.push(
        mutual.includes(f)
          ? { id, form: f as "next-to", name: front, other: back }
          : { id, form: f as "before", front, back },
      );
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
  const id = clueIdSchema;
  const places = (description: string): Schema => ({
    description,
    type: "array",
    items: { description: "A place, by its number.", $ref: "#/$defs/place" },
    minItems: 1,
    maxItems: maxPlaces,
    uniqueItems: true,
  });
  const pair = (
    description: string,
    one = "The name in front.",
    other = "The name behind.",
  ): Schema => ({
    description,
    type: "array",
    prefixItems: [name(one), name(other)],
    minItems: 2,
    maxItems: 2,
  });
  const form = (description: string, properties: Record<string, Schema>) => ({
    description,
    type: "object",
    properties: { id, ...properties },
    required: ["id", ...Object.keys(properties)],
  });
  const either = (member: Form, description: string) =>
    form(description, {
      [member]: pair("The two names, in either order.", "A name.", "The other name."),
    });
  return {
    defs: {
      clue: {
        description:
          "A clue of the statement that places names of the queue, each name a thing with a name given on a place or hidden in the row of options; the front of the queue is the line's first place, and a ring has none, its places going on clockwise.",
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
            "The first name stands on the place just in front of the second: Leo stands just in front of Eva; round a ring the second sits next to the first, clockwise.",
            { "just-before": pair("The two names, the one in front first.") },
          ),
          either(
            "next-to",
            "The two names stand on places next to each other: Hoa sits next to Lupe.",
          ),
          either("not-next-to", "The two names stand on no places next to each other."),
          either(
            "opposite",
            "The two names sit half the ring apart, round a ring of an even count of places: Kian sits opposite Tariq.",
          ),
          either(
            "not-opposite",
            "The two names sit anywhere but half the ring apart, round a ring of an even count of places.",
          ),
        ],
      },
    },
    member: {
      description: `The clues of the statement that place the names of a queue, in its order: each name given on a place or hidden in the row of options, as many hidden as the line has "?", each standing on a "?"; round a ring as many hidden as it has places to fill, the "?" and the empty places alike, each name sitting on one. No name of a ring stands before another, and an opposite place is a ring's alone, one of an even count of places. A queue no clue fits, or one the core of constraints does not decide within its limit of work, is refused; so are a name on two places and a clue that names no name of the queue.`,
      type: "array",
      items: { description: "A clue.", $ref: "#/$defs/clue", unevaluatedProperties: false },
      minItems: 1,
      maxItems: maxClues,
    },
  };
}
