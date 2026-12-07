// What a supposition of cipher lays under the note, the move of a fork's option: under each code,
// the code of the line of the supposed word's letter in its place, faded; and the ring of the
// first code its letter does not fit — whose line's code is not like it, a smudged sign like any,
// whose letter the key has no line for, or which has no letter —, else of the whole note where the
// word is longer than it. The core of constraints forces it: each code's variable fixed to its
// letter's line, the first code's constraint that breaks is the one rung. A learner makes no
// supposition by a tap: the lesson's fork plays it by its option.
import { constraintsLimit, force } from "../../cores/constraints.js";
import { codePart, linePart, linesOfCode, linesOfLetter, noteProblem } from "./goals.js";
import { type State, supposedOf } from "./kind.js";
import { NOTE } from "./parts.js";
import type { Scene, Thing } from "./scene.js";

/** A line laid faded under a code: the code's part and the line's. */
export interface Laid {
  readonly at: string;
  readonly line: string;
}

/** What a supposition lays. */
export interface Supposition {
  /** The word supposed, by its ID. */
  readonly thing: string;
  /** The line of each letter under its code, in the note's order, where the key has the letter. */
  readonly laid: readonly Laid[];
  /**
   * The part the panel rings: the first code the word's letter does not fit, the note where the
   * word is longer than it, or null where the word reads the note.
   */
  readonly ring: string | null;
}

/**
 * What the state's supposition lays, or null where it holds none. A forcing past the core's limit of
 * work lays the lines and rings nothing.
 */
export function supposition(
  scene: Scene,
  state: State,
  workLimit = constraintsLimit,
): Supposition | null {
  const thing = supposedOf(scene, state);
  if (thing === null) return null;
  // A thing supposed is a word of the box beside a note.
  const note = scene.note as readonly (readonly string[])[];
  const word = (scene.box as readonly Thing[]).find((other) => other.id === thing);
  const letters = [...(word as { readonly text: string }).text];
  // A code with no letter, or a letter the key has no line for, takes a value past the lines,
  // which no code is like.
  const none = scene.key.length;
  const lines = note.map((_, index) => {
    const letter = letters[index];
    return letter === undefined ? none : (linesOfLetter(scene.key, letter)[0] ?? none);
  });
  const laid = lines.flatMap((line, index) =>
    line === none ? [] : [{ at: codePart(index), line: linePart(line) }],
  );
  // On a note to mend, its one code no line has is held to the lines one sign from it, as the goal
  // reads it, so the word it says rings nothing.
  const mended =
    scene.goal?.asks === "mend"
      ? note.findIndex((code) => linesOfCode(scene, code).length === 0)
      : -1;
  const { constraints } = noteProblem(scene, note, mended).problem;
  const forcing = force({ domains: lines.map((line) => [line]), constraints }, workLimit);
  if ("undecided" in forcing) return { thing, laid, ring: null };
  if (forcing.end === "broken") return { thing, laid, ring: codePart(forcing.constraint) };
  return { thing, laid, ring: letters.length > note.length ? NOTE : null };
}
