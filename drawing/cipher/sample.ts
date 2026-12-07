// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the moves it plays, so a new member of the scene counts here with no
// change. Beside it, what waits for the kind's handles: the moves the panel plays with no handle of
// the kind's own, and the fork's supposition, which no tap makes.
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
  "cipher-look.json",
  "ciphers-card-cake-colours.json",
  "ciphers-number-code-frog.json",
  "ciphers-rain-smudge-star.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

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

/** Whether the engines play a vector: a tap of it played where it has any sequence. */
export const isPlayed = (vector: Pick<Sampled, "sequences">): boolean =>
  vector.sequences.length === 0 || tapped(vector.sequences).length > 0;

/**
 * What a scene lays, each thing a few words: the key in one column or two, each form of sign, a
 * smudged sign, the note and the word, each with its slots or without, and Pip's words or strips;
 * a goal lays nothing.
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
  for (const thing of scene.box ?? []) found.add("text" in thing ? "Pip's words" : "Pip's strips");
}

/** What a tap plays to a state, read off the move and the states before and after it. */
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
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each tap it
 * plays to a state — a fill under a code or a letter, one in place of another, the same fill
 * again, a choice, one in place of another and one let go. A vector the kind does not take, with no start, or that the
 * engines do not play draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isPlayed(vector)) return found;
  const read = cipher.read(vector.scene);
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
