// A supposition of what repeats, the move of a fork whose options are guesses rather than acts on
// the scene: `suppose {part}` keeps the part supposed under "supposed" and changes nothing else, and
// the panel lays what it gives — the part along the line from its first place, against each thing
// the scene gives, up to the first that differs. A learner makes no supposition by a tap: the
// lesson's fork plays it by its option, and the tutor by its handle.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { givenAt } from "./box.js";
import type { Line, State } from "./line.js";
import { allows, type Operation } from "./operation.js";
import { maxPart } from "./pattern.js";
import { noOptions, readNone } from "./posts.js";
import { ASKED, idPattern } from "./things.js";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

const partSchema = (description: string) => ({
  description,
  type: "array",
  items: { description: "A thing of the part, by its ID.", $ref: "#/$defs/thing-id" },
  minItems: 1,
  maxItems: maxPart,
});

/** The part a move or a state names: 1 to 4 IDs of the line's things, or why it names none. */
function partOf(line: Line, value: unknown): readonly string[] | "no-part" | "no-thing" {
  if (!isObject(value) || Object.keys(value).some((name) => name !== "part")) return "no-part";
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
 * The part supposed in a state, or null. A state reported from outside the kind may hold anything
 * under "supposed": what names no part of the line's things counts as none.
 */
export function supposedOf(line: Line, state: State): readonly string[] | null {
  const part = partOf(line, state.supposed);
  return typeof part === "string" ? null : part;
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

export const suppose: Operation<true> = {
  name: "suppose",
  schema: {
    options: noOptions(
      "Suppose which part repeats, the move of a fork's option: the part is laid along the line from its first place against the things the scene gives, and the first that differs is marked; the line gives things on its places; no parameters.",
    ),
    move: {
      description: "Suppose a part that repeats.",
      type: "object",
      properties: {
        part: partSchema(
          `The part supposed: 1 to ${maxPart} things of the line, by their IDs, in the order it repeats from the line's first place.`,
        ),
      },
      required: ["part"],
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
          { description: "No supposition.", type: "null" },
        ],
        unevaluatedProperties: false,
      },
    },
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    const read = readNone(value, path, errors);
    const given = (line.holds ?? []).some((held) => held !== null && held !== ASKED);
    if (read !== undefined && !given) {
      errors.push({
        path,
        message: "things the line gives on its places, against which a part is supposed",
      });
      return undefined;
    }
    return read;
  },
  start: () => null,
  goalless: true,
  scene: [
    {
      description:
        "A supposition only where the line gives a thing on a place to hold the part against.",
      not: {
        properties: {
          operations: allows("suppose"),
          line: {
            description: "A line that gives no thing on its places.",
            not: {
              properties: {
                holds: {
                  description: "Places of which one holds a thing.",
                  contains: {
                    description: "A thing by its ID.",
                    type: "string",
                    pattern: idPattern.source,
                  },
                },
              },
              required: ["holds"],
            },
          },
        },
        required: ["operations", "line"],
      },
    },
  ],

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    const part = partOf(line, move);
    if (typeof part === "string") return refuse(part);
    const before = supposedOf(line, state);
    if (before !== null && before.join() === part.join()) return { ok: true, state };
    return { ok: true, state: { ...state, supposed: { part: [...part] } } };
  },

  // A supposition brings no goal closer and changes no state a goal reads, so the search tries
  // none: every part of the line's things would multiply a scene's graph for nothing.
  moves: () => [],
};
