// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { caseSupposed, tryCase } from "../../kinds/logic/cases.js";
import { logic } from "../../kinds/logic/index.js";
import type { Scene } from "../../kinds/logic/kind.js";
import type { Alone } from "../../kinds/logic/pictures.js";
import { isWorded, listsOf, thingsOf } from "../../kinds/logic/scene.js";
import { pairsSupposed, supposition } from "../../kinds/logic/suppose.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/logic/vectors/`. */
export const SAMPLE: readonly string[] = [
  "logic-lesson-fork.json",
  "logic-lesson-key.json",
  "logic-six-clues.json",
  "logic-heard-caps-suppose.json",
  "logic-heard-knows-after.json",
  "logic-lists-four.json",
  "logic-tellers-key.json",
  "logic-tellers-one-false.json",
  "logic-tellers-pairs-marks.json",
  "logic-tellers-try.json",
  "logic-tellers-two.json",
  "logic-ties-back.json",
  "ordering-4-key.json",
  "ordering-5-days.json",
  "ordering-5-row-of-five.json",
  "true-and-false-5-key.json",
  "true-and-false-6-fork.json",
  "true-and-false-6-key-tie.json",
  "true-and-false-6-key-which.json",
  "true-and-false-6-own-two.json",
  "true-and-false-6-riddle.json",
  "who-has-what-3-key.json",
  "who-has-what-castles-ravi.json",
  "who-has-what-creature-sela.json",
  "who-knows-what-6-fork.json",
  "who-knows-what-6-riddle.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * How a supposition played to a state ends, which the panel lays each its own way: the pairs break
 * a clue, whose places or cells it rings; they leave a name with nothing, which the bar says; or
 * every clue holds, and what follows is laid faded. A case of the tellers breaks the rule, a
 * sentence or a teller's two, each ringed, or fits.
 */
function supposed(scene: Scene, move: unknown): string | undefined {
  if (scene.truth !== null) {
    const tried = caseSupposed(scene.truth, move);
    if (typeof tried === "string") return undefined;
    const { breaks } = tryCase(scene.truth, tried);
    if (breaks === null) return "a case that fits";
    if ("count" in breaks) return "a case whose count the sentences do not make";
    if ("rule" in breaks) return "a case that breaks the rule";
    return `a case that breaks ${"pair" in breaks ? "a teller's two sentences" : "a sentence"}`;
  }
  const pairs = pairsSupposed(scene, move);
  if (typeof pairs === "string") return undefined;
  const { breaks } = supposition(scene, pairs);
  if (breaks === null) return "a supposition that holds";
  return breaks.stranded === null
    ? "a supposition that breaks a clue"
    : "a supposition that leaves a name with nothing";
}

/** What the group what is: the places of a row, cards of creatures, or things. */
const whatOf = (scene: Scene): string => {
  if (scene.row !== null) return "places";
  return scene.signs === null ? "things" : "creatures";
};

/** What the items among the options are, beside its words. */
function boxOf(scene: Scene): string {
  if (scene.boxGroup === "card") return "cards of numbers";
  if (scene.truth !== null) return scene.truth.sets.length > 0 ? "sets of tellers" : "tellers";
  return scene.boxGroup === "who" ? "names" : whatOf(scene);
}

/** What the slots a tap fills stand under: the places, the table's columns, or their members' tags. */
function slotsUnder(scene: Scene): string {
  if (scene.row !== null) return "places";
  if (scene.fill === "who") return "names";
  return scene.table ? "the table's columns" : whatOf(scene);
}

/** What a vector of a picture of its own draws and plays: its form, its goal and its moves. */
function pictured({ name, options, goal }: Alone, vector: Sampled): ReadonlySet<string> {
  const form =
    "ring" in options ? (options.ring ? " in a ring" : " in a row") : ` of ${options.sees}`;
  const found = new Set([`a picture of ${name}${form}`]);
  if (goal !== null) found.add(`goal ${goal.asks} of ${name}`);
  for (const { move, state } of vector.sequences.flat()) {
    const held = isObject(move) && isObject(state) ? move[name] : undefined;
    if (isObject(held)) found.add(`${name}: ${Object.keys(held)[0]}`);
  }
  return found;
}

/**
 * What a vector draws and plays, each thing a few words: the row of places or the table, by the
 * count of its columns, three or fewer, four and five, which the sizes go by, and what stands at their
 * heads; a name with a picture; a pair the scene gives; the line of pairs, under the table's
 * columns, under names or under things; the row of options by what it holds, and each of its options in
 * words; the learner's own supposition, by what a tap makes of it; the form of the goal; each tap it plays to a state — a member put in a slot by the
 * slot's group, one in place of another, a choice, a choice in place of another and one let go —;
 * and each supposition it plays to a state, which the engines make by its handle, by how it ends.
 * Of tellers, their figures, five of them, the prize one of them hides, the table of the cases, the squares
 * for the learner's marks, two sentences of one and none.
 * Of a picture of its own, its form, the goal and each of its moves.
 * A vector the kind does not take or with no start draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = logic.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  if (scene.alone !== null) return pictured(scene.alone, vector);
  const what = whatOf(scene);
  const wide = ["four", "five"][scene.what.length - 4] ?? "up to three";
  if (scene.row !== null)
    found.add(`a row of ${scene.what.length >= 5 ? "five places" : "places"}`);
  if (thingsOf(scene).some(isWorded)) found.add("things known by words");
  if (scene.assume !== null) found.add("the button of a supposition");
  if (scene.truth !== null) {
    found.add(`tellers as ${scene.truth.look}`);
    if (scene.truth.prize !== null) found.add("a prize hidden");
    if (scene.table) found.add("a table of cases");
    if (scene.truth.marks) found.add("squares for marks");
    const counts = scene.truth.tellers.map((t) => t.sentences.length);
    if (counts.length >= 5) found.add("five tellers");
    if (counts.includes(2)) found.add("two sentences of a teller");
    if (counts.includes(0)) found.add("a teller who says nothing");
  } else if (scene.table) {
    const tables = ["a table", "two tables", "three tables"][listsOf(scene).length - 1];
    found.add(`${tables} of ${wide} ${what}`);
  }
  if (scene.who.some((name) => name.picture !== undefined)) found.add("a name with a picture");
  if (scene.given.size > 0) found.add("a pair given");
  if (scene.fill !== null) found.add(`slots under ${slotsUnder(scene)}`);
  found.add(`the row of options of ${boxOf(scene)}`);
  for (const word of scene.words.keys()) found.add(`the option ${word}`);
  if (scene.question !== null) found.add(`goal ${Object.keys(scene.question)[0] ?? ""}`);
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let pairs: Readonly<Record<string, unknown>> = {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const move = step.move;
      if ("choose" in move) {
        if (step.state.chosen === null) found.add("a choice let go");
        else found.add(chosen === null ? "choose" : "choose in place of another");
      }
      if ("suppose" in move) {
        const end = supposed(scene, move.suppose);
        if (end !== undefined) found.add(end);
      }
      if ("assume" in move) found.add("a name supposed by the learner");
      if ("drop" in move) found.add("a supposition taken back");
      if (isObject(move.fill)) {
        if (Array.isArray(step.state.assumed)) found.add("a name put after the supposition");
        found.add(`fill a slot of ${scene.fill === "who" ? "a name" : "a thing or a place"}`);
        const { at, thing } = move.fill;
        const held = Object.entries(pairs).some(([name, member]) =>
          scene.fill === "who" ? name === at && member !== thing : member === at && name !== thing,
        );
        if (held) found.add("fill in place of another");
      }
      chosen = step.state.chosen;
      pairs = isObject(step.state.pairs) ? step.state.pairs : {};
    }
  }
  return found;
}
