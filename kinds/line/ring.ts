// What a ring alone has beyond its places: the places shown of one drawn unseen — the 30 boats of a
// lake, of which the picture shows two —, the lines through its middle that join two opposite
// places, and the ring again after a turn, as a plate of fruit turned on its table. They say what
// the drawing lays and what the goal of a turn reads, and change no rule of posts, jumps or clues.
import { array, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Line } from "./line.js";
import type { Schema } from "./operation.js";
import { ASKED, type Held, UNTOLD } from "./things.js";

/** The most places an unseen ring shows, each with its number clear of the next. */
export const maxShown = 6;

/** The most lines through a ring's middle, past which they are a star and tell no pair. */
export const maxChords = 6;

/** The most places of a ring drawn again after its turn, two rings of things side by side. */
export const maxTurned = 12;

export interface Ring {
  /** The places an unseen ring shows, by their numbers, ascending; null where every place is drawn. */
  readonly unseen: readonly number[] | null;
  /** The lines through the ring's middle, each by the two opposite places it joins. */
  readonly chords: readonly (readonly [number, number])[];
  /**
   * What each place holds after the ring's turn, in the order of the places, null where the scene
   * does not tell it; null where the ring is drawn once.
   */
  readonly after: readonly Held[] | null;
}

/** The members of the line this module reads. */
export const ringMembers = ["unseen", "chords", "after"] as const;

/** A line with nothing of a ring's own. */
export const noRing: Ring = { unseen: null, chords: [], after: null };

/** Whether an unseen ring leaves a place out of the drawing. */
export const unseenAt = (line: Pick<Line, "unseen">, place: number): boolean =>
  line.unseen !== null && !line.unseen.includes(place);

/** Whether two places stand half the ring apart. */
const halfApart = (line: Pick<Line, "places">, a: number, b: number): boolean =>
  2 * Math.abs(a - b) === line.places;

/** The places a list names, each a place of the ring and none twice, in the list's order. */
function readList(
  line: Pick<Line, "places" | "first">,
  value: unknown,
  path: string,
  errors: SceneError[],
  bounds: readonly [number, number],
): number[] {
  const last = line.first + line.places - 1;
  const places: number[] = [];
  array(value, path, errors, ...bounds)?.forEach((item, i) => {
    const at = pointer(path, i);
    if (!Number.isInteger(item) || (item as number) < line.first || (item as number) > last) {
      errors.push({
        path: at,
        message: `a place of the line, a whole number from ${line.first} to ${last}`,
      });
    } else if (places.includes(item as number)) {
      errors.push({ path: at, message: "a place named twice" });
    } else places.push(item as number);
  });
  return places;
}

/**
 * The ring's own members, or undefined with their errors added: `o` is the line's object and `line`
 * what the rest of it reads to.
 */
export function readRing(
  o: { readonly [member: string]: unknown },
  line: Line,
  path: string,
  errors: SceneError[],
): Ring | undefined {
  const given = ringMembers.filter((member) => o[member] !== undefined);
  if (given.length === 0) return noRing;
  const before = errors.length;
  for (const member of given) {
    if (!line.closed || line.sides !== null) {
      errors.push({
        path: pointer(path, member),
        message: `${member} only of a round ring, a closed line with no sides`,
      });
    }
  }
  if (errors.length > before) return undefined;

  let unseen: number[] | null = null;
  if (o.unseen !== undefined) {
    const at = pointer(path, "unseen");
    const inner = object(o.unseen, at, errors, ["show"]);
    if (inner === undefined) return undefined;
    unseen = readList(line, inner.show, pointer(at, "show"), errors, [1, maxShown]).sort(
      (a, b) => a - b,
    );
    const shown = unseen;
    if ((line.holds ?? []).some((held, i) => held !== null && !shown.includes(line.first + i))) {
      errors.push({
        path: pointer(path, "holds"),
        message: 'a thing or a "?" of an unseen ring on a place it shows alone',
      });
    }
    if (o.posts !== undefined || o.clues !== undefined) {
      errors.push({ path: at, message: "an unseen ring with no posts and no clues" });
    }
  }

  const chords: [number, number][] = [];
  if (o.chords !== undefined) {
    const at = pointer(path, "chords");
    array(o.chords, at, errors, 1, maxChords)?.forEach((item, i) => {
      const [a, b] = readList(line, item, pointer(at, i), errors, [2, 2]);
      if (a === undefined || b === undefined) return;
      const [low, high] = a < b ? [a, b] : [b, a];
      if (!halfApart(line, low, high)) {
        errors.push({
          path: pointer(at, i),
          message: "two opposite places, half the ring's places apart",
        });
      } else if (chords.some(([one]) => one === low)) {
        errors.push({ path: pointer(at, i), message: "a line of two places named twice" });
      } else if (unseen !== null && !(unseen.includes(low) && unseen.includes(high))) {
        errors.push({ path: pointer(at, i), message: "two places the unseen ring shows" });
      } else chords.push([low, high]);
    });
  }

  let after: Held[] | null = null;
  if (o.after !== undefined) {
    const at = pointer(path, "after");
    after = [];
    const items = array(o.after, at, errors);
    if (items !== undefined && items.length !== line.places) {
      errors.push({ path: at, message: `as many items as the line's places, ${line.places}` });
    }
    for (const [i, item] of (items ?? []).entries()) {
      const known = typeof item === "string" && line.things.has(item);
      after.push(item === null || item === ASKED || known ? (item as Held) : null);
      if (item !== null && item !== ASKED && !known) {
        errors.push({
          path: pointer(at, i),
          message: "the ID of a thing of the line's things",
        });
      }
    }
    if (after.filter((held) => held === ASKED).length > 1) {
      errors.push({ path: at, message: 'one "?" at most after the turn' });
    }
    if (line.places > maxTurned) {
      errors.push({ path: at, message: `a ring of at most ${maxTurned} places drawn again` });
    }
    if (line.holds === null) {
      errors.push({ path: at, message: "a ring that holds things before its turn" });
    }
    if (o.unseen !== undefined || o.posts !== undefined || o.clues !== undefined) {
      errors.push({ path: at, message: "a ring of things alone: not unseen, no posts, no clues" });
    }
  }
  return errors.length > before ? undefined : { unseen, chords, after };
}

/** The ring's own members of the line's schema. */
export function ringSchema(maxPlaces: number): Record<string, Schema> {
  const place = { description: "A place, by its number.", $ref: "#/$defs/place" };
  return {
    unseen: {
      description: `An unseen ring, too long to count round: only the places named are drawn, each where it stands on the ring and with its number, and the ring between them is dotted, as a wheel of cabins of which the picture shows two. The other places are no parts of the scene, hold nothing, and only choose is played on it. Every place is drawn where left out; a round ring's alone, with no posts and no clues.`,
      type: "object",
      properties: {
        show: {
          description: "The places drawn, by their numbers.",
          type: "array",
          items: place,
          minItems: 1,
          maxItems: maxShown,
          uniqueItems: true,
        },
      },
      required: ["show"],
      unevaluatedProperties: false,
    },
    chords: {
      description:
        "Lines through the ring's middle, each joining two opposite places, half the ring's places apart, by their numbers; on an unseen ring two places it shows. A round ring's alone; it changes no rule.",
      type: "array",
      items: {
        description: "The two opposite places.",
        type: "array",
        items: place,
        minItems: 2,
        maxItems: 2,
        uniqueItems: true,
      },
      minItems: 1,
      maxItems: maxChords,
      uniqueItems: true,
    },
    after: {
      description: `The ring again after a turn, drawn beside it: what each place holds once the ring has turned, in the order of the places, as many items as places, at most ${maxTurned} — a thing by its ID, "?" for the place asked, one at most, or null for a place the scene does not tell. The goal turned asks the thing on the "?", which the turn the things told agree on puts there. A round ring's alone, one that holds things, with no posts and no clues and not unseen; only choose is played on it.`,
      type: "array",
      items: {
        description: 'A thing by its ID, "?", or null.',
        oneOf: [
          {
            description: "A thing on the place after the turn.",
            $ref: "#/$defs/thing-id",
            not: { description: `The option "It cannot be told".`, const: UNTOLD },
          },
          { description: "The place asked after the turn.", const: ASKED },
          { description: "A place not told.", type: "null" },
        ],
      },
      minItems: 2,
      maxItems: Math.min(maxTurned, maxPlaces),
    },
  };
}

/** The pairs of a ring's members the schema refuses beside each other, for the line's allOf. */
export function ringRules(): Schema[] {
  const given = (description: string): Schema => ({ description });
  const beside = (one: string, other: string, value: Schema = given("Given.")): Schema => ({
    not: {
      properties: { [one]: given("Given."), [other]: value },
      required: [one, other],
    },
  });
  return [
    ...ringMembers.flatMap((member): Schema[] => [
      {
        description: "A ring's own member on a closed line alone.",
        not: {
          properties: {
            [member]: given("Given."),
            closed: { description: "An open line.", const: false },
          },
          required: [member],
        },
      },
      beside(member, "sides"),
    ]),
    ...["posts", "clues"].flatMap((member) => [beside("unseen", member), beside("after", member)]),
    beside("unseen", "after"),
  ];
}

/** The part of a place after the turn, by its number. */
export const afterPart = (place: number): string => `after-${place}`;
