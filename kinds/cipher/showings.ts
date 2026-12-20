// What the solver's showings of cipher lay, of the class solve, which a child's interface never
// offers and the tutor may call in a walkthrough: each code of the note, then each letter of the
// word, with the line of the key it stands in, show_lookup, which a hint reads too; and each
// letter under its code, each code under its letter, and the thing among the options that answers,
// show_answer. Each is read off the scene on the core of constraints, as the goal reads it — a
// code mended where the goal mends it, the letters of the goal's word held besides where it names
// one —, never by a search of the kind's own, and none reads the state: a learner's fills change
// no answer. Each call of the core is held to the core's one limit of work.
import { constraintsLimit, derive } from "../../cores/constraints.js";
import {
  lettersHeld,
  linePart,
  type Made,
  mendedOf,
  more,
  noteProblem,
  thingPart,
  wordProblem,
} from "./goals.js";
import type { Scene } from "./scene.js";
import type { Laid } from "./suppose.js";

/** A code of the note or a letter of the word, by its part, and the lines of the key it is. */
export interface Lookup {
  readonly at: string;
  /**
   * The lines, by their parts: one where the reading fixes it; more for a smudged code no goal
   * fixes; none for a code no line has, the last of the note laid.
   */
  readonly lines: readonly string[];
}

/** What show_answer lays. */
export interface Answer {
  /** Under each code its line's letter, under each letter its line's code, where one line is it. */
  readonly laid: readonly Laid[];
  /** The thing of the row of options the goal answers, by its part, framed; null where it answers none. */
  readonly framed: string | null;
  /** How many signs the goal length counts; null under any other goal. */
  readonly count: number | null;
}

/**
 * The note read as the goal reads it: the code it mends held to the lines one sign from it, and
 * the letters of the word of the box it answers held besides, which fixes a smudged code.
 */
function noteRead(scene: Scene, note: readonly (readonly string[])[]): Made {
  const made = noteProblem(scene, note, mendedOf(scene));
  const goal = scene.goal;
  const thing =
    goal !== null && "thing" in goal ? scene.box?.find((t) => t.id === goal.thing) : undefined;
  return thing !== undefined && "text" in thing
    ? more(made, lettersHeld(scene, [...thing.text]))
    : made;
}

/**
 * Each variable of a problem with the lines its derivation leaves it, in order: none past the
 * core's limit of work; where a code no line has ends the derivation, the codes after it, which
 * the derivation never reached, are left out. Each code's constraints read it alone, so the
 * derivation narrows the codes in order and the first left with no line is where it ended.
 */
function looked(made: Made, workLimit: number): Lookup[] {
  const derived = derive(made.problem, workLimit);
  if ("undecided" in derived) return [];
  const empty = derived.domains.findIndex((domain) => domain.length === 0);
  const reached = empty < 0 ? made.at.length : empty + 1;
  return made.at.slice(0, reached).map((at, variable) => ({
    at,
    lines: (derived.domains[variable] as readonly number[]).map(linePart),
  }));
}

/**
 * show_lookup: each code of the note in order, then each letter of the word, with the lines of the
 * key it is, as the core's derivation reads it; the tutor rings one pair at a time or all. A row
 * the core does not read within its limit of work lays none. Null where the scene has neither a
 * note nor a word.
 */
export function lookups(scene: Scene, workLimit = constraintsLimit): readonly Lookup[] | null {
  const { note, word } = scene;
  if (note === null && word === null) return null;
  return [
    ...(note === null ? [] : looked(noteRead(scene, note), workLimit)),
    ...(word === null ? [] : looked(wordProblem(scene, word), workLimit)),
  ];
}

/**
 * show_answer: under each code of the note the line whose letter it says, under each letter of the
 * word the line whose code writes it, each where one line is it; the word or strip of the row of options the
 * goal answers, framed; and the count of the goal length. Null where the scene has neither a note
 * nor a word.
 */
export function answer(scene: Scene, workLimit = constraintsLimit): Answer | null {
  const found = lookups(scene, workLimit);
  if (found === null) return null;
  const goal = scene.goal;
  return {
    laid: found.flatMap(({ at, lines }) => {
      const [line, other] = lines;
      return line === undefined || other !== undefined ? [] : [{ at, line }];
    }),
    framed: goal !== null && "thing" in goal ? thingPart(goal.thing) : null,
    count: goal?.asks === "length" ? goal.count : null,
  };
}
