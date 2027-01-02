// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { isFactor } from "../../kinds/expr/chain.js";
import { expr } from "../../kinds/expr/index.js";
import { type State, supposition } from "../../kinds/expr/kind.js";
import { worth } from "../../kinds/expr/letter.js";
import { type LetterState, writingOf } from "../../kinds/expr/letterKind.js";
import { type LetterScene, saidTwice } from "../../kinds/expr/letterScene.js";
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
  "expr-lesson-fork.json",
  "expr-lesson-key.json",
  "expr-lesson-key-middle.json",
  "expr-lesson-3-riddle.json",
  "expr-turned-given.json",
  "rules-machine-hidden-box.json",
  "name-the-unknown-6-own-wall.json",
  "name-the-unknown-6-riddle.json",
  "name-the-unknown-6-fork.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — the rule cards and the walk along arrows, whose
 * panel is its room alone. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["rules", "walk"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/**
 * What a vector with a letter draws and plays: its picture, each of its moves played to a state, and
 * what a number makes of the amount said two ways.
 */
function letterThings(scene: LetterScene, sequences: Sampled["sequences"]): ReadonlySet<string> {
  const found = new Set([`a letter in ${scene.form}`]);
  const ends = saidTwice(scene);
  for (const step of sequences.flat()) {
    if (!isObject(step.state) || !isObject(step.move)) continue;
    const [name] = Object.keys(step.move);
    // Two boxes are added by the same two taps in a row and in a wall.
    found.add(name === "put" ? "a number in place of the letter" : `the move ${name}`);
    const { held, put } = writingOf(scene, step.state as LetterState);
    if (put === null) continue;
    const [one, other] = ends.map(({ id, told }) => {
      const expr = held.get(id);
      return expr === undefined ? [undefined, told] : [worth(expr, put), told];
    });
    const [a, b] = [one?.[0], other === undefined ? one?.[1] : other[0]];
    if (typeof a !== "number" || typeof b !== "number") continue;
    found.add(a === b ? "an amount the same two ways" : "an amount not the same two ways");
  }
  return found;
}

/**
 * What a vector draws and plays, each thing a few words: the chain by its count of boxes, a box that
 * multiplies or divides, a number of three digits on a tile and on a card, a tile
 * asked, a box asked and an empty tile; the turned row and a turned box given; the row of options of numbers,
 * operations or both; the goal; and each tap it plays to a state — a card put on a tile, on a box
 * asked or on a turned box, a card in place of another, a choice, a choice in place of another and
 * one let go; and a fork's supposition, which the tutor's handle plays — one that fits, one a box
 * breaks and one a given tile breaks; with a letter, what letterThings names. A vector the kind does not take, with no start, or whose
 * scene the panel does not draw draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = expr.read(vector.scene);
  if (!read.ok) return found;
  if (read.scene.mode === "letter") return letterThings(read.scene, vector.sequences);
  if (read.scene.mode !== "chain") return found;
  const scene = read.scene;
  found.add(`a chain of ${plural(scene.ops.length, "box", "boxes")}`);
  if (scene.ops.some(isFactor)) found.add("a box that multiplies or divides");
  const long = (item: unknown) => typeof item === "number" && item > 99;
  if (scene.tiles.some(long)) found.add("a tile of three digits");
  if (scene.box.some(long)) found.add("a card of three digits");
  if (scene.tiles.includes("?")) found.add("a tile asked");
  if (scene.tiles.includes(null)) found.add("an empty tile");
  if (scene.ops.includes(null)) found.add("a box asked");
  if (scene.turned !== null) found.add("the turned row");
  if (scene.turned?.some((op) => op !== null)) found.add("a turned box given");
  const numbers = scene.box.some((card) => typeof card === "number");
  const ops = scene.box.some((card) => typeof card === "string");
  if (numbers || ops) {
    found.add(
      `the row of options of ${numbers && ops ? "numbers and operations" : numbers ? "numbers" : "operations"}`,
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
        if (filled[at] === move.fill.card) found.add("a fill that takes the card off");
        else if (filled[at] !== undefined) found.add("fill in place of another");
        if (chosen !== null) found.add("a fill that lets the card chosen go");
      }
      if ("suppose" in move) {
        const ring = supposition(scene, step.state as State)?.ring ?? null;
        const broken = ring?.startsWith("op-") ? "box" : "tile";
        found.add(
          ring === null ? "a supposition that fits" : `a supposition broken at a ${broken}`,
        );
      }
      chosen = step.state.chosen;
      filled = isObject(step.state.filled) ? step.state.filled : {};
    }
  }
  return found;
}
