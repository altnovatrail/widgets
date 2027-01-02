// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { isStandsSuppose } from "../../kinds/solids/build.js";
import { hiddenOf } from "../../kinds/solids/count.js";
import { isWaySuppose } from "../../kinds/solids/cuboid.js";
import { solids } from "../../kinds/solids/index.js";
import { type State, supposition } from "../../kinds/solids/kind.js";
import { isEdgesSuppose, isPaintSuppose, plainPaint } from "../../kinds/solids/paint.js";
import { isCopiesSuppose } from "../../kinds/solids/pair.js";
import type { Goal } from "../../kinds/solids/scene.js";
import { isDieSuppose } from "../../kinds/solids/track.js";

/** The goals of a tank's numbers and of two blocks', and of the steps a move alone meets. */
const alike: Readonly<Record<string, readonly string[]>> = {
  "of a tank": ["water", "stone", "rises", "depth"],
  "of two blocks": ["cubes", "fits"],
  "of a step": ["wrapped", "built", "sunk", "out", "apart", "laid", "opened"],
  "of the outside": ["surface", "outside"],
  "of a way": ["shortest", "over"],
};

/**
 * What a goal asks, by the member that names it; the goals of dice as one, on a track and in a
 * tower too, since the panel lays them alike, a card chosen, and so the others that it lays alike.
 */
const goalName = (goal: Goal, net: boolean): string => {
  const kin = Object.entries(alike).find(([, names]) => names.some((name) => name in goal));
  if (kin !== undefined) return kin[0];
  const own = ["view", "side", "building", "count", "plan", "complete"];
  const more = [
    "left",
    "missing",
    "lifted",
    "folded",
    "most",
    "net",
    "cube",
    "painted",
    "sawn",
    "square",
    "edge",
    "fewest",
    "layer",
    "best",
    ...(net ? ["opposite"] : []),
  ];
  const name = [...own, ...more].find((k) => k in goal);
  return name === "opposite" ? "opposite on a net" : (name ?? "of dice");
};

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/solids/vectors/`. */
export const SAMPLE: readonly string[] = [
  "cubes-and-dice-long-low-wall.json",
  "cubes-and-dice-two-dice-on-top.json",
  "nets-3-fork.json",
  "nets-3-key-walls.json",
  "nets-3-no-net.json",
  "nets-3-which-cube.json",
  "nets-3-which-shape.json",
  "nets-4-fork-first.json",
  "nets-4-key-rolled.json",
  "nets-4-prints.json",
  "nets-4-tower-faces-that-touch.json",
  "solids-block-cases.json",
  "solids-cubes-key.json",
  "solids-cuboid-best.json",
  "solids-cubes-plan.json",
  "solids-dice-cases.json",
  "solids-lesson-fork.json",
  "solids-lesson-key-from-above.json",
  "solids-plan-given.json",
  "solids-three-rows.json",
  "views-3-box-to-fill.json",
  "views-3-fork.json",
  "views-3-key-lift.json",
  "views-3-most-cubes.json",
  "views-4-block-on-the-grass.json",
  "views-4-key-sawn.json",
  "views-5-fork.json",
  "views-5-key-sawn.json",
  "views-5-key-whole.json",
  "views-5-key-wrapped.json",
  "views-6-fork.json",
  "views-6-key.json",
  "views-6-own-dice.json",
  "views-6-riddle.json",
  "views-building-from-two-sides.json",
  "views-felipe-draws-nells-towers.json",
  "views-front-and-above-cubes.json",
  "volume-5-bricks.json",
  "volume-5-fork.json",
  "volume-5-key-layer.json",
  "volume-5-key-out.json",
  "volume-5-key-sunk.json",
  "volume-5-water-alone.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * What a vector draws and plays, each thing a few words: the building by its rows, a building
 * beside, a caption, the arrow, a cube hidden, a wall, the ground, the plan, the plan given and the
 * room kept; each sort of view and each sort of thing of the row of options; a die in view or from
 * above and a flat face of "?" or of dots; a track, its prints and the row of dice under it; a
 * tower of dice; a block of cubes, its cuts, its glass box, its paint, blue or of a colour the scene
 * names, and that it is to saw; a net and the cube beside it; cubes without paint; a floor to build
 * on; a tank, its stone, two blocks, the first a brick or not, and a closed box, to lay flat or not;
 * the goal; and each tap it plays to a state — a square painted or emptied, a choice, a choice in
 * place of another and one let go, a number written and another in its place, a cube put on, a cut
 * taken or put back, a layer lifted or laid back, a square folded or unfolded, a block sawn apart or
 * put together, a die rolled on or back, a layer laid round or taken off, a cube put on a place or
 * taken off, a stone let down or taken out, a layer of water lifted out or laid back, a block of two
 * apart or together, bricks laid or taken off, each pair of a box's faces laid flat or back and the
 * line over them drawn or taken away; and a look and a supposition, of dots one that a face in sight
 * breaks and one that none does, of cubes tinted, of edges, of a die, of a building, of copies and
 * of a way, which the tutor's handles play. A vector the kind does not take, or with no start, draws
 * nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = solids.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const add = (thing: string, when: boolean) => {
    if (when) found.add(thing);
  };
  // A plan given is drawn in place of the building: its rows draw no building in depth.
  if (scene.rows !== null && !scene.planGiven) {
    found.add(`a building of ${["one row", "two rows", "three rows"][scene.rows.length - 1]}`);
    add("a cube hidden", hiddenOf(scene.rows).length > 0);
  }
  add("a building's caption", scene.label !== null);
  add("a building beside", scene.beside.length > 0);
  add("the arrow", scene.rows !== null && scene.words.arrow !== undefined && !scene.planGiven);
  add("a wall", scene.wall !== null);
  add("the plan", scene.plan);
  add("the plan given", scene.planGiven);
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
    else if ("face" in thing) found.add("a square of the net in the box");
    else if ("net" in thing) found.add("a shape in the box");
    else if ("cube" in thing) found.add("a cube in the box");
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
  if (scene.block !== null) {
    found.add("a block of cubes");
    add("a block's arrow", scene.words.arrow !== undefined);
    add("a cut to take", scene.block.cuts.length > 0);
    add("cubes in a glass box", scene.block.glass);
    add("paint on a block", scene.block.paint.length > 0);
    add("paint of a colour named", scene.block.color !== plainPaint);
    add("a block to saw", scene.block.saw);
    add("cubes without paint", scene.block.bare !== null);
  }
  add("a floor to build on", scene.build !== null);
  if (scene.tank !== null) found.add(scene.tank.after === null ? "a tank" : "a tank and a stone");
  if (scene.pair !== null) found.add(scene.pair.brick ? "a brick and a box" : "two blocks");
  if (scene.cuboid !== null) {
    found.add(scene.cuboid.flat ? "a box to lay flat" : "a box that stands");
  }
  if (scene.track !== null) {
    found.add("a track");
    add("prints on a track", scene.track.prints);
    add("the row of dice under a track", scene.track.log);
  }
  add("a tower of dice", scene.tower !== null);
  if (scene.net !== null) {
    const look = scene.net.squares[0]?.look ?? null;
    const shows = look === null ? "nothing" : "color" in look ? "colours" : "pictures";
    found.add(`a net of ${shows}`);
    add("the cube a net folds into", scene.net.bottom !== null);
  }
  if (scene.goal !== null) found.add(`goal ${goalName(scene.goal, scene.net !== null)}`);
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let filled: Readonly<Record<string, unknown>> = {};
    let painted: Readonly<Record<string, unknown>> = {};
    let square = 1;
    let laid = 0;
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
      const { taken, lifted, folded } = step.state;
      if (typeof move.take === "string" && Array.isArray(taken)) {
        found.add(taken.includes(move.take) ? "a cut taken" : "a cut put back");
      }
      if (typeof move.lift === "number" && Array.isArray(lifted)) {
        found.add(lifted.includes(move.lift) ? "a layer lifted" : "a layer laid back");
      }
      if (typeof move.fold === "string" && Array.isArray(folded)) {
        found.add(folded.includes(move.fold) ? "a square folded" : "a square unfolded");
      }
      if ("saw" in move) {
        found.add(step.state.sawn === true ? "a block sawn apart" : "a block put together");
      }
      if (typeof move.roll === "number") {
        found.add(move.roll > square ? "a die rolled on" : "a die rolled back");
        square = move.roll;
      }
      const { wrapped, sunk, out, apart, shown, way } = step.state;
      if ("flat" in move) {
        found.add(shown === move.flat ? `${move.flat} laid flat` : "faces laid back");
      }
      if ("way" in move) found.add(way === true ? "the line drawn" : "the line taken away");
      if ("wrap" in move) found.add(wrapped === true ? "a layer laid round" : "a layer taken off");
      if ("put" in move) found.add("a cube put on a place");
      if ("remove" in move) found.add("a cube taken off a place");
      if ("sink" in move) found.add(sunk === true ? "a stone let down" : "a stone taken out");
      if ("layer" in move) found.add(out === true ? "water lifted out" : "water laid back");
      if ("apart" in move && Array.isArray(apart)) {
        found.add(apart.includes(move.apart) ? "a block taken apart" : "a block of two together");
      }
      if (typeof move.lay === "number") {
        found.add(move.lay > laid ? "bricks laid" : "bricks taken off");
        laid = move.lay;
      }
      if ("look" in move) found.add("a look");
      if (isEdgesSuppose(move.suppose)) found.add("edges tinted by a supposition");
      else if (isCopiesSuppose(move.suppose)) found.add("copies supposed");
      else if (isWaySuppose(move.suppose)) {
        const { along } = move.suppose;
        found.add(along.includes("-") ? "a pair supposed" : "a way supposed on the box");
      } else if (isObject(move.suppose) && isStandsSuppose(move.suppose)) {
        found.add("a building supposed");
      } else if (isPaintSuppose(move.suppose)) found.add("cubes tinted by a supposition");
      else if (isDieSuppose(move.suppose)) found.add("a die supposed");
      else if ("suppose" in move) {
        const broken = supposition(scene, step.state as State)?.breaks.length ?? 0;
        found.add(broken > 0 ? "a supposition broken" : "a supposition");
      }
      chosen = step.state.chosen;
      filled = isObject(step.state.filled) ? step.state.filled : {};
      painted = isObject(step.state.painted) ? step.state.painted : {};
    }
  }
  return found;
}
