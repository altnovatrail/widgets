// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector, and that every engine plays again with its motion: a few vectors that between
// them still draw each thing any vector draws, so that an engine's own way with SVG or with a touch
// shows on each thing at least once, at a fraction of the time. What a vector draws is read from
// its scene and from the moves it plays, so a new operation, goal or member of the line counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { aloneOf } from "../../kinds/line/aloneParts.js";
import { line } from "../../kinds/line/index.js";
import { drawnAsPosts, holdsThings, layout, lettered } from "./layout.js";
import { goesOn } from "./picture.js";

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
  "alternation-gear-column-like-d.json",
  "alternation-moons-stars-gaps.json",
  "alternation-six-gears-row.json",
  "below-zero-6-fork.json",
  "below-zero-6-key-count.json",
  "below-zero-6-own-far.json",
  "cases.json",
  "clever-counting-5-fork.json",
  "coordinates-6-fork.json",
  "coordinates-6-key-sort.json",
  "coordinates-6-key-up.json",
  "gaps-12-d4-4.json",
  "gcd-lcm-5-key-plank.json",
  "gears-untold.json",
  "line-lesson-alternation-fork.json",
  "line-lesson-posts-fork.json",
  "line-beside-all-refusals.json",
  "line-stack-refusals.json",
  "ordering-2-fork.json",
  "ordering-3-key-chain.json",
  "ordering-box.json",
  "ordering-brick-tower-both-ends.json",
  "ordering-fork.json",
  "ordering-hall-line-from-front.json",
  "ordering-park-walk-crossed-between.json",
  "ordering-swing-queue-gus.json",
  "paths-6-fork.json",
  "paths-6-key-middle.json",
  "patterns-fence-posts-thirty-sixth.json",
  "patterns-2-fork.json",
  "patterns-3-key-squares.json",
  "patterns-3-staircase-stage.json",
  "patterns-4-key.json",
  "patterns-5-key-steps.json",
  "patterns-5-past.json",
  "patterns-fork.json",
  "patterns-key.json",
  "patterns-key-notebook.json",
  "patterns-ninth-cloud-place.json",
  "patterns-shape-snake-sixty-two.json",
  "posts-and-gaps-2-fork.json",
  "posts-and-gaps-3-key.json",
  "posts-and-gaps-3-pond-other-way.json",
  "posts-and-gaps-4-key-all.json",
  "posts-and-gaps-bean-stakes-pole.json",
  "queue-changes.json",
  "remainders-4-fork.json",
  "remainders-4-laid-and-chosen.json",
  "remainders-4-riddle.json",
  "ring-every.json",
  "ring-jump.json",
  "round-2-fork.json",
  "round-ball-passes-anticlockwise.json",
  "round-big-wheel-cabins-seven-and-25.json",
  "round-dance-ring-opposite-chen.json",
  "round-fruit-plate-turned.json",
  "round-kite-game-fifth-to-go.json",
  "round-picnic-table-clockwise.json",
  "round-story-time-anticlockwise.json",
  "sorted-any-two.json",
  "weighings-6-own-50.json",
  "weighings-6-riddle.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

const members = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

/**
 * The operations and the members of the line that the drawing does not draw or play yet: until it
 * does, the engines, the sample and the handles' tests leave out every vector whose scene allows
 * such an operation or names such a member, and its moves have no handle; `just look` and the
 * author's page still lay such a vector, as a line with none of them. The lists are empty once the
 * drawing draws every operation of the registry and every member of the line.
 */
export const UNDRAWN: readonly string[] = [];
export const UNDRAWN_MEMBERS: readonly string[] = [];

/** Whether the drawing draws every operation the vector's scene allows and every member of its line. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  const operations = Object.keys(members(scene.operations));
  const line = members(scene.line);
  return (
    operations.every((name) => !UNDRAWN.includes(name)) &&
    Object.keys(line).every((name) => !UNDRAWN_MEMBERS.includes(name))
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
        : name !== "places" && name !== "rows" && value !== false && value !== undefined;

/**
 * What a vector with a picture of its own draws and plays: the picture, by how its learner plays it —
 * cards joined or laid, steps walked or sorted, a stack halved, cut at a place or asked about —, its
 * goal and the moves of each form.
 */
function pictured(
  name: string,
  scene: Record<string, unknown>,
  vector: Sampled,
): ReadonlySet<string> {
  const options = members(members(scene.operations)[name]);
  const how = [
    ...["sort", "place", "ask"].filter((member) => options[member] === true),
    ...(typeof options.play === "string" ? [options.play] : []),
  ];
  const found = new Set([["picture", name, ...how].join(" ")]);
  for (const goal of Object.keys(members(scene.goal))) found.add(`goal ${goal}`);
  for (const step of vector.sequences.flat()) {
    if (step.state === undefined) continue;
    const [form] = Object.keys(members(members(step.move)[name]));
    found.add(`move ${name} ${form}`);
  }
  return found;
}

/**
 * What a vector draws and plays, each thing a few words: the line's shape and its members beyond
 * its size, a body by what it is; things on its places, and their letters, or posts beside the row
 * of options, and braces over its gaps, by its shape; figures of squares; a queue's names, or else numbers left out where the places lie close; the option "It cannot be told"; gears by their shape, a gear
 * apart, a driver's way untold and the gears' looks; each operation; the goal and
 * each of its parameters; and each move the vector plays to a state — a jump by its way or as several in a row, a cut
 * beside posts by a stroke across the line, a supposition and a change by their forms. A vector the
 * kind does not take, or with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = line.read(vector.scene);
  if (!read.ok) return found;
  const scene = members(vector.scene);
  const alone = aloneOf(read.scene);
  if (alone !== undefined) return pictured(alone.name, scene, vector);
  for (const [name, value] of Object.entries(members(scene.line)))
    if (drawn(name, value))
      found.add(name === "body" ? `line body ${String(value)}` : `line ${name}`);
  const laid = layout(
    read.scene.line,
    PLAYED_AT,
    undefined,
    drawnAsPosts(read.scene),
    undefined,
    undefined,
    goesOn(read.scene),
  );
  found.add(`shape ${laid.shape}`);
  if (holdsThings(read.scene.line)) {
    found.add(
      drawnAsPosts(read.scene)
        ? `posts and the row of options on a ${laid.shape}`
        : `things on a ${laid.shape}`,
    );
  }
  if (lettered(read.scene.line)) found.add(`letters on a ${laid.shape}`);
  if (read.scene.line.braces !== null) found.add(`braces on a ${laid.shape}`);
  if ([...read.scene.line.things.values()].some((thing) => "figure" in thing)) {
    found.add("figures of squares");
  }
  if (laid.names !== undefined) found.add("names under their pictures");
  else if (laid.labelled.includes(false)) found.add("numbers thinned");
  if (read.scene.line.untold !== null) found.add("the option untold");
  const gears = read.scene.line.gears;
  if (gears !== null) {
    found.add(`gears on a ${laid.shape}`);
    if (gears.apart.length > 0) found.add("a gear apart");
    if (gears.way === null) found.add("a driver's way untold");
    if (gears.looks !== null) found.add("gears' looks");
  }
  const operations = Object.keys(members(scene.operations));
  for (const name of operations) found.add(`operation ${name}`);
  for (const [name, options] of Object.entries(members(scene.goal))) {
    found.add(`goal ${name}`);
    for (const key of Object.keys(members(options))) found.add(`goal ${name} ${key}`);
  }
  for (const step of vector.sequences.flat()) {
    if (step.state === undefined) continue;
    for (const [name, move] of Object.entries(members(step.move))) {
      if (name === "jump")
        found.add(`move ${name} ${isObject(move) ? Object.keys(move).join() : String(move)}`);
      else if (name === "cut" && operations.includes("post")) found.add("move cut by a stroke");
      else if (name === "suppose" || name === "change")
        found.add(`move ${name} ${Object.keys(members(move)).join()}`);
      else found.add(`move ${name}`);
    }
  }
  return found;
}
