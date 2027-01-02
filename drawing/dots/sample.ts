// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the taps it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { dots } from "../../kinds/dots/index.js";
import type { Scene } from "../../kinds/dots/kind.js";
import type { Rounds } from "../../kinds/dots/rounds.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/dots/vectors/`. */
export const SAMPLE: readonly string[] = [
  "angles-6-fork.json",
  "angles-6-key-led.json",
  "angles-6-letters-filled.json",
  "area-3-corners.json",
  "area-3-fork.json",
  "area-3-key-pairs.json",
  "area-4-floor-in-an-l.json",
  "area-4-fork.json",
  "area-5-fork.json",
  "area-5-key.json",
  "area-5-shark-fin.json",
  "area-5-yellow-scarf.json",
  "area-6-key-parallel.json",
  "area-6-key-slide.json",
  "area-ratios-6-both-sides.json",
  "area-ratios-6-fork-line.json",
  "area-ratios-6-fork.json",
  "area-ratios-6-key-pass.json",
  "circles-6-fork.json",
  "circles-6-key-first.json",
  "circles-6-moons.json",
  "circles-6-riddle-compare.json",
  "dots-bands-cases.json",
  "dots-cases.json",
  "dots-halves-odd-open.json",
  "dots-halves-one.json",
  "dots-halves-piece.json",
  "dots-loose-lines.json",
  "dots-paper-corners.json",
  "dots-plane-key.json",
  "dots-rectangles-window.json",
  "dots-slide-difference.json",
  "dots-slide-three.json",
  "figure-counting-dot-paper-triangles.json",
  "isosceles-6-fork.json",
  "isosceles-6-key-carry.json",
  "isosceles-6-key-sides.json",
  "isosceles-6-rectangle.json",
  "isosceles-6-tip.json",
  "isosceles-6-zigzag.json",
  "lengths-2-box-rectangle.json",
  "lengths-2-key-round.json",
  "lengths-3-fork.json",
  "lengths-3-run.json",
  "lengths-4-key.json",
  "lengths-4-run-round-four-courts.json",
  "lengths-5-fork.json",
  "lengths-5-key.json",
  "lengths-5-back-to-round.json",
  "lengths-5-key-part.json",
  "lengths-5-side-beside-numbers.json",
  "lengths-5-two-panes.json",
  "matchsticks-3-fork.json",
  "matchsticks-4-key.json",
  "matchsticks-lesson-fork.json",
  "matchsticks-lesson-key-notebook.json",
  "paths-4-box.json",
  "paths-4-fork-look.json",
  "paths-4-fork.json",
  "paths-4-red-beads-on-straws.json",
  "paths-5-fork.json",
  "paths-5-key.json",
  "paths-5-one-asked.json",
  "wheels-6-fork.json",
  "wheels-6-key-small.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** Whether a stick moved goes to another symbol of its text than it lay in. */
const toAnother = ({ from, to }: Readonly<Record<string, unknown>>): boolean =>
  String(from).split(":")[0] !== String(to).split(":")[0];

/**
 * What a vector draws and plays, each thing a few words: a drawing of lines, a sheet of squared
 * paper, a lattice of bands by its look or a lattice of sticks, with its empty places and the
 * tally, a point on no piece's outline — a line that bounds nothing ends there —, the row of
 * options and the line of copies, a text of digits, its signs and a box of sums, a plane figure,
 * its ticks and a side it asks, a side inside it, sides said to be equal and a length of several,
 * one drawn to scale, a part of it, the way round that, a rectangle inside it, a path and its
 * squares, a figure to draw in one stroke, figures on squared paper, their letters and a side of another slope, a sheet cut apart and its length left blank, a triangle
 * in its rectangle, one or two, a figure's colour and a height drawn from the start, a ring of
 * points and a number of it asked, points with angles marked and what is told of them, a picture of
 * areas by lengths or by shares and what it draws beyond its lines, a figure with half circles or a
 * line of them and what stands by it, the numbers said of sides beside those that answer; the goal
 * by its shape or its length; and each move it plays to a state — a piece shaded and one let go, a
 * copy kept and one let go, a band checked by a tap, one let go and several checked at once, a
 * stick laid on a lattice and one on a text, a stick of a text moved within its symbol and to
 * another, two halves of squares joined, the pencil set down and a line drawn, an option's reading
 * laid by its form and one let go, a side walked, a length written and one let go, steps pushed out
 * and brought back, a sheet's parts drawn apart and put together, a height drawn and taken away, a
 * top slid, two points joined and parted, a side led on, an angle carried and taken back, a side
 * ticked and its tick let go, a number written on an angle and one let go, an area passed on, a
 * bulge moved and taken back, a dividing point moved, a half circle's length written and one let
 * go, a choice, a choice in place of another and one let go. A vector the kind does not take, or
 * with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = dots.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const given = isObject(vector.scene) ? vector.scene : {};
  if (scene.lattice !== null) found.add(`a lattice of ${scene.lattice.look}`);
  else if (scene.sticks !== null) found.add("a lattice of sticks");
  else if (scene.digits !== null) found.add("a text of digits");
  else if (scene.plane !== null) found.add("a plane figure");
  else if (scene.squares !== null) found.add("a figure on squared paper");
  else if (scene.stroke) found.add("a figure to draw in one stroke");
  else if (scene.sheet !== null) found.add("a sheet cut apart");
  else if (scene.triangle !== null) found.add("a triangle in its rectangle");
  else if (scene.ring !== null) found.add("a ring of points");
  else if (scene.angles !== null) found.add("a picture of angles");
  else if (scene.regions !== null) {
    found.add(`a picture of areas by ${scene.regions.shares === null ? "lengths" : "shares"}`);
  } else if (scene.rounds !== null) found.add(roundsLook(scene.rounds));
  else found.add(given.paper === undefined ? "a drawing of lines" : "a sheet of squared paper");
  if ((scene.sticks?.empty.length ?? 0) > 0) found.add("empty places");
  if (scene.tally) found.add("the tally");
  if (scene.digits?.symbols.some((symbol) => symbol.number === null)) found.add("a sign");
  if (scene.sums.length > 0) found.add("a box of sums");
  if (scene.plane?.sides.some((side) => side.ticks > 0)) found.add("ticks");
  if (scene.plane?.asked !== null && scene.plane !== null) found.add("a side asked");
  if ((scene.plane?.inner.length ?? 0) > 0) found.add("a side inside");
  if (scene.plane?.equal) found.add("sides said to be equal");
  if ((scene.plane?.runs.length ?? 0) > 0) found.add("a run of sides");
  if (scene.plane?.scaled) found.add("a figure drawn to scale");
  if (scene.plane?.part) found.add("a part");
  if (scene.plane?.told) found.add("a part's way round");
  if ((scene.plane?.inside.length ?? 0) > 0) found.add("a rectangle inside");
  if ((scene.plane?.path ?? null) !== null) found.add("a path");
  if (scene.plane?.grid) found.add("squares on a figure");
  if (scene.squares?.figures.some((figure) => figure.rest.length > 0)) found.add("another slope");
  if (scene.squares?.figures.some((figure) => figure.label !== null)) found.add("a letter");
  if ((scene.sheet?.blank.length ?? 0) > 0) found.add("a length left blank");
  if ((scene.sheet?.colors ?? null) !== null) found.add("parts of their colours");
  const colour = scene.triangle?.color ?? scene.squares?.figures[0]?.color ?? null;
  if (colour !== null) found.add(colour === "gray" ? "a figure of gray" : "a figure of its colour");
  if (scene.triangle?.dashed) found.add("a height drawn from the start");
  if ((scene.triangle?.tops.length ?? 0) > 1) found.add("two triangles");
  if (scene.ring?.wants.includes(null)) found.add("a point's number asked");
  for (const thing of [...anglesDrawn(scene), ...regionsDrawn(scene), ...roundsDrawn(scene)])
    found.add(thing);
  if (scene.sideNumbers !== null) found.add("numbers of sides beside answers");
  const bounding = new Set(scene.drawing.pieces.flatMap((piece) => piece.outline));
  if (!scene.stroke && scene.drawing.points.some((point) => !bounding.has(point.name))) {
    found.add("a point on no piece's outline");
  }
  if (scene.box.length > 0 || scene.sums.length > 0) found.add("Options");
  if (scene.plays.has("keep")) found.add("the line of copies");
  if (scene.goal?.of !== undefined) found.add(`goal count of ${scene.goal.of}`);
  if (scene.goal !== null && "perimeter" in scene.goal) found.add("goal perimeter");
  if (scene.goal !== null && "sideLength" in scene.goal) found.add("goal side-length");
  if (scene.goal !== null && "round" in scene.goal) found.add("goal round");
  if (scene.goal !== null && "rectangle" in scene.goal) found.add("goal rectangle");
  if (scene.goal !== null && "area" in scene.goal) found.add("goal area");
  if (scene.goal !== null && "pairs" in scene.goal) found.add("goal pairs");
  if (scene.goal !== null && "stroke" in scene.goal) found.add(`goal ${scene.goal.stroke}`);
  if (scene.goal !== null && "shorts" in scene.goal) found.add("goal shorts");
  if (scene.goal !== null && "planeArea" in scene.goal) found.add("goal area by lengths");
  if (scene.goal !== null && "triangle" in scene.goal) found.add("goal area of a triangle");
  if (scene.goal !== null && "sheet" in scene.goal) {
    const { sheet } = scene.goal;
    if ("cut" in sheet) found.add("goal cut");
    else if ("whole" in sheet) found.add("goal whole");
    else found.add(sheet.perimeters.of === null ? "goal perimeters" : "goal perimeters of a part");
  }
  if (scene.goal !== null && "ring" in scene.goal) {
    found.add(typeof scene.goal.ring === "string" ? `goal ${scene.goal.ring}` : "goal wanted");
  }
  if (scene.goal !== null && "moveTwo" in scene.goal) found.add("goal move-two");
  if (scene.goal !== null && "angles" in scene.goal) {
    const [name] = Object.keys(scene.goal.angles);
    found.add(`goal ${name} of angles`);
  }
  if (scene.goal !== null && "regions" in scene.goal) {
    const [name] = Object.keys(scene.goal.regions);
    found.add(`goal ${name} of areas`);
  }
  if (scene.goal !== null && "rounds" in scene.goal) {
    const [name] = Object.keys(scene.goal.rounds);
    found.add(`goal ${name} of half circles`);
  }
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(vector.start) ? vector.start : {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const { move, state } = step;
      const picked = Array.isArray(state.picked) ? state.picked : [];
      if ("pick" in move) found.add(picked.includes(move.pick) ? "pick" : "a pick let go");
      if ("keep" in move) found.add("keep");
      if ("drop" in move) found.add("drop");
      if ("lay" in move) found.add(scene.digits === null ? "lay" : "a stick laid on a text");
      if (isObject(move.move)) found.add(toAnother(move.move) ? "move to another symbol" : "move");
      if ("join" in move) found.add("join");
      if ("draw" in move)
        found.add(before.pencil === null ? "the pencil set down" : "a line drawn");
      if (isObject(move.suppose)) {
        const [form] = Object.keys(move.suppose);
        found.add(state.supposed === null ? "a reading let go" : `a reading by ${form}`);
      }
      if ("walk" in move) found.add("walk");
      if ("apart" in move) found.add(state.apart === true ? "apart" : "put together");
      if ("height" in move) found.add(state.height === true ? "height" : "a height taken away");
      if ("slide" in move) found.add(scene.regions === null ? "slide" : "a tip slid");
      if ("pass" in move) found.add("an area passed on");
      if ("fit" in move) found.add("a bulge in its hollow");
      if ("back" in move) found.add("a bulge taken back");
      if ("shift" in move) found.add("a dividing point moved");
      if ("link" in move) {
        const count = (links: unknown) => (Array.isArray(links) ? links.length : 0);
        const on = scene.regions === null ? "" : " on a picture of areas";
        found.add(`${count(state.links) < count(before.links) ? "a line parted" : "link"}${on}`);
      }
      const gone = (name: string) => {
        const [now, was] = [state[name], before[name]];
        return Array.isArray(now) && Array.isArray(was) && now.length < was.length;
      };
      if ("prolong" in move) found.add("a side led on");
      if ("carry" in move) found.add(gone("carried") ? "an angle taken back" : "an angle carried");
      if ("tick" in move) found.add(gone("ticked") ? "a tick let go" : "a side ticked");
      if ("arc" in move) found.add(gone("arcs") ? "a length in π let go" : "a length in π");
      if (isObject(move.fill)) {
        const filled = Array.isArray(state.filled) ? state.filled : [];
        const written = filled.includes(move.fill.degrees);
        found.add(written ? "a number on an angle" : "an angle's number let go");
      }
      if (isObject(move.write)) {
        const written = Array.isArray(state.written) ? state.written : [];
        const side = typeof move.write.side === "number" ? move.write.side : 0;
        found.add(written[side - 1] === move.write.length ? "write" : "a length let go");
      }
      if (isObject(move.measure)) {
        const measured = Array.isArray(state.measured) ? state.measured : [];
        const was = Array.isArray(before.measured) ? before.measured : [];
        const said = measured.filter((shorts) => shorts !== null).length;
        const last = was.filter((shorts) => shorts !== null).length;
        found.add(said < last ? "a side's number let go" : "measure");
      }
      if (typeof move.push === "string") {
        const pushed = Array.isArray(state.pushed) ? state.pushed : [];
        found.add(pushed.includes(move.push) ? "push" : "a push brought back");
      }
      if (Array.isArray(move.check)) {
        const checked = Array.isArray(state.checked) ? state.checked : [];
        if (checked.length === 0) found.add("a check let go");
        else found.add(move.check.length === 1 ? "a check by a tap" : "a check of several bands");
      }
      if ("choose" in move) {
        if (state.chosen === null) found.add("a choice let go");
        else found.add((before.chosen ?? null) === null ? "choose" : "choose in place of another");
      }
      before = state;
    }
  }
  return found;
}

/** What the picture of angles draws beyond its points, its lines and the arcs of its angles. */
function anglesDrawn({ angles }: Scene): string[] {
  if (angles === null) return [];
  const drawn: [string, boolean][] = [
    ["a stretch ahead", angles.ahead.length > 0],
    ["a square corner", angles.corners.some((one) => one.degrees === 90)],
    ["a letter on an angle", angles.corners.some((one) => one.letter !== null)],
    ["angles alike", angles.alike.length > 0],
    ["equal sides ticked", angles.equal.length > 0],
    ["parallel lines", angles.parallel.length > 0],
    ["a regular figure", angles.regular.length > 0],
    ["a length beside a side", angles.lengths.length > 0],
  ];
  return drawn.flatMap(([thing, has]) => (has ? [thing] : []));
}

/** What the picture of areas draws beyond its points, its lines and the numbers of its areas. */
function regionsDrawn({ regions }: Scene): string[] {
  if (regions === null) return [];
  const { slide, divided, lengths } = regions;
  const drawn: [string, boolean][] = [
    ["a triangle with its tip", (slide?.triangle ?? null) !== null],
    ["a tip's letter", (slide?.triangle?.name ?? null) !== null],
    ["several tips", (slide?.triangle?.tips.length ?? 0) > 1],
    ["a height of areas", (slide?.heights.length ?? 0) > 0],
    ["a length of areas", lengths.length > 0],
    ["equal parts of a line", divided.length > 0],
  ];
  return drawn.flatMap(([thing, has]) => (has ? [thing] : []));
}

const roundsLook = (rounds: Rounds): string => {
  if (rounds.of === "halves") return "a line with half circles";
  return rounds.sheet === null
    ? "the moons of a triangle"
    : "a figure with half circles on squared paper";
};

/** What a line with half circles draws beyond its half circles and the lengths of its pieces. */
function roundsDrawn({ rounds }: Scene): string[] {
  if (rounds?.of !== "halves") return [];
  const { dots: points, told, sum } = rounds;
  const both = (points.above?.length ?? 0) > 0 && (points.below?.length ?? 0) > 0;
  const drawn: [string, boolean][] = [
    ["a length in π told", told.length > 0],
    ["ways straightened", sum],
    ["dividing points on both sides", both],
    ["the line's length on a run of its own", points.above === null || points.below === null],
  ];
  return drawn.flatMap(([thing, has]) => (has ? [thing] : []));
}
