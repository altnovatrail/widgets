// What the solver's showings of balance lay, read off the scene with no search, worked out with no
// DOM: the lower pan of each balance that tips, the option that answers, and the chain the steps
// tell laid on the row's places, heaviest first; on rows of shapes and numbers, each shape's number
// written in every copy of it and the number asked written at the "?" and ringed in the row of options. A
// showing is the scene's, so it shows on a scene past the kind's limits; it covers what the learner
// put on the row or wrote in a shape, or moved on a beam, so the drawing lets it go once it lays another version.
import { askedValueOf, foundOf, type Values } from "../../kinds/balance/box.js";
import { chainOf } from "../../kinds/balance/chain.js";
import type { Scene } from "../../kinds/balance/kind.js";
import { isLever } from "../../kinds/balance/leverKind.js";
import { isRows } from "../../kinds/balance/parts.js";
import { asksCount, type Item, numberPart, optionPart } from "../../kinds/balance/scene.js";
import { stepsOf } from "../../kinds/balance/weights.js";
import type { Box } from "../frame.js";
import type { Mark } from "../solver.js";
import type { Layout } from "./layout.js";
import { answerTold, distancesTold, type LeverTold } from "./leverShown.js";
import type { RowShown, Shown } from "./picture.js";
import { drawnItems, type RowsHeld } from "./rowShowing.js";
import { type LaidRows, rowsLaid } from "./rows.js";
import { type Held, inPlace } from "./showing.js";

/**
 * What a showing lays: pans and options ringed, and the things the row's places hold, from 1; on
 * rows of shapes and numbers, each shape's number, in the order the rows tell them, and the number
 * written at the "?".
 */
export interface Showing {
  readonly pans: readonly string[];
  readonly options: readonly string[];
  readonly row: readonly string[];
  readonly values?: Values;
  readonly asked?: number;
  /** What the solver tells of a beam at the mean. */
  readonly lever?: LeverTold;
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
 * balance tips or tells, and on a scene of moves or asked a count, whose
 * answer is a number, and on a beam, which no pan tells.
 */
export function stepsShown(scene: Scene): Showing | "no-steps" {
  if (scene.moves.length > 0 || isRows(scene) || asksCount(scene.goal)) return "no-steps";
  if (isLever(scene)) return "no-steps";
  const pans = heavierPans(scene);
  if (pans.length === 0) return "no-steps";
  const chain = scene.places > 0 ? chainOf(scene) : undefined;
  return { pans, options: [], row: chain?.length === scene.places ? chain : [] };
}

/** A showing of a beam alone, or why it is refused. */
const ofLever = <Why extends string>(told: LeverTold | Why): Showing | Why =>
  typeof told === "string" ? told : { pans: [], options: [], row: [], lever: told };

/** The shapes' numbers of rows of shapes and numbers, as the kind found them beside a box. */
const foundIn = (scene: Scene) => scene.found ?? foundOf(scene);

/**
 * Each shape's number on rows of shapes and numbers, in the order the rows tell them, one at a time
 * or added and shared, as `foundOf` of the kind reads them. On a beam, both
 * distances. Refused where the scene is neither, where the rows tell no shape, and where the panel of a
 * beam lays no distances.
 */
export function valuesShown(scene: Scene): Showing | "no-values" {
  if (isLever(scene)) return ofLever(distancesTold(scene));
  if (!isRows(scene)) return "no-values";
  const found = foundIn(scene);
  if (found.length === 0) return "no-values";
  return {
    pans: [],
    options: [],
    row: [],
    values: Object.fromEntries(found.map((f) => [f.thing, f.number])),
  };
}

/**
 * The answer of the scene's goal: the chain on the row where the goal asks it, else the option that
 * answers; on rows of shapes and numbers, the number the "?" asks, ringed in the box where a tap on
 * it answers, a goal of a number; beside balances, the number of the count, ringed; on a beam
 * the distances, the groups or the mean. Refused where
 * the scene has no goal, where the rows do not tell the number asked, or the goal asks what the new
 * row holds, which no option answers, and where
 * its answer is a count that moves on the balances reach and no number beside them gives.
 */
export function answerShown(scene: Scene): Showing | "no-goal" | "no-option" | "no-value" {
  const goal = scene.goal;
  if (isLever(scene)) return ofLever(answerTold(scene));
  if (goal === null) return "no-goal";
  if (scene.chain !== null) return { pans: [], options: [], row: scene.chain };
  if (isRows(scene) && ("weight" in goal || "values" in goal)) {
    const asked = scene.value ?? askedValueOf(scene, foundIn(scene));
    if (asked === undefined) return "no-value";
    // A tap on the number answers a goal of a number alone: the shapes' numbers are written.
    const ringed = "weight" in goal && scene.box.includes(asked) ? [numberPart(asked)] : [];
    return { pans: [], options: ringed, row: [], asked };
  }
  if ("count" in goal && scene.value !== null) {
    return { pans: [], options: [numberPart(scene.value)], row: [] };
  }
  if (scene.answer === null) return "no-option";
  return { pans: [], options: [optionPart(scene.answer.option)], row: [] };
}

/**
 * Two showings of one version as one: what either lays, each part once, the row of either, the
 * shapes' numbers of either and the number at the "?" of either, and what either tells of a beam.
 */
export function joined(a: Showing, b: Showing): Showing {
  const values = b.values ?? a.values;
  const asked = b.asked ?? a.asked;
  const both = { ...a.lever, ...b.lever };
  const lever = Object.keys(both).length > 0 ? both : undefined;
  return {
    pans: [...new Set([...a.pans, ...b.pans])],
    options: [...new Set([...a.options, ...b.options])],
    row: b.row.length > 0 ? b.row : a.row,
    ...(values === undefined ? {} : { values }),
    ...(asked === undefined ? {} : { asked }),
    ...(lever === undefined ? {} : { lever }),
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

/** An item a showing writes on rows: its box, what it shows, and how the state leaves it. */
export interface ShownItem {
  readonly id: string;
  readonly shown: RowShown;
  readonly box: Box;
  readonly look: "" | "struck" | "off";
}

/**
 * The items a showing writes on rows of shapes and numbers, each over a ground of the stage that
 * hides what the item shows: every copy of a shape whose number the showing gives and the state
 * does not hold already, the number written in it, struck or faded as the state leaves the copy;
 * and the "?" with the number asked in its place.
 */
export function shownItems(
  scene: Scene,
  laid: LaidRows,
  held: RowsHeld,
  showing: Showing,
): readonly ShownItem[] {
  const values = showing.values ?? {};
  const asked = showing.asked;
  // Drawn in the order the rows lay their items, so each drawn item is its laid item's.
  const tokens = rowsLaid(laid).flatMap((r) => r.items.map((it) => it.token));
  return drawnItems(scene, laid, held).flatMap((item, i): ShownItem[] => {
    const s = item.shown;
    const token = tokens[i];
    // The token tells the "?", where a supposition may show a number.
    if (token !== undefined && "asked" in token) {
      return asked === undefined ? [] : [{ ...item, shown: { number: asked } }];
    }
    if (!("look" in s) || token === undefined || !("thing" in token)) return [];
    // A thing's ID may name a member every object has, as "constructor".
    const number = Object.hasOwn(values, token.thing) ? values[token.thing] : undefined;
    if (number === undefined || s.written === number) return [];
    return [{ ...item, shown: { look: s.look, written: number } }];
  });
}
