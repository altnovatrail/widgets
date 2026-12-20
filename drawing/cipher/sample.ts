// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the moves it plays, so a new member of the scene counts here with no
// change. Every move the panel plays has its handle.
import { isObject } from "../../cores/json.js";
import { cipher } from "../../kinds/cipher/index.js";
import type { Scene } from "../../kinds/cipher/kind.js";
import { COLUMN } from "./layout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cipher/vectors/`. */
export const SAMPLE: readonly string[] = [
  "cipher-cases.json",
  "cipher-fork-top.json",
  "cipher-look.json",
  "cipher-key-write.json",
  "ciphers-card-cake-colours.json",
  "ciphers-number-code-frog.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/**
 * What a scene lays, each thing a few words: the key in one column or two, each form of sign, a
 * smudged sign, the note and the word, each with its slots or without, and the words to choose or strips,
 * a box that takes no tap among them; a goal lays nothing.
 */
function laid(scene: Scene, found: Set<string>): void {
  found.add(scene.key.length > COLUMN ? "a key in two columns" : "a key in one column");
  for (const sign of scene.signs.values()) {
    if ("shape" in sign) found.add("a shape");
    else if ("digit" in sign) found.add("a digit");
    else if ("arrow" in sign) found.add("an arrow");
    else found.add(`a ${sign.mark}`);
  }
  if (scene.note?.some((code) => code.includes("?"))) found.add("a smudged sign");
  if (scene.note !== null) found.add(scene.read ? "a note with slots" : "a note");
  if (scene.word !== null) found.add(scene.write ? "a word with slots" : "a word");
  for (const thing of scene.box ?? [])
    found.add("text" in thing ? "the words to choose" : "the strips to choose");
  if (scene.box !== null && !scene.choose) found.add("the row of options that takes no tap");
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
    const at = String(move.fill.at);
    const row = at.startsWith("read-") ? before.read : before.written;
    const slot = at.split("-")[1] ?? "";
    const held = isObject(row) ? row[slot] : undefined;
    if (held === move.fill.line) return "the same fill again";
    if (held !== undefined) return "a fill in place of another";
    return at.startsWith("read-") ? "a fill under a code" : "a fill under a letter";
  }
  if (typeof move.suppose === "string") return "a supposition";
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each move it
 * plays to a state — a fill under a code or a letter, one in place of another, the same fill
 * again, a choice, one in place of another and one let go, a supposition. A vector the kind does
 * not take, or with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = cipher.read(vector.scene);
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
