// What a supposition of sums lays on the figure, the move of a fork's option: the number supposed,
// faded; what the rules then force, step by step, each place a line or a brick gives its one number
// while a card of the box is left for it, faded too; and the ring of the first line or brick whose
// sum breaks, or else of the first place no card can fill. The core of constraints forces it from
// the figure's numbers given, the state's fills and the number supposed; a learner makes no
// supposition by a tap: the lesson's fork plays it by its option.
import { constraintsLimit, force } from "../../cores/constraints.js";
import type { Spot } from "./figure.js";
import { figureProblem } from "./goals.js";
import { filledOf, type State, supposedOf } from "./kind.js";
import { figureOf, type Scene } from "./scene.js";

/** A number a rule gives a place: the place's part, the number and the rule's clue. */
export interface Forced {
  readonly at: string;
  readonly number: number;
  /** The line or the brick above, by its part, whose sum gives it. */
  readonly by: string;
}

/** What a supposition lays. */
export interface Supposition {
  /** The place supposed, by its part, and the number. */
  readonly at: string;
  readonly number: number;
  /** What the rules force from it, in the order a child fills the figure. */
  readonly forced: readonly Forced[];
  /**
   * The part the panel rings: the first line or brick above, in the figure's order, whose sum
   * breaks once its places all hold a number; else the first place a rule leaves no card for;
   * null where nothing breaks.
   */
  readonly ring: string | null;
}

/**
 * What the state's supposition lays, or null where it holds none. A forcing past the core's limit of
 * work forces nothing and rings nothing.
 */
export function supposition(
  scene: Scene,
  state: State,
  workLimit = constraintsLimit,
): Supposition | null {
  const supposed = supposedOf(scene, state);
  if (supposed === null) return null;
  const fixed = new Map(filledOf(scene, state));
  fixed.set(supposed.index, supposed.number);
  const made = figureProblem(figureOf(scene), { fixed, cards: true });
  const at = (scene.places[supposed.index] as Spot).id;
  const forcing = force(made.problem, workLimit);
  if ("undecided" in forcing) return { at, number: supposed.number, forced: [], ring: null };
  const place = (variable: number): string =>
    (scene.places[made.places[variable] as number] as Spot).id;
  const forced = forcing.steps.map((step) => ({
    at: place(step.variable),
    number: step.value,
    by: made.clues[step.by] as string,
  }));
  const ring =
    forcing.end === "broken"
      ? (made.clues[forcing.constraint] as string)
      : forcing.end === "stuck"
        ? place(forcing.variable)
        : null;
  return { at, number: supposed.number, forced, ring };
}
