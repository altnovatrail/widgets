// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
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
export const UNHANDLED: readonly string[] = ["fill", "choose"];

/**
 * The moves no tap makes, which the engines make by the kind's handle once its handles file names
 * it — a fork's supposition, which a lesson's fork plays by its view —: until then they play each
 * sequence up to its first such move, and none that opens with one. The list is empty once each
 * has its handle.
 */
export const UNTAPPED: readonly string[] = ["suppose"];

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

const isUntapped = (move: unknown): boolean =>
  isObject(move) && Object.keys(move).some((op) => UNTAPPED.includes(op));

/** What the engines play of a vector's sequences: each up to its first move no tap makes yet. */
export function tapped<Step extends { readonly move: unknown }>(
  sequences: readonly (readonly Step[])[],
): Step[][] {
  return sequences
    .map((sequence) => {
      const at = sequence.findIndex(({ move }) => isUntapped(move));
      return at < 0 ? [...sequence] : sequence.slice(0, at);
    })
    .filter((sequence) => sequence.length > 0);
}

/** Whether the engines play a vector: its scene drawn, and a tap of it played where it has any. */
export const isPlayed = (vector: Sampled): boolean =>
  isDrawn(vector) && (vector.sequences.length === 0 || tapped(vector.sequences).length > 0);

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

/** What a tap plays to a state, read off the move and the states before and after it. */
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
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each tap it
 * plays to a state — a fill, one in place of another, one that moves a card of a pool, a choice,
 * one in place of another and one let go. A vector the kind does not take, with no start, or that
 * the engines do not play draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isPlayed(vector)) return found;
  const read = sums.read(vector.scene);
  if (!read.ok) return found;
  laid(read.scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of tapped(vector.sequences)) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      before = step.state;
    }
  }
  return found;
}
