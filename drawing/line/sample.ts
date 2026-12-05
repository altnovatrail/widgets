// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector, and that every engine plays again with its motion: a few vectors that between
// them still draw each thing any vector draws, so that an engine's own way with SVG or with a touch
// shows on each thing at least once, at a fraction of the time. What a vector draws is read from
// its scene and from the moves it plays, so a new operation, goal or member of the line counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { line } from "../../kinds/line/index.js";
import { holdsThings, layout, lettered } from "./layout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/line/vectors/`. */
export const SAMPLE: readonly string[] = [
  "alternation-bracelet-red-white.json",
  "alternation-crab-shells-from-three.json",
  "alternation-moons-stars-gaps.json",
  "cases.json",
  "gaps-12-d2-1.json",
  "gaps-12-d4-4.json",
  "ordering-brick-tower-both-ends.json",
  "ordering-drum-not-first.json",
  "ordering-swing-queue-gus.json",
  "patterns-fork.json",
  "patterns-key-notebook.json",
  "ring-cut.json",
  "ring-every.json",
  "ring-jump.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

const members = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

/**
 * The operations and the members of the line that the drawing does not draw or play yet: until it
 * does, the engines, the sample and the handles' tests leave out every vector whose scene allows
 * such an operation or names such a member, and its moves have no handle; `just look` and the
 * author's page still lay such a vector, as a line with none of them. The things of the line by
 * the IDs the kind keeps for them, as "It cannot be told", are left out alike, the author's page
 * laying the thing's cell empty; and an operation beside a member of the line that gives it a form
 * the drawing does not draw yet, as `suppose` on a line with clues, whose form is a queue. The lists
 * are empty once the drawing draws every operation of the registry in every form, every member of
 * the line and every thing the kind keeps an ID for.
 */
export const UNDRAWN: readonly string[] = ["change", "turn"];
export const UNDRAWN_MEMBERS: readonly string[] = ["story", "gears"];
export const UNDRAWN_THINGS: readonly string[] = ["untold"];
export const UNDRAWN_BESIDE: readonly (readonly [string, string])[] = [["suppose", "clues"]];

/**
 * Whether the drawing draws every operation the vector's scene allows, in the form its line gives
 * it, every member of its line and every thing its line names.
 */
export const isDrawn = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  const operations = Object.keys(members(scene.operations));
  const line = members(scene.line);
  return (
    operations.every((name) => !UNDRAWN.includes(name)) &&
    Object.keys(line).every((name) => !UNDRAWN_MEMBERS.includes(name)) &&
    Object.keys(members(line.things)).every((id) => !UNDRAWN_THINGS.includes(id)) &&
    UNDRAWN_BESIDE.every(([op, member]) => !(operations.includes(op) && member in line))
  );
};

// A member of the line that draws something, beside its count of places: a value other than the
// one it takes where it is left out.
const drawn = (name: string, value: unknown): boolean =>
  name === "first"
    ? value !== 0
    : name === "spacing"
      ? value !== 1
      : name === "posts"
        ? Array.isArray(value) && value.length > 0
        : name !== "places" && value !== false && value !== undefined;

/**
 * What a vector draws and plays, each thing a few words: the line's shape and its members beyond
 * its size; things on its places, and their letters, by its shape; numbers left out where the places lie close; each
 * operation; the goal and each of its parameters; and each move the vector plays to a state — a
 * jump by its way, a cut beside posts by a stroke across the line. A vector the kind does not take,
 * or with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = line.read(vector.scene);
  if (!read.ok) return found;
  const scene = members(vector.scene);
  for (const [name, value] of Object.entries(members(scene.line)))
    if (drawn(name, value)) found.add(`line ${name}`);
  const laid = layout(read.scene.line, PLAYED_AT);
  found.add(`shape ${laid.shape}`);
  if (holdsThings(read.scene.line)) found.add(`things on a ${laid.shape}`);
  if (lettered(read.scene.line)) found.add(`letters on a ${laid.shape}`);
  if (laid.labelled.includes(false)) found.add("numbers thinned");
  const operations = Object.keys(members(scene.operations));
  for (const name of operations) found.add(`operation ${name}`);
  for (const [name, options] of Object.entries(members(scene.goal))) {
    found.add(`goal ${name}`);
    for (const key of Object.keys(members(options))) found.add(`goal ${name} ${key}`);
  }
  for (const step of vector.sequences.flat()) {
    if (step.state === undefined) continue;
    for (const [name, move] of Object.entries(members(step.move))) {
      if (name === "jump") found.add(`move ${name} ${String(move)}`);
      else if (name === "cut" && operations.includes("post")) found.add("move cut by a stroke");
      else found.add(`move ${name}`);
    }
  }
  return found;
}
