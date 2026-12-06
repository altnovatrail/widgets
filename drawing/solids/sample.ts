// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { hiddenOf } from "../../kinds/solids/count.js";
import { solids } from "../../kinds/solids/index.js";
import type { Goal } from "../../kinds/solids/scene.js";

/**
 * What a goal asks, by the member that names it; the goals of dice as one, since the panel lays
 * them alike, a card chosen.
 */
const goalName = (goal: Goal): string =>
  ["view", "side", "building", "count", "plan", "complete"].find((k) => k in goal) ?? "of dice";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/solids/vectors/`. */
export const SAMPLE: readonly string[] = [
  "cubes-and-dice-die-back-face.json",
  "cubes-and-dice-long-low-wall.json",
  "cubes-and-dice-two-dice-on-top.json",
  "solids-cases.json",
  "solids-cubes-key.json",
  "solids-cubes-plan.json",
  "solids-lesson-fork.json",
  "solids-lesson-key-from-above.json",
  "views-building-from-two-sides.json",
  "views-felipe-draws-nells-towers.json",
  "views-front-and-above-cubes.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves no tap makes — a supposition, which a lesson's fork plays by its option and the tutor
 * by its handle — while the kind has no handle for them: until it has, the engines and the sample
 * leave out every vector that plays one to a state. A look the engines play by its handle.
 */
export const UNTAPPED: readonly string[] = ["suppose"];

/** Whether the engines play the vector's moves: a tap makes each it plays to a state. */
export const isPlayed = (vector: Sampled | { readonly scene: unknown }): boolean =>
  ("sequences" in vector ? vector.sequences : []).every((sequence) =>
    sequence.every(
      (step) =>
        step.state === undefined ||
        !isObject(step.move) ||
        Object.keys(step.move).every((op) => !UNTAPPED.includes(op)),
    ),
  );

/**
 * What a vector draws and plays, each thing a few words: the building by its rows, a building
 * beside, a caption, the arrow, a cube hidden, a wall, the ground, the plan and the room kept;
 * each sort of view and each sort of thing of Pip's box; a die in view or from above and a flat
 * face of "?" or of dots; the goal; and each tap it plays to a state — a square painted or emptied,
 * a choice, a choice in place of another and one let go, a number written and another in its
 * place, a cube put on; and a look, which the tutor's handle plays. A vector the kind does not take, with no start, or that the panel does not
 * play draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isPlayed(vector)) return found;
  const read = solids.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const add = (thing: string, when: boolean) => {
    if (when) found.add(thing);
  };
  if (scene.rows !== null) {
    found.add(`a building of ${scene.rows.length === 1 ? "one row" : "two rows"}`);
    add("a cube hidden", hiddenOf(scene.rows).length > 0);
  }
  add("a building's caption", scene.label !== null);
  add("a building beside", scene.beside.length > 0);
  add("the arrow", scene.rows !== null && scene.words.arrow !== undefined);
  add("a wall", scene.wall !== null);
  add("the plan", scene.plan);
  add(
    "room for a grid",
    scene.room.some((name) => name !== "plan"),
  );
  add("room for the plan", scene.room.includes("plan") && !scene.plan);
  for (const view of scene.views) {
    const from = view.from === "top" || "top" in view ? "from above" : "from a side";
    if ("paint" in view) found.add(`a grid to paint ${from}`);
    else if ("ask" in view) found.add("a view asked");
    else found.add(view.from === null ? "a view given of no side" : `a view given ${from}`);
  }
  for (const thing of scene.box) {
    if ("shows" in thing) found.add("a picture from a side in the box");
    else if ("top" in thing) found.add("a picture from above in the box");
    else if ("side" in thing) found.add("a side in the box");
    else if ("number" in thing) found.add("a card in the box");
    else
      found.add(
        thing.front === "left" ? "a building front left in the box" : "a building in the box",
      );
  }
  add(
    "four things or more in the box",
    scene.box.length > 3 && !scene.box.every((t) => "number" in t),
  );
  for (const die of scene.dice)
    found.add(die.shows.front === undefined ? "a die from above" : "a die in view");
  for (const face of scene.faces) found.add(face.dots ? "a flat face of dots" : "a flat face of ?");
  if (scene.goal !== null) found.add(`goal ${goalName(scene.goal)}`);
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let filled: Readonly<Record<string, unknown>> = {};
    let painted: Readonly<Record<string, unknown>> = {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const move = step.move;
      if (typeof move.paint === "string") {
        const [, view = "", square = ""] = /^view-(.+)-(\d-\d)$/.exec(move.paint) ?? [];
        const was = painted[view];
        found.add(
          Array.isArray(was) && was.includes(square) ? "a square emptied" : "a square painted",
        );
      }
      if ("choose" in move) {
        if (step.state.chosen === null) found.add("a choice let go");
        else found.add(chosen === null ? "choose" : "choose in place of another");
      }
      if (isObject(move.fill)) {
        found.add(filled[String(move.fill.at)] === undefined ? "fill" : "fill in place of another");
      }
      if ("add" in move) found.add("a cube put on");
      if ("look" in move) found.add("a look");
      chosen = step.state.chosen;
      filled = isObject(step.state.filled) ? step.state.filled : {};
      painted = isObject(step.state.painted) ? step.state.painted : {};
    }
  }
  return found;
}
