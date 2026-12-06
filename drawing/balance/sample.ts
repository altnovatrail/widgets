// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene, its layout and the taps it plays, so a new member of the scene counts
// here with no change.
import { isObject } from "../../cores/json.js";
import { breaksOf } from "../../kinds/balance/chain.js";
import { balance } from "../../kinds/balance/index.js";
import { layout } from "./layout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/balance/vectors/`. */
export const SAMPLE: readonly string[] = [
  "balance-cases.json",
  "balance-four-red-balls.json",
  "balance-lesson-key.json",
  "cases.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not play yet: until it does, the engines and the sample
 * leave out every vector whose scene names one, as the moves on level balances, the rows of shapes
 * and numbers and Pip's box beside them, which no tap of the panel makes; `just look` and the
 * author's page still lay
 * such a vector, its balances drawn for the pen. The list is empty once the panel plays them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["moves", "box"];

/** Whether the panel plays every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/**
 * What a vector draws and plays, each thing a few words: the balances side by side or one under
 * another, tipped or level, each look of a thing on a pan and its copies; the options,
 * a thing's with its name or without and a word's by the scene's words or the interface's; the row
 * of the chain, a fork's supposition and the goal; and each tap it plays to a state — a choice and
 * a choice let go, a thing put on a place and another in its place, a thing supposed and one that a
 * balance breaks. A vector the kind does not take, with no start, or that the panel does not play
 * draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = balance.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const l = layout(scene, PLAYED_AT, "en");
  found.add(l.beside ? "balances side by side" : "balances one under another");
  for (const b of scene.balances) {
    found.add(b.tilt === "level" ? "level balance" : "tipped balance");
    if ([...b.left, ...b.right].some((item) => item.count > 1)) found.add("copies on a pan");
    for (const item of [...b.left, ...b.right]) {
      const look = scene.things.get(item.thing) ?? {};
      found.add(`a thing: ${Object.keys(look).find((k) => k !== "name" && k !== "color") ?? ""}`);
    }
  }
  for (const option of scene.options) {
    const look = scene.things.get(option);
    if (look === undefined) {
      found.add(option in scene.words ? "a word's option, the scene's words" : "a word's option");
    } else {
      found.add("name" in look ? "a thing's option with its name" : "a thing's option");
    }
  }
  if (scene.places > 0) found.add("row of the chain");
  if (scene.suppose) found.add("supposition");
  if (scene.goal !== null) found.add(`goal ${Object.keys(scene.goal)[0]}`);
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let row: Readonly<Record<string, unknown>> = {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const move = step.move;
      if ("choose" in move) found.add(step.state.chosen === null ? "tap that lets go" : "choose");
      if ("choose" in move && chosen !== null && step.state.chosen !== null) {
        found.add("choose in place of another");
      }
      if (isObject(move.order)) {
        found.add(row[String(move.order.at)] === undefined ? "order" : "order in place of another");
      }
      if (isObject(move.suppose)) {
        const thing = String(move.suppose.thing);
        found.add(breaksOf(scene, thing).length > 0 ? "supposition broken" : "suppose");
      }
      chosen = step.state.chosen;
      row = isObject(step.state.order) ? step.state.order : {};
    }
  }
  return found;
}
