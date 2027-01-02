// What the learner's touch and keys mean on the panel of solids: a tap that starts and ends on the
// same target is a tap there. A tap on a square of a grid to paint paints it, or empties it; on a
// place of a wall puts a cube on its tower; on a cut of a block takes it out, and on the hole it
// left puts it back; on another cube of a layer that lifts lifts the layer, or lays it back; on a
// square of a net folds it, or unfolds it; on a button saws a painted block apart or puts it
// together, lays the layer of paint round the cubes without it or takes it off, rolls the die on
// or back, lets a tank's stone down, lifts a layer of its water out, or lays a layer of bricks or
// takes one off; on a place of the floor a learner builds on puts a cube there, or takes one off
// while the button for it is pressed; on one of two blocks takes it apart, or puts it together; on a
// pair of a box's faces lays them flat, or back; on a square of the plan's ground chooses it, and on
// the square chosen lets it go; on a thing among the options, with a square of the plan chosen,
// writes the card's number there, the move fill, where a tower may be that high, and else plays
// nothing and says so; with none chosen, it chooses the thing, the move choose, but where the goal
// is the plan, whose cards are written and never chosen, it says to tap a square first. A tower, a
// cube, a view given or asked, a square off the ground, a die and a flat face take no tap: they are
// the pen's to mark. A look and a supposition are no tap. The arrows move a cursor along the targets,
// in order, and Enter or Space taps there. Where the panel lays the plan, keeps its room or lays a
// wall, why a tap wrote nothing stands on a line under it, and so does why a square does not fold
// and why a place takes no cube or gives none.
// Nothing here names the DOM.
import { offPart } from "../../kinds/solids/build.js";
import type { Move, State } from "../../kinds/solids/kind.js";
import { planMost, type Scene } from "../../kinds/solids/scene.js";
import type { Box, Point } from "../frame.js";
import { inAimed, tappedOn } from "../panel.js";
import { type BlockNow, layBlock } from "./block.js";
import { laySite, standing } from "./build.js";
import { buttonMove, type Pressed } from "./buttons.js";
import { layCuboid } from "./cuboid.js";
import { type Layout, PANEL } from "./layout.js";
import { layPair } from "./pair.js";
import type { Said } from "./text.js";

/**
 * What a tap lands on, by its part; where the part is drawn in depth, on its faces in sight alone,
 * since its box takes in its neighbours'.
 */
export type Target = {
  readonly id: string;
  readonly box: Box;
  readonly faces?: readonly (readonly Point[])[];
  /** The faces of the targets drawn beside it, which take their own touches. */
  readonly beside?: readonly (readonly Point[])[];
} & (
  | { readonly take: string }
  | { readonly lift: number }
  | { readonly fold: string }
  | { readonly saw: true }
  | { readonly roll: number }
  | { readonly press: Move }
  | { readonly place: string }
  | { readonly off: true }
  | { readonly paint: true }
  | { readonly square: string }
  | { readonly tower: string }
  | { readonly thing: string; readonly number: number | null }
);

/** The side of the least target a finger takes, in CSS px. */
const LEAST = 24;

/** A box grown about its middle to the least target where it is smaller. */
function grown({ x, y, width, height }: Box): Box {
  const across = Math.max(0, LEAST - width) / 2;
  const up = Math.max(0, LEAST - height) / 2;
  return { x: x - across, y: y - up, width: width + 2 * across, height: height + 2 * up };
}

/** Whether a point lies in a polygon: a ray from it to the right crosses its sides an odd number of times. */
const inside = (points: readonly Point[], p: Point): boolean =>
  points.reduce((within, a, i) => {
    const b = points[(i + 1) % points.length] as Point;
    const crosses =
      a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x);
    return crosses ? !within : within;
  }, false);

const boxed = (points: readonly Point[]): Box => {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};

/** Whether a face smaller than a finger takes a touch near it. */
function near(face: readonly Point[], p: Point): boolean {
  const box = boxed(face);
  const small = box.width < LEAST || box.height < LEAST;
  return small && inAimed({ id: "", box: grown(box) }, p);
}

/**
 * Whether a point of the panel lies on a target: within its box; or, drawn in depth, on its faces
 * in sight, or near a small one where no other target's face lies under the finger.
 */
export function holds(target: Target, p: Point): boolean {
  if (target.faces === undefined) return inAimed(target, p);
  if (target.faces.some((face) => inside(face, p))) return true;
  const other = target.beside?.some((face) => inside(face, p)) ?? false;
  return !other && target.faces.some((face) => near(face, p));
}

/** Nothing taken and nothing lifted, as a block starts. */
const START: BlockNow = { taken: [], lifted: [] };

/** The cuts of a block, then its layers that lift, where the state shows them. */
function blockTargets(l: Layout, now: BlockNow): Target[] {
  const frame = l.block;
  if (frame === null) return [];
  const laid = layBlock(frame.block, now, frame.options, frame.at);
  const { lifts } = frame.block;
  const own = [
    ...laid.cuts.map(({ id, box, faces, cut }) => ({ id, box: grown(box), faces, take: cut })),
    ...laid.layers.flatMap(({ id, box, faces, level }) =>
      lifts.includes(level) ? [{ id, box: grown(box), faces, lift: level }] : [],
    ),
  ];
  return own.map((t) => ({ ...t, beside: own.flatMap((o) => (o === t ? [] : o.faces)) }));
}

/**
 * The places of the floor a learner builds on, the two blocks where they come apart, and the pairs
 * of a box's faces a step does not hide.
 */
function modeTargets(scene: Scene, l: Layout): Target[] {
  const { build, pair, cuboid } = scene;
  const s = l.sizes;
  // Neither moves with the state, so they are read off the scene as it starts, the words aside.
  if (build !== null && l.site !== null) {
    const { places } = laySite(build, standing(scene, {}), s, PANEL[l.device].gap, l.site.at, "en");
    return places.map(({ id, box }) => ({ id, box, place: id }));
  }
  if (pair !== null && !pair.brick && l.pair !== null) {
    const { solids } = layPair(pair, {}, s, l.pair.width, l.pair.at, "en");
    return solids.map(({ id, box, name }) => ({ id, box, press: { apart: name } }));
  }
  if (cuboid !== null && l.cuboid !== null) {
    const { pairs } = layCuboid(cuboid, {}, s, l.cuboid.width, l.cuboid.at, "en", l.cuboid);
    return pairs.map(({ id, box, laying }) => ({ id, box, press: { flat: laying } }));
  }
  return [];
}

/**
 * What a tap may land on, in the keys' order: the squares of each grid to paint, in its view's
 * order; the squares of the plan's ground; the places of a wall; the cuts of a block and its layers
 * that lift, where the state shows them; the squares of a net a learner folds; the places of the
 * floor a learner builds on, two blocks that come apart, or the pairs of a box's faces; the buttons
 * that make a move now; the things among the options shown.
 */
export function targets(
  scene: Scene,
  l: Layout,
  state?: Partial<Pick<State, "taken" | "lifted">> & Pressed,
): readonly Target[] {
  const out: Target[] = [];
  for (const v of l.views) {
    if (!("paint" in v.view)) continue;
    for (const q of v.laid.squares) out.push({ id: q.id, box: q.box, paint: true });
  }
  for (const q of l.plan?.squares ?? []) {
    if (q.ground) out.push({ id: q.id, box: q.box, square: q.square });
  }
  for (const place of l.wall?.laid.places ?? []) {
    out.push({ id: place.id, box: place.box, tower: place.id });
  }
  out.push(...blockTargets(l, { ...START, ...state }));
  if (l.net !== null && l.net.fold !== null) {
    for (const { id, box, square } of l.net.laid.squares) out.push({ id, box, fold: square.id });
  }
  out.push(...modeTargets(scene, l));
  for (const { id, box } of l.buttons) {
    const move = id === offPart ? null : buttonMove(scene, state ?? {}, id);
    if (id === offPart) out.push({ id, box, off: true });
    else if (move !== null) {
      out.push("saw" in move || "roll" in move ? { id, box, ...move } : { id, box, press: move });
    }
  }
  // A thing a lesson's step hides is not laid, and takes no tap.
  for (const t of l.box?.things ?? []) {
    const thing = scene.box.find((b) => b.id === t.thing);
    const number = thing !== undefined && "number" in thing ? thing.number : null;
    out.push({ id: t.id, box: t.box, thing: t.thing, number });
  }
  return out;
}

/**
 * What a tap does: the move it plays, if any, the square of the plan left chosen after it, and,
 * where the tap plays nothing, what the panel says — that a square is chosen, that no tower is as
 * high as the card, that the thing is no card of a tower's height, that a square of the plan
 * comes first, or that a tap on a place now takes a cube off.
 */
export interface Tap {
  readonly move?: Move;
  readonly square: string | null;
  readonly said?: Said;
  /** The most a square of the plan may be written, which the words of a card refused name. */
  readonly most?: number;
}

/**
 * What a tap on a target does, with a square of the plan chosen, by its tower's part, or none; the
 * button that has a tap take a cube off stands for a square while it is pressed, and stays so.
 */
export function tapOn(scene: Scene, target: Target, square: string | null): Tap {
  if ("paint" in target) return { move: { paint: target.id }, square: null };
  if ("tower" in target) return { move: { add: target.tower }, square: null };
  if ("take" in target) return { move: { take: target.take }, square: null };
  if ("lift" in target) return { move: { lift: target.lift }, square: null };
  if ("fold" in target) return { move: { fold: target.fold }, square: null };
  if ("saw" in target) return { move: { saw: true }, square: null };
  if ("roll" in target) return { move: { roll: target.roll }, square: null };
  if ("press" in target) return { move: target.press, square: null };
  if ("off" in target) {
    return square === offPart ? { square: null } : { square: offPart, said: "off" };
  }
  if ("place" in target) {
    const off = square === offPart;
    return { move: off ? { remove: target.place } : { put: target.place }, square };
  }
  if ("square" in target) {
    return target.square === square ? { square: null } : { square: target.square, said: "picked" };
  }
  const n = target.number;
  if (square !== null && square !== offPart) {
    // A thing that is no card of a number, or of 0, is no tower's height either.
    const most = planMost(scene);
    if (n === null || n < 1) return { square, said: "card", most };
    if (n > most) return { square, said: "height", most };
    return { move: { fill: { at: square, number: n } }, square: null };
  }
  if (scene.goal !== null && "plan" in scene.goal) return { square: null, said: "first" };
  return { move: { choose: target.thing }, square };
}

/** The tap of a touch pressed at one point of the panel and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: Layout,
  from: Point,
  to: Point,
  square: string | null,
  state?: Partial<Pick<State, "taken" | "lifted">> & Pressed,
): Tap | undefined {
  const target = tappedOn(targets(scene, l, state), from, to, holds);
  return target === undefined ? undefined : tapOn(scene, target, square);
}

/**
 * Whether the panel keeps a line under it for why a tap wrote nothing: where it lays the plan or
 * keeps its room, so the plan's scene and the scene before it are alike in height, and where a
 * wall's tower may be full, a square of a net may not fold yet, or a place takes no cube more.
 */
export const refusesTap = (scene: Scene): boolean =>
  scene.plan ||
  scene.room.includes("plan") ||
  scene.wall !== null ||
  scene.build !== null ||
  (scene.net !== null && scene.net.bottom !== null);

/** Whether what a tap said is why it wrote nothing: the rules' refusal, or the panel's own. */
export const tapRefused = (tap: Tap, refused: string | null): boolean =>
  refused !== null || tap.said === "height" || tap.said === "card" || tap.said === "first";
