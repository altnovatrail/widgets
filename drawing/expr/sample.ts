// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { expr } from "../../kinds/expr/index.js";
import { goalNames } from "../../kinds/expr/scene.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/expr/vectors/`. */
export const SAMPLE: readonly string[] = [
  "expr-cases.json",
  "expr-lesson-riddle.json",
  "expr-turned-given.json",
  "rules-machine-hidden-box.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — the rule cards and the walk along arrows, whose
 * panel is its room alone. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["rules", "walk"];

/**
 * The moves no tap makes — a fork's supposition, which a lesson plays by its option and the tutor by
 * its handle — while the kind has no handle for them: until it has, the engines and the sample
 * leave out every vector that plays one to a state.
 */
export const UNTAPPED: readonly string[] = ["suppose"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/** Whether the engines play the vector's moves: the panel draws its scene, and a tap makes each. */
export const isPlayed = (vector: Sampled | { readonly scene: unknown }): boolean =>
  isDrawn(vector) &&
  ("sequences" in vector ? vector.sequences : []).every((sequence) =>
    sequence.every(
      (step) =>
        step.state === undefined ||
        !isObject(step.move) ||
        Object.keys(step.move).every((op) => !UNTAPPED.includes(op)),
    ),
  );

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/**
 * What a vector draws and plays, each thing a few words: the chain by its count of boxes, a tile
 * asked, a box asked and an empty tile; the turned row and a turned box given; Pip's box of numbers,
 * operations or both; the goal; and each tap it plays to a state — a card put on a tile, on a box
 * asked or on a turned box, a card in place of another, a choice, a choice in place of another and
 * one let go. A vector the kind does not take, with no start, or that the panel does not play draws
 * nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isPlayed(vector)) return found;
  const read = expr.read(vector.scene);
  if (!read.ok || read.scene.mode !== "chain") return found;
  const scene = read.scene;
  found.add(`a chain of ${plural(scene.ops.length, "box", "boxes")}`);
  if (scene.tiles.includes("?")) found.add("a tile asked");
  if (scene.tiles.includes(null)) found.add("an empty tile");
  if (scene.ops.includes(null)) found.add("a box asked");
  if (scene.turned !== null) found.add("the turned row");
  if (scene.turned?.some((op) => op !== null)) found.add("a turned box given");
  const numbers = scene.box.some((card) => typeof card === "number");
  const ops = scene.box.some((card) => typeof card === "string");
  if (numbers || ops) {
    found.add(
      `Pip's box of ${numbers && ops ? "numbers and operations" : numbers ? "numbers" : "operations"}`,
    );
  }
  if (scene.goal !== null) {
    found.add(`goal ${goalNames.find((name) => name in (scene.goal as object)) ?? ""}`);
  }
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let filled: Readonly<Record<string, unknown>> = {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const move = step.move;
      if ("choose" in move) {
        if (step.state.chosen === null) found.add("a choice let go");
        else found.add(chosen === null ? "choose" : "choose in place of another");
      }
      if (isObject(move.fill)) {
        const at = String(move.fill.at);
        found.add(
          at.startsWith("turn-op-")
            ? "fill a turned box"
            : at.startsWith("op-")
              ? "fill a box asked"
              : "fill a tile",
        );
        if (filled[at] !== undefined) found.add("fill in place of another");
      }
      chosen = step.state.chosen;
      filled = isObject(step.state.filled) ? step.state.filled : {};
    }
  }
  return found;
}
