// What the solver's showings of balance lay, read off the scene with no search, worked out with no
// DOM: the lower pan of each balance that tips, the option that answers, and the chain the steps
// tell laid on the row's places, heaviest first. A showing is the scene's, so it shows on a scene
// past the kind's limits; it covers what the learner put on the row, so the drawing lets it go once
// it lays another version.
import { chainOf } from "../../kinds/balance/chain.js";
import type { Scene } from "../../kinds/balance/kind.js";
import { type Item, optionPart } from "../../kinds/balance/scene.js";
import { stepsOf } from "../../kinds/balance/weights.js";
import type { Box } from "../frame.js";
import type { Mark } from "../solver.js";
import type { Layout } from "./layout.js";
import type { Shown } from "./picture.js";
import { type Held, inPlace } from "./showing.js";

/** What a showing lays: pans and options ringed, and the things the row's places hold, from 1. */
export interface Showing {
  readonly pans: readonly string[];
  readonly options: readonly string[];
  readonly row: readonly string[];
}

/** A panel that lays the solver's showings. */
export interface Showings {
  /**
   * Lays a showing made at the state of a version, beside one made at the same version before; it
   * goes once the panel lays another version, and at clear.
   */
  shows(showing: Showing, version: number): void;
}

/** How many of a thing a pan holds. */
const countOn = (items: readonly Item[], thing: string): number =>
  items.reduce((sum, item) => (item.thing === thing ? sum + item.count : sum), 0);

/**
 * The pans that hold the heavier side, in the scene's order: each balance's that tips, the lower;
 * a level balance's that a step tells, the one with the step's heavier thing, as a boot against a
 * hat and a scarf.
 */
function heavierPans(scene: Scene): readonly string[] {
  const steps = stepsOf(scene);
  return scene.balances.flatMap((b, i) => {
    if (b.tilt !== "level") return [`b${i + 1}-${b.tilt}`];
    const step = steps.find((s) => s.balance === i + 1);
    if (step === undefined) return [];
    const left = countOn(b.left, step.heavier) > countOn(b.right, step.heavier);
    return [`b${i + 1}-${left ? "left" : "right"}`];
  });
}

/**
 * What the balances tell: the pan of each balance that holds the heavier side, and the chain the
 * steps tell on the row where the scene lays one with a place for each thing. Refused where no
 * balance tips or tells, and on a scene of moves, whose balances the learner changes and whose
 * answer is a number.
 */
export function stepsShown(scene: Scene): Showing | "no-steps" {
  if (scene.moves.length > 0) return "no-steps";
  const pans = heavierPans(scene);
  if (pans.length === 0) return "no-steps";
  const chain = scene.places > 0 ? chainOf(scene) : undefined;
  return { pans, options: [], row: chain?.length === scene.places ? chain : [] };
}

/**
 * The answer of the scene's goal: the chain on the row where the goal asks it, else the option that
 * answers. Refused where the scene has no goal, and where its answer is a count or a number that
 * moves on the balances reach.
 */
export function answerShown(scene: Scene): Showing | "no-goal" | "no-option" {
  if (scene.goal === null) return "no-goal";
  if (scene.chain !== null) return { pans: [], options: [], row: scene.chain };
  if (scene.answer === null) return "no-option";
  return { pans: [], options: [optionPart(scene.answer.option)], row: [] };
}

/** Two showings of one version as one: what either lays, each part once, the row of either. */
export function joined(a: Showing, b: Showing): Showing {
  return {
    pans: [...new Set([...a.pans, ...b.pans])],
    options: [...new Set([...a.options, ...b.options])],
    row: b.row.length > 0 ? b.row : a.row,
  };
}

/** The marks a showing lays: a ring round each lower pan, and one within each option that answers. */
export const showingMarks = (showing: Showing): readonly Mark[] => [
  ...showing.pans.map((id) => ({ id, kind: "lower" })),
  ...showing.options.map((id) => ({ id, kind: "answer" })),
];

/**
 * The things a showing lays on the row, each faded on a ground of the stage over its place, inset
 * as a thing the learner put there is; a place that holds the thing already is left as it is.
 */
export function shownRow(
  scene: Scene,
  held: Held,
  showing: Showing,
  l: Layout,
): readonly {
  readonly id: string;
  readonly shown: Shown;
  readonly box: Box;
  readonly place: Box;
}[] {
  return (l.row?.places ?? []).flatMap((p, i) => {
    const thing = showing.row[i];
    const shown = thing === undefined ? undefined : scene.things.get(thing);
    if (shown === undefined || held.row.get(i + 1) === thing) return [];
    return [{ id: p.id, shown, place: p.box, box: inPlace(p.box) }];
  });
}
