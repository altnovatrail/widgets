// The kind solids: a building of cubes and its views. A learner paints the squares of a view's grid
// the scene gives to paint, a tap a square at a time, and chooses a thing among the options by a
// tap; where the scene names a view to lay the eye's view beside, the move look turns the building
// to a side; where it lays the plan, a learner writes a card's number on a square of the ground,
// and where its goal is a wall, puts a cube on a tower of the row; where it lays dice and names the
// supposition, the move suppose lays dots on a flat face, which no tap makes and the fork's options
// play, the next move clearing it; where it lays a block of cubes, a learner takes a cut the scene
// names out of it, or puts it back, lifts a layer off the one below, and saws a painted one apart
// into its cubes or puts it together; where it lays a net on its bottom, folds a square whose
// neighbour stands already; and where it lays a track, rolls the die to the next square or back to
// the one before; where only the cubes without paint are told, puts a layer of cubes round them;
// where views are told and nothing stands, puts cubes on the squares and takes them off; where a
// tank is laid, lets a solid down into the water and up again, and draws the water it moved as a
// layer; where two blocks are, takes one apart into cubes and lays copies of the first in the
// second; and where a closed box is, lays two of its faces flat and has the straight line between
// its two corners drawn over them. A goal asks which picture shows the building from a side or from
// above, which side a view is seen from, which building gives every view, how many cubes there are
// or how many make the row a wall, how many are left of a block or missing to the full box, the most
// two views allow, the dots across from a face, in sight or out of it, or a net's square across from
// another, the shape that folds into a cube or the cube a net makes, how many cubes have so many
// painted faces, what a rolling die shows on a square or leaves on them all, or a tower's lying
// faces, read off the scene with no search, or the plan filled; a state meets it where the thing
// that answers is chosen, or, for a picture, where a grid of that side is painted as the view shows,
// for a wall where the cubes added make it, for the plan where each square holds its tower's height,
// and for layers lifted or squares folded where those alone are, for a block sawn apart where it is
// and for a square of a track where the die stands on it, whatever is chosen. The state graph is
// every way of painting the grids, filling the plan, adding cubes, supposing dots, taking cuts,
// lifting layers, sawing, folding squares and rolling, with the thing chosen and, where the scene
// names a view to look at, the eye — five times the states, which is why a scene looks only where it
// names one —, which the search core still lays and holds within the kind's limits, so that a hint
// leads to the answer from wherever the learner is. A grid larger than the lesson's of nine squares,
// where every painting of the scene's grids beside the box passes the limit, is no grid of every
// painting: the graph paints it toward the goal's view alone, a square at a time in the order of a
// state's list, and the goal is met on the state as on any grid, so a grid of three columns by five
// squares keeps the graph small, a learner's painting in another order lying outside it.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { building, isStands, isStandsSuppose, type StandsSupposed, standsMeets } from "./build.js";
import { addsOf, floorOf, towersOf } from "./count.js";
import {
  detours,
  isLaying,
  isWaySuppose,
  type Laying,
  layingPart,
  shortestOver,
  squaresOver,
  unfolding,
  type WaySupposed,
} from "./cuboid.js";
import { breaksOf, facePart, maxDots } from "./dice.js";
import { type Mode, refuse } from "./mode.js";
import { foldedNext, foldRefusal, isFolded } from "./net.js";
import {
  type EdgesSupposed,
  isEdgesSuppose,
  isPaintSuppose,
  type PaintSupposed,
  paintSupposed,
} from "./paint.js";
import { type CopiesSupposed, fitOf, isCopiesSuppose, type PairName, pairing } from "./pair.js";
import { boxPart, cardsOf, planMost, readScene, type Scene, type Side, sides } from "./scene.js";
import { tanking } from "./tank.js";
import { type DieSupposed, dieOn, isDieSuppose, turnedTo } from "./track.js";
import { bySquare, gridOf, type Rows, ringOf, sideView, squareName, squaresOf } from "./views.js";
import { wrapping } from "./wrap.js";

export type { Scene } from "./scene.js";

/**
 * The squares painted on each grid to paint, by its view's ID; the thing chosen; the eye; on a
 * scene that lays the plan, the number written on each square of the ground; on a scene whose goal
 * is a wall, the cubes added to each tower.
 */
export type State = {
  readonly painted: { readonly [view: string]: readonly string[] };
  readonly chosen: string | null;
  /**
   * The side the building is looked at from, its view laid beside the scene's; null before any
   * look, the building drawn from the front and no view laid.
   */
  readonly eye: Side | null;
  /** The squares written on, by their towers' parts, in the order of the floor. */
  readonly filled?: { readonly [square: string]: number };
  /** The towers a cube was put on, by their parts, in the order of the wall's places. */
  readonly added?: { readonly [tower: string]: number };
  /** On a scene that names the supposition, what is supposed, or null. */
  readonly supposed?: AnySupposed | null;
  /** On a block that names cuts, those taken out, by their IDs, in the order of the scene. */
  readonly taken?: readonly string[];
  /** On a block whose layers lift, the levels lifted off the one below, from the table up. */
  readonly lifted?: readonly number[];
  /** On a net laid on its bottom, the squares folded, by their faces' IDs, in reading order. */
  readonly folded?: readonly string[];
  /** On a block a learner saws, whether it is sawn apart. */
  readonly sawn?: boolean;
  /** On a scene with a track, the square the die stands on, by its number from 1. */
  readonly square?: number;
  /** On a block told by its cubes without paint, whether the painted layer is laid round them. */
  readonly wrapped?: boolean;
  /** On a scene that has a learner build, how many cubes stand on each place, rows from the back. */
  readonly stands?: Rows;
  /** On a tank with a stone, whether it is let down; on any tank, whether a layer is lifted out. */
  readonly sunk?: boolean;
  readonly out?: boolean;
  /** On two blocks, those taken apart into their layers; or how many layers of bricks are laid. */
  readonly apart?: readonly PairName[];
  readonly laid?: number;
  /**
   * On a box whose faces a learner lays flat: the pairs laid flat so far, the one in sight, and
   * whether the straight line over them is drawn.
   */
  readonly opened?: readonly Laying[];
  readonly shown?: Laying | null;
  readonly way?: boolean;
};

/** Dots supposed on a flat face of "?", by the face's ID. */
export type Supposed = {
  readonly face: string;
  readonly dots: number;
};

/**
 * What a supposition lays, each on a scene of its own: dots on a flat face, a tint on the cubes of
 * a painted block with so many painted faces or along its edges, the die standing otherwise on the
 * next square, another building in place of the one a learner builds, so many of the first of
 * two blocks in the second, or a way over a box.
 */
export type AnySupposed =
  | Supposed
  | PaintSupposed
  | EdgesSupposed
  | DieSupposed
  | StandsSupposed
  | CopiesSupposed
  | WaySupposed;

/** The square of the track the die stands on: the first at the start and with no track. */
export const squareOf = (state: State): number => state.square ?? 1;

/**
 * A tap on a square of a grid to paint, by the square's part, or on a thing among the options; the
 * eye put at a side, which no tap of a learner makes; a card's number written on a square of the
 * plan, a tap on the square and then on the card; a cube put on a tower of a wall; a supposition,
 * which no tap of a learner makes; a cut taken out of a block or put back, by its ID; a layer
 * lifted off the one below or laid back, by its level; a square of a net folded from its neighbour,
 * or unfolded with those that hang from it, by its face's ID; a painted block sawn apart, or put
 * together again; the die rolled to a square next to its own on the track; the painted layer laid
 * round the cubes without paint, or taken off; a cube put on a place of the floor, or taken off it,
 * by the place's part; a tank's stone let down or taken out, and a layer of its water lifted out or
 * laid back; one of two blocks taken apart, or put together; bricks laid up to so many layers,
 * one more or one less than lie there; or two faces of a box laid flat, those in sight laid back,
 * and the straight line over them drawn or taken away.
 */
export type Move =
  | { readonly paint: string }
  | { readonly choose: string }
  | { readonly look: Side }
  | { readonly fill: { readonly at: string; readonly number: number } }
  | { readonly add: string }
  | { readonly suppose: AnySupposed }
  | { readonly take: string }
  | { readonly lift: number }
  | { readonly fold: string }
  | { readonly saw: true }
  | { readonly roll: number }
  | { readonly wrap: true }
  | { readonly put: string }
  | { readonly remove: string }
  | { readonly sink: true }
  | { readonly layer: true }
  | { readonly apart: string }
  | { readonly lay: number }
  | { readonly flat: string }
  | { readonly way: true };

/** The ways of playing a scene that keep their own members of the state, and their moves by name. */
const modes: readonly Mode[] = [wrapping, building, tanking, pairing, unfolding];
const acts = Object.assign({}, ...modes.map((mode) => mode.acts)) as Mode["acts"];

/** The members of the state each way keeps on a scene, as it starts. */
const started = (scene: Scene): Partial<State> =>
  Object.assign({}, ...modes.map((mode) => mode.start(scene)));

/**
 * The supposition of dots the panel lays: the flat face's part, the dots faded on it, and the faces
 * in sight that break it, by their parts — the face across where the two do not make 7, and a face
 * that shows the same dots —, the flat face ringed with them where any does; null where no dots
 * are. A flat face whose dots are laid rings nothing, as the lesson's brief rings faces in sight
 * alone, the dots a fork tries standing against the die drawn.
 */
export function supposition(
  scene: Scene,
  state: State,
): { readonly face: string; readonly dots: number; readonly breaks: readonly string[] } | null {
  const supposed = state.supposed ?? null;
  if (supposed === null || !("face" in supposed)) return null;
  const face = scene.faces.find((f) => f.id === supposed.face);
  const die = scene.dice.find((d) => d.id === face?.of);
  if (face === undefined || die === undefined) return null;
  const stands = scene.track === null ? die : dieOn(die, scene.track, squareOf(state));
  return {
    face: facePart(face.id),
    dots: supposed.dots,
    breaks: breaksOf(stands, face.face, supposed.dots),
  };
}

/**
 * The eye's view laid beside the view the scene names to look at: its columns from the side, and
 * the column to ring — the place of a column one of them lacks, on the longer view, else the first
 * that differs —, or
 * null where they are alike; null before any look, or on a scene that names no view to look at.
 */
export function eyeView(
  scene: Scene,
  state: State,
): {
  readonly view: string;
  readonly shows: readonly number[];
  readonly ring: number | null;
} | null {
  const given = scene.views.find((v) => v.id === scene.look);
  if (state.eye === null || scene.rows === null || given === undefined || !("shows" in given)) {
    return null;
  }
  const shows = sideView(scene.rows, state.eye);
  return { view: given.id, shows, ring: ringOf(shows, given.shows) };
}

/** The views to paint, each with the squares of its grid in the order a state lists them. */
function grids(scene: Scene): { readonly id: string; readonly squares: readonly string[] }[] {
  const { rows } = scene;
  return scene.views.flatMap((view) => {
    if (!("paint" in view) || rows === null) return [];
    const { columns, levels } = gridOf(rows, view.from);
    const squares: string[] = [];
    for (let column = 1; column <= columns; column++) {
      for (let level = 1; level <= levels; level++) squares.push(squareName(column, level));
    }
    return [{ id: view.id, squares }];
  });
}

/**
 * The most squares of a grid whose every painting the state graph holds whatever it costs: the
 * lesson's grid of three columns by three squares, 512 paintings, beside five pictures 3,072
 * states, so that a scene of such grids past the limit is refused as before.
 */
export const everyWay = 9;

/**
 * Whether the state graph holds every painting of the scene's grids: where none is larger than
 * nine squares, or where every painting of them all, beside each choice of the box, keeps within
 * the kind's limit of states — a row of five towers two high, ten squares, beside two pictures.
 */
function paintsEveryWay(scene: Scene, limit: number): boolean {
  const all = grids(scene).map((grid) => grid.squares.length);
  if (all.every((squares) => squares <= everyWay)) return true;
  const choices = scene.goal !== null && "plan" in scene.goal ? 1 : scene.box.length + 1;
  let states = choices;
  for (const squares of all) {
    for (let square = 0; square < squares && states <= limit; square++) states *= 2;
  }
  return states <= limit;
}

/**
 * The paints the state graph tries on a grid: every square, where the graph holds every painting;
 * else, on a grid of the side the goal asks, the first square in the order of a state's list that
 * is painted otherwise than the view shows, painted or emptied, so that the graph holds one
 * painting for each square on the way to the view; none on any other grid.
 */
function paints(
  scene: Scene,
  state: State,
  { id, squares }: { readonly id: string; readonly squares: readonly string[] },
  every: boolean,
): Move[] {
  const part = (square: string): Move => ({ paint: `view-${id}-${square}` });
  if (every) return squares.map(part);
  const view = scene.views.find((v) => v.id === id);
  const goal = scene.goal;
  if (scene.rows === null || view === undefined || goal === null || !("view" in goal)) return [];
  if (view.from !== goal.view) return [];
  const shown = new Set(squaresOf(scene.rows, goal.view));
  const painted = new Set(state.painted[id] ?? []);
  const next = squares.find((square) => shown.has(square) !== painted.has(square));
  return next === undefined ? [] : [part(next)];
}

/** The square's part, "view-<id>-<column>-<level>", read into its view and its square. */
const squarePart = /^view-(.+)-([1-9])-([1-9])$/;

/** Each square of the ground and its tower's height, in the order of the floor; none with no plan. */
const heightsOf = (scene: Scene) => (scene.plan && scene.rows !== null ? towersOf(scene.rows) : {});

/**
 * The numbers a square of the plan takes: the cards' of the box that a tower of the plan may be
 * high, so that a plan of five squares beside six cards keeps within the kind's limit of states.
 */
const heightCards = (scene: Scene) => {
  const most = planMost(scene);
  return cardsOf(scene.box)
    .map((card) => card.number)
    .filter((n) => n >= 1 && n <= most);
};

/** How many cubes each tower of the wall needs, in the order of its places; none with no wall. */
const needsOf = (scene: Scene) =>
  scene.wall === null || scene.rows === null ? {} : addsOf(scene.rows, scene.wall);

/** The cuts a learner takes out of the scene's block, by their IDs, and the levels that lift. */
const cutsOf = (scene: Scene): readonly string[] => (scene.block?.cuts ?? []).map((cut) => cut.id);
const levelsOf = (scene: Scene): readonly number[] => scene.block?.lifts ?? [];

/** Whether a learner saws the scene's block apart. */
const saws = (scene: Scene): boolean => scene.block?.saw === true;

/** Whether a value is the number of a square of a track so many squares long. */
const isSquare = (squares: number, value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= squares;

/** Whether the scene lays a net on its bottom, for a learner to fold. */
const folds = (scene: Scene): boolean => scene.net !== null && scene.net.bottom !== null;

/** Whether a value lists some of a list, each once and in its order. */
const isPart = <T>(list: readonly T[], value: unknown): value is readonly T[] =>
  Array.isArray(value) &&
  JSON.stringify(value) === JSON.stringify(list.filter((item) => value.includes(item)));

/** A list with an item put in its place, or taken out where it is there already. */
const toggled = <T>(list: readonly T[], now: readonly T[], item: T): readonly T[] =>
  list.filter((one) => now.includes(one) !== (one === item));

/** A map of whole numbers, its members in the order of a list, each within its bounds. */
function isMap(
  value: unknown,
  order: readonly string[],
  takes: (member: string, n: number) => boolean,
): boolean {
  if (!isObject(value)) return false;
  const members = Object.keys(value);
  return (
    JSON.stringify(members) === JSON.stringify(order.filter((m) => members.includes(m))) &&
    members.every((m) => Number.isSafeInteger(value[m]) && takes(m, value[m] as number))
  );
}

/** A map put in the order of a list, a member of 0 or none left out. */
function ordered(map: { readonly [m: string]: number | undefined }, order: readonly string[]) {
  return Object.fromEntries(
    order.flatMap((m) => ((map[m] ?? 0) > 0 ? [[m, map[m] as number]] : [])),
  );
}

/**
 * Whether a state is one of the scene's: a list for each grid to paint and no other, each of its
 * grid's squares, once each and in order; a thing of the box or none, none where the goal is the
 * plan; no eye, or a side on a scene
 * that names a view to look at; where the scene lays the plan or a wall, the squares written on
 * and the cubes added, each in order and within what the plan's cards and the wall take; where
 * it names the supposition, nothing supposed or what a supposition may lay; the cuts taken and the
 * layers lifted of a block, each once and in order; the squares of a net folded as moves fold
 * them; a block to saw, sawn or not; and a square of the track.
 */
function isState(scene: Scene, state: unknown): state is State {
  if (!isObject(state)) return false;
  const lays = [scene.plan, scene.wall !== null, scene.suppose, cutsOf(scene).length > 0];
  const { track } = scene;
  const own = [levelsOf(scene).length > 0, folds(scene), saws(scene), track !== null];
  const played = Object.keys(started(scene));
  const more = [...lays, ...own].filter(Boolean).length + played.length;
  if (Object.keys(state).length !== 3 + more) return false;
  if (cutsOf(scene).length > 0 && !isPart(cutsOf(scene), state.taken)) return false;
  if (levelsOf(scene).length > 0 && !isPart(levelsOf(scene), state.lifted)) return false;
  if (folds(scene) && (scene.net === null || !isFolded(scene.net, state.folded))) return false;
  if (saws(scene) && typeof state.sawn !== "boolean") return false;
  if (!modes.every((mode) => mode.holds(scene, state))) return false;
  if (track !== null && !isSquare(track.squares.length, state.square)) return false;
  const { painted, chosen, eye } = state;
  if (eye !== null && (scene.look === null || !sides.includes(eye as Side))) return false;
  if (scene.suppose && state.supposed !== null) {
    const s = state.supposed;
    if (!isAnySuppose(s)) return false;
    const laid = supposedOn(scene, state as State, s);
    if (typeof laid === "string" || JSON.stringify(laid) !== JSON.stringify(s)) return false;
  }
  if (chosen !== null && !scene.box.some((thing) => thing.id === chosen)) return false;
  if (chosen !== null && scene.goal !== null && "plan" in scene.goal) return false;
  const ground = Object.keys(heightsOf(scene));
  if (scene.plan && !isMap(state.filled, ground, (_, n) => heightCards(scene).includes(n))) {
    return false;
  }
  const needs = needsOf(scene);
  if (
    scene.wall !== null &&
    !isMap(state.added, Object.keys(needs), (m, n) => n >= 1 && n <= (needs[m] ?? 0))
  ) {
    return false;
  }
  if (!isObject(painted)) return false;
  const all = grids(scene);
  if (Object.keys(painted).length !== all.length) return false;
  return all.every(({ id, squares }) => {
    const list = painted[id];
    return (
      Array.isArray(list) &&
      list.every(
        (square, i) =>
          typeof square === "string" &&
          squares.includes(square) &&
          (i === 0 || bySquare(list[i - 1] as string, square) < 0),
      )
    );
  });
}

/** Whether a move's value is a card's number on a square: {at, number}, and nothing more. */
const isFill = (value: unknown): value is { at: string; number: number } =>
  isObject(value) &&
  Object.keys(value).length === 2 &&
  typeof value.at === "string" &&
  Number.isSafeInteger(value.number);

/**
 * A card's number written on a square of the ground, in place of the one there. It refuses a scene
 * that lays no plan, op-not-in-scene; a square of no floor, no-square, or off the ground, not-ground;
 * a number of no card of the box, not-in-box, or that no tower may be high, not-a-height.
 */
function fill(scene: Scene, state: State, at: string, number: number): Played<State> {
  if (!scene.plan || scene.rows === null) return refuse("op-not-in-scene");
  const ground = Object.keys(heightsOf(scene));
  if (!floorOf(scene.rows).includes(at)) return refuse("no-square");
  if (!ground.includes(at)) return refuse("not-ground");
  if (!cardsOf(scene.box).some((card) => card.number === number)) return refuse("not-in-box");
  if (!heightCards(scene).includes(number)) return refuse("not-a-height");
  return {
    ok: true,
    state: { ...state, filled: ordered({ ...state.filled, [at]: number }, ground) },
  };
}

/**
 * A cube put on a tower of the wall. It refuses a scene whose goal is no wall, op-not-in-scene; a
 * tower past the wall's places, no-tower; and one as high as the wall, full.
 */
function add(scene: Scene, state: State, tower: string): Played<State> {
  if (scene.wall === null) return refuse("op-not-in-scene");
  const needs = needsOf(scene);
  const need = needs[tower];
  if (need === undefined) return refuse("no-tower");
  const now = state.added?.[tower] ?? 0;
  if (now >= need) return refuse("full");
  const added = ordered({ ...state.added, [tower]: now + 1 }, Object.keys(needs));
  return { ok: true, state: { ...state, added } };
}

/** Whether a move's value is dots supposed on a face: {face, dots}, and nothing more. */
const isSuppose = (value: unknown): value is Supposed =>
  isObject(value) &&
  Object.keys(value).length === 2 &&
  typeof value.face === "string" &&
  Number.isSafeInteger(value.dots);

/**
 * Why dots cannot be supposed on a face, or null where they can: a scene that names no supposition,
 * op-not-in-scene; no flat face of the scene, no-face; a face whose dots are laid, not-asked; and
 * dots no face has, not-dots.
 */
function supposeRefusal(scene: Scene, { face, dots }: Supposed): string | null {
  const flat = scene.faces.find((f) => f.id === face);
  if (!scene.suppose) return "op-not-in-scene";
  if (flat === undefined) return "no-face";
  if (flat.dots) return "not-asked";
  return dots >= 1 && dots <= maxDots ? null : "not-dots";
}

/** Whether a move's value is a supposition of any form. */
const isAnySuppose = (value: unknown): value is AnySupposed =>
  isSuppose(value) ||
  isPaintSuppose(value) ||
  isEdgesSuppose(value) ||
  isDieSuppose(value) ||
  isCopiesSuppose(value) ||
  isWaySuppose(value) ||
  (isObject(value) && isStandsSuppose(value));

/**
 * What a supposition lays, as a state keeps it, the die on a square of the track, or the refusal of
 * one that cannot be. Each asks its own thing of the scene, op-not-in-scene; a tint names numbers of
 * painted faces, each once from the least, not-a-count, and the layer of paint laid round the cubes
 * without it, not-wrapped; the die needs a square after its own, no-next, and two faces a die has
 * side by side, not-a-die; a building the scene's floor, not-a-building; the copies of a block
 * as many as fill the other at most, no-room; and a way over a box one the kind knows, no-way.
 */
function supposedOn(scene: Scene, state: State, supposed: AnySupposed): AnySupposed | string {
  const square = squareOf(state);
  if (!scene.suppose) return "op-not-in-scene";
  if ("face" in supposed) {
    return supposeRefusal(scene, supposed) ?? { face: supposed.face, dots: supposed.dots };
  }
  if ("painted" in supposed || "edges" in supposed) {
    const paint = scene.block?.paint ?? [];
    if (paint.length === 0) return "op-not-in-scene";
    if (state.wrapped === false) return "not-wrapped";
    return "edges" in supposed ? { edges: true } : paintSupposed(paint, supposed);
  }
  if ("stands" in supposed) {
    if (scene.build === null) return "op-not-in-scene";
    return isStands(scene.build, supposed.stands) ? { stands: supposed.stands } : "not-a-building";
  }
  if ("copies" in supposed) {
    const fit = scene.pair === null ? null : fitOf(scene.pair);
    if (fit === null) return "op-not-in-scene";
    const most = fit[0] * fit[1] * fit[2];
    return supposed.copies >= 1 && supposed.copies <= most
      ? { copies: supposed.copies }
      : "no-room";
  }
  if ("along" in supposed) {
    if (scene.cuboid === null) return "op-not-in-scene";
    const { along } = supposed;
    return isLaying(along) || detours.includes(along) ? { along } : "no-way";
  }
  if (scene.track === null) return "op-not-in-scene";
  if (square >= scene.track.squares.length) return "no-next";
  if (turnedTo(scene.track, supposed) === null) return "not-a-die";
  return { top: supposed.top, front: supposed.front };
}

/** The flat faces of "?" a supposition lays dots on, each with every number of dots. */
const supposes = (scene: Scene): Move[] =>
  scene.suppose
    ? scene.faces.flatMap((f) =>
        f.dots
          ? []
          : Array.from({ length: maxDots }, (_, i) => ({ suppose: { face: f.id, dots: i + 1 } })),
      )
    : [];

const moveNames = [
  ...["paint", "choose", "look", "fill", "add", "suppose"],
  ...["take", "lift", "fold", "saw", "roll"],
  ...Object.keys(acts),
];

/** The form of a move's value, by its name; a string where it is not named here. */
const forms: Readonly<Record<string, (value: unknown) => boolean>> = {
  fill: isFill,
  suppose: isAnySuppose,
  lift: (value) => Number.isSafeInteger(value),
  saw: (value) => value === true,
  roll: (value) => Number.isSafeInteger(value),
  ...Object.fromEntries(Object.entries(acts).map(([name, act]) => [name, act.form])),
};

/**
 * A cut taken out of the block, or put back. It refuses a scene whose block names no cut,
 * op-not-in-scene, and a cut it does not name, no-cut.
 */
function take(scene: Scene, state: State, cut: string): Played<State> {
  const cuts = cutsOf(scene);
  if (cuts.length === 0) return refuse("op-not-in-scene");
  if (!cuts.includes(cut)) return refuse("no-cut");
  return { ok: true, state: { ...state, taken: toggled(cuts, state.taken ?? [], cut) } };
}

/**
 * A layer lifted off the one below, with every layer over it, or laid back. It refuses a scene
 * whose layers do not lift, op-not-in-scene; the layer on the table, on-table; a level past the
 * block, no-layer; and one the scene does not name among those that lift, not-to-lift.
 */
function lift(scene: Scene, state: State, level: number): Played<State> {
  const levels = levelsOf(scene);
  if (levels.length === 0) return refuse("op-not-in-scene");
  if (level === 1) return refuse("on-table");
  if (level < 1 || level > (scene.block?.high ?? 0)) return refuse("no-layer");
  if (!levels.includes(level)) return refuse("not-to-lift");
  return { ok: true, state: { ...state, lifted: toggled(levels, state.lifted ?? [], level) } };
}

/**
 * A square of the net folded, or unfolded with those that hang from it. It refuses a scene that
 * lays no net on its bottom, op-not-in-scene, and a square as its refusal names.
 */
function fold(scene: Scene, state: State, square: string): Played<State> {
  const { net } = scene;
  if (net === null || net.bottom === null) return refuse("op-not-in-scene");
  const folded = state.folded ?? [];
  const refusal = foldRefusal(net, folded, square);
  if (refusal !== null) return refuse(refusal);
  return { ok: true, state: { ...state, folded: foldedNext(net, folded, square) } };
}

/**
 * The die rolled to the next square of the track, or back to the one before. It refuses a scene
 * with no track, op-not-in-scene; a number of no square, no-square; and a square that is not next
 * to the die's, not-next.
 */
function roll(scene: Scene, state: State, square: number): Played<State> {
  if (scene.track === null) return refuse("op-not-in-scene");
  if (!isSquare(scene.track.squares.length, square)) return refuse("no-square");
  if (Math.abs(square - squareOf(state)) !== 1) return refuse("not-next");
  return { ok: true, state: { ...state, square } };
}

/** The kind solids with its limits of states and of work. */
export function solidsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => ({
      painted: Object.fromEntries(grids(scene).map(({ id }) => [id, []])),
      chosen: null,
      eye: null,
      ...(scene.plan ? { filled: {} } : {}),
      ...(scene.wall === null ? {} : { added: {} }),
      ...(scene.suppose ? { supposed: null } : {}),
      ...(cutsOf(scene).length > 0 ? { taken: [] } : {}),
      ...(levelsOf(scene).length > 0 ? { lifted: [] } : {}),
      ...(folds(scene) ? { folded: [] } : {}),
      ...(saws(scene) ? { sawn: false } : {}),
      ...(scene.track === null ? {} : { square: 1 }),
      ...started(scene),
    }),

    /**
     * A tap on a square of a grid to paint paints it, and on a painted one empties it; a tap on a
     * thing of the box chooses it, another in its place, and the one chosen again lets it go; a
     * look puts the eye at a side, the same side again leaving it; a fill writes a card's number on
     * a square of the plan, and an add puts a cube on a tower of the wall; a supposition lays dots
     * on a flat face, a tint on cubes or the die on the next square, the same again leaving it, and
     * any other move clears it; a take, a lift, a fold and a saw each go back the same way they
     * went, and a roll goes to a square next to the die's. It refuses what is no move, not-a-move;
     * a state that is none of the scene's, not-a-state; a square of no view or past its grid,
     * no-part; a square of a view not given to paint, not-to-paint; a thing the box lacks,
     * not-in-box; a choice where the goal is the plan, which no thing answers, and a look on a
     * scene that names no view to look at, op-not-in-scene, and from no side, no-side; and a
     * supposition as its refusal names. The kind draws nothing at random.
     */
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
      const [name = ""] = Object.keys(m);
      const value = m[name];
      if (!moveNames.includes(name)) return refuse("not-a-move");
      const form = forms[name];
      if (form === undefined ? typeof value !== "string" : !form(value))
        return refuse("not-a-move");
      if (!isState(scene, state)) return refuse("not-a-state");
      if (name === "suppose") {
        const supposed = supposedOn(scene, state, value as AnySupposed);
        if (typeof supposed === "string") return refuse(supposed);
        return { ok: true, state: { ...state, supposed } };
      }
      const played = playOther(scene, state, name, value);
      return played.ok && scene.suppose
        ? { ok: true, state: { ...played.state, supposed: null } }
        : played;
    },

    moves: (scene: Scene, state: State): readonly Move[] => [
      ...grids(scene).flatMap((grid) => paints(scene, state, grid, paintsEveryWay(scene, limit))),
      ...Object.keys(heightsOf(scene)).flatMap((at) =>
        heightCards(scene).map((number) => ({ fill: { at, number } })),
      ),
      ...Object.keys(needsOf(scene)).map((tower) => ({ add: tower })),
      ...(scene.goal !== null && "plan" in scene.goal
        ? []
        : scene.box.map((thing) => ({ choose: thing.id }))),
      ...(scene.look === null ? [] : sides.map((side) => ({ look: side }))),
      ...supposes(scene),
      ...cutsOf(scene).map((cut) => ({ take: cut })),
      ...levelsOf(scene).map((level) => ({ lift: level })),
      ...(folds(scene) ? (scene.net?.squares ?? []).map(({ id }) => ({ fold: id })) : []),
      ...(saws(scene) ? [{ saw: true } as const] : []),
      ...[squareOf(state) - 1, squareOf(state) + 1]
        .filter((square) => scene.track !== null && isSquare(scene.track.squares.length, square))
        .map((square) => ({ roll: square })),
      ...modes.flatMap((mode) => mode.moves(scene, state)),
    ],

    /**
     * A supposition but of dots — a tint, a die on the next square, a building, copies of a block or
     * a way over a box — is a showing made a move: no goal reads it and no move listed lays it, so
     * the graph holds the state without one. Dots on a flat face are listed, six to a face.
     */
    graphState: (_scene: Scene, state: State): State =>
      state.supposed === undefined || state.supposed === null || "face" in state.supposed
        ? state
        : { ...state, supposed: null },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      const { answer, goal } = scene;
      if (goal === null || !isState(scene, state)) return false;
      if ("plan" in goal) return JSON.stringify(state.filled) === JSON.stringify(heightsOf(scene));
      if ("lifted" in goal) return JSON.stringify(state.lifted) === JSON.stringify(goal.lifted);
      if ("folded" in goal) return JSON.stringify(state.folded) === JSON.stringify(goal.folded);
      if ("sawn" in goal) return state.sawn === true;
      if ("square" in goal) return state.square === goal.square;
      for (const mode of modes) {
        const met = mode.meets(scene, state);
        if (met !== null) return met;
      }
      if (answer === null) return false;
      if (state.chosen === answer.thing || standsMeets(scene, state)) return true;
      if ("complete" in goal) {
        const needs = needsOf(scene);
        return JSON.stringify(state.added) === JSON.stringify(ordered(needs, Object.keys(needs)));
      }
      if (!("view" in goal) || scene.rows === null) return false;
      const shown = JSON.stringify(squaresOf(scene.rows, goal.view));
      return scene.views.some(
        (view) =>
          "paint" in view &&
          view.from === goal.view &&
          JSON.stringify(state.painted[view.id]) === shown,
      );
    },

    asks(scene: Scene): Ask<State> {
      const { answer, cuboid, goal } = scene;
      if (cuboid !== null && goal !== null && "best" in goal) {
        const parts = shortestOver(cuboid).map(layingPart);
        return { key: "parts", parts, witness: { squares: squaresOver(cuboid) } };
      }
      if (answer === null) return { key: "fewest" };
      if (answer.value !== null) {
        return { key: "value", value: answer.value, witness: answer.witness };
      }
      return { key: "parts", parts: [boxPart(answer.thing)], witness: answer.witness };
    },
  };
}

/** A move other than a supposition, its form already checked, on a state of the scene. */
function playOther(scene: Scene, state: State, name: string, value: unknown): Played<State> {
  if (isFill(value)) return fill(scene, state, value.at, value.number);
  if (name === "add") return add(scene, state, value as string);
  if (name === "take") return take(scene, state, value as string);
  if (name === "lift") return lift(scene, state, value as number);
  if (name === "fold") return fold(scene, state, value as string);
  if (name === "roll") return roll(scene, state, value as number);
  const act = acts[name];
  if (act !== undefined) return act.play(scene, state, value);
  if (name === "saw") {
    if (!saws(scene)) return refuse("op-not-in-scene");
    if (state.wrapped === false) return refuse("not-wrapped");
    return { ok: true, state: { ...state, sawn: state.sawn !== true } };
  }
  if (name === "look") {
    if (scene.look === null) return refuse("op-not-in-scene");
    if (!sides.includes(value as Side)) return refuse("no-side");
    return { ok: true, state: { ...state, eye: value as Side } };
  }
  if (name === "choose") {
    if (scene.goal !== null && "plan" in scene.goal) return refuse("op-not-in-scene");
    if (!scene.box.some((thing) => thing.id === value)) return refuse("not-in-box");
    const chosen = state.chosen === value ? null : (value as string);
    return { ok: true, state: { ...state, chosen } };
  }
  const [, id, column, level] = squarePart.exec(value as string) ?? [];
  const view = scene.views.find((v) => v.id === id);
  if (view === undefined) return refuse("no-part");
  if (!("paint" in view)) return refuse("not-to-paint");
  const square = `${column}-${level}`;
  const grid = grids(scene).find((g) => g.id === id);
  if (grid === undefined || !grid.squares.includes(square)) return refuse("no-part");
  const list = state.painted[view.id] ?? [];
  const next = list.includes(square)
    ? list.filter((s) => s !== square)
    : [...list, square].sort(bySquare);
  return { ok: true, state: { ...state, painted: { ...state.painted, [view.id]: next } } };
}
