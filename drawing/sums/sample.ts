// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the moves it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { sums } from "../../kinds/sums/index.js";
import type { Scene } from "../../kinds/sums/kind.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/sums/vectors/`. */
export const SAMPLE: readonly string[] = [
  "number-puzzles-triangle-own-sums.json",
  "sums-cases.json",
  "sums-key-fill.json",
  "sums-pool-cases.json",
  "sums-riddle.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one — the targets, which lay a bare panel. The list is
 * empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = ["targets"];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/**
 * What a scene lays, each thing a few words: its figure — a wall by its rows, a triangle or a
 * cross —, a place asked and an empty one, the tags of lines' own sums, Pip's box, a pool and a
 * number twice in it, and the goal by what it asks.
 */
function laid(scene: Scene, found: Set<string>): void {
  const magic = scene.magic;
  if (magic === null) {
    const rows = Math.max(0, ...scene.places.map((p) => Number(p.id.split("-")[1])));
    found.add(`a wall of ${rows} rows`);
  } else found.add(`a magic ${magic.shape}`);
  if (scene.asked !== null) found.add("a place asked");
  if (scene.places.some((p) => p.holds === null)) found.add("an empty place");
  if (magic?.lines.some((line) => line.tag !== null)) found.add("a sum's tag");
  if (scene.box !== null) found.add(scene.once ? "a pool" : "Pip's box");
  if (scene.box !== null && new Set(scene.box).size < scene.box.length) found.add("a number twice");
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
}

/**
 * What a move plays to a state, read off the move and the states before and after it: a tap, or a
 * fork's supposition, which the engines play by its handle.
 */
function played(
  move: Record<string, unknown>,
  before: Record<string, unknown>,
  now: Record<string, unknown>,
): string {
  if (isObject(move.fill)) {
    const was = isObject(before.filled) ? before.filled : {};
    const at = String(move.fill.at);
    const number = move.fill.number;
    if (was[at] !== undefined) return "a fill in place of another";
    // A card of a pool moved: the number leaves a place that held it.
    const left = Object.entries(was).some(
      ([place, n]) => n === number && isObject(now.filled) && now.filled[place] === undefined,
    );
    return left ? "a fill that moves a card" : "a fill";
  }
  if (isObject(move.suppose)) return "a supposition";
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each move it
 * plays to a state — a fill, one in place of another, one that moves a card of a pool, a choice,
 * one in place of another and one let go, a supposition. A vector the kind does not take, with no
 * start, or whose scene the panel does not draw draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = sums.read(vector.scene);
  if (!read.ok) return found;
  laid(read.scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      before = step.state;
    }
  }
  return found;
}
