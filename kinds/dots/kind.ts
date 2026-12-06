// The kind dots: a drawing of points and straight lines, and the figures hidden in it, or bands
// stretched on a lattice of pegs, or sticks laid on the sides of a lattice of points. A learner
// taps a piece the lines cut, pick, which shades it or lets it go, so that the pieces shaded show
// one figure; taps the empty copy, keep, which keeps the pieces shaded as a copy and lets them go,
// and a copy, drop, which lets it go, as a notebook draws the figure again for each one found;
// taps an empty place of sticks, lay, which lays a stick there; and taps a number of Pip's box,
// choose, the guess of a riddle or the answer of a task. On a scene of bands, check lays the sides
// and the square corners of the bands it names, as a fork's option plays it. The goal asks how
// many triangles or squares the drawing holds, the big ones made of several pieces too: its answer
// is the count of count.ts, read as the scene is read, on a graph of picks alone, so that the key
// is the same whatever the scene plays, with every figure in the order a child counts them as its
// witness; or how many of the bands are the shape, read off their corners; or, of sticks, how
// many lie, how many a row of squares takes or how many squares they make, read off the sticks
// the scene gives, whatever is laid since. A state meets it where the number chosen is the count,
// where the copies kept are every figure of the shape asked and nothing else, or where the sticks
// laid have grown the row asked.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { bandShape, type Laid, laidOf } from "./bands.js";
import { byPieces, type Copy, holds, isCopy } from "./copies.js";
import { type Figure, figuresOf } from "./count.js";
import { toggled } from "./pieces.js";
import {
  maxNumber,
  type OperationName,
  operationNames,
  readScene,
  type Scene as SceneRead,
} from "./scene.js";
import {
  byCodeUnits,
  inOrder,
  rowOf,
  type Sticks,
  squaresOf,
  sticksDrawing,
  tallyOf,
} from "./sticks.js";

/** What a goal counts on a scene of sticks: the count, and the witness that shows it. */
export interface StickCount {
  readonly value: number;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * A scene of dots as the kind reads it, with what its goal counts: the figures of a drawing, or
 * the bands that are the shape asked, by their IDs in the scene's order, or the count of a scene
 * of sticks with its witness; each null with no goal and where the goal counts another.
 */
export type Scene = SceneRead & {
  readonly figures: readonly Figure[] | null;
  readonly counted: readonly string[] | null;
  readonly stickCount: StickCount | null;
};

/**
 * The pieces shaded, by their numbers, ascending, where the scene plays pick; the copies kept, in
 * their order, where it plays keep; the bands checked, by their IDs in the scene's order, where it
 * plays check; the places a stick was laid on, by their names in the order of their code units,
 * where it plays lay; and the number of the box chosen, or null, where it plays choose.
 */
export type State = {
  readonly picked?: readonly number[];
  readonly kept?: readonly Copy[];
  readonly checked?: readonly string[];
  readonly laid?: readonly string[];
  readonly chosen?: number | null;
};

/**
 * A tap on a piece, by its number; a tap on the empty copy; a tap on a copy, by its pieces as the
 * state holds them; bands checked, by their IDs; a tap on an empty place, by its name; a tap on a
 * number of the box.
 */
export type Move =
  | { readonly pick: number }
  | { readonly keep: { readonly [member: string]: never } }
  | { readonly drop: Copy }
  | { readonly check: readonly string[] }
  | { readonly lay: string }
  | { readonly choose: number };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const isPiece = (scene: Scene, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= scene.drawing.pieces.length;

/** The pieces a list holds, ascending: what is no piece of the drawing counts as none, a piece twice once. */
const piecesOf = (scene: Scene, list: readonly unknown[]): number[] =>
  [...new Set(list.filter((piece) => isPiece(scene, piece)))].sort((a, b) => a - b);

/**
 * The pieces a state holds shaded, ascending. A state reported from outside the kind may hold
 * anything under "picked": what is no piece of the drawing counts as none, and a piece twice once.
 */
export function pickedOf(scene: Scene, state: State): number[] {
  const value: unknown = isObject(state) ? state.picked : undefined;
  return scene.plays.has("pick") && Array.isArray(value) ? piecesOf(scene, value) : [];
}

/**
 * The copies a state holds kept, in their order. From outside the kind, a copy is read as the
 * pieces shaded are, one of no piece counts as none and a copy twice once.
 */
export function keptOf(scene: Scene, state: State): Copy[] {
  const value: unknown = isObject(state) ? state.kept : undefined;
  if (!scene.plays.has("keep") || !Array.isArray(value)) return [];
  const copies: Copy[] = [];
  for (const item of value) {
    const copy = Array.isArray(item) ? piecesOf(scene, item) : [];
    if (copy.length > 0 && !holds(copies, copy)) copies.push(copy);
  }
  return copies.sort(byPieces);
}

/** The bands a list names, by their IDs in the scene's order: what is no band counts as none. */
const bandsOf = (scene: Scene, list: readonly unknown[]): string[] =>
  scene.bands.filter((band) => list.includes(band.id)).map((band) => band.id);

/**
 * The bands a state holds checked, by their IDs in the scene's order. From outside the kind, what
 * is no band of the scene counts as none, and a band twice once.
 */
export function checkedOf(scene: Scene, state: State): string[] {
  const value: unknown = isObject(state) ? state.checked : undefined;
  return scene.plays.has("check") && Array.isArray(value) ? bandsOf(scene, value) : [];
}

/**
 * The places a state holds a stick laid on, by their names in the order of their code units. From
 * outside the kind, what is no empty place of the scene counts as none, and a place twice once.
 */
export function laidPlaces(scene: Scene, state: State): string[] {
  const value: unknown = isObject(state) ? state.laid : undefined;
  if (scene.sticks === null || !scene.plays.has("lay") || !Array.isArray(value)) return [];
  return scene.sticks.empty.filter((place) => value.includes(place)).sort(byCodeUnits);
}

/**
 * The places that hold a stick at a state of a scene of sticks: the scene's, in its order, then
 * those laid; none on any other scene.
 */
export function lyingAt(scene: Scene, state: State): string[] {
  return scene.sticks === null ? [] : [...scene.sticks.lying, ...laidPlaces(scene, state)];
}

/** The number a state holds chosen; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): number | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return scene.plays.has("choose") && scene.box.includes(value as number)
    ? (value as number)
    : null;
}

/**
 * What the panel lays on the bands a state holds checked, each in the scene's order: its sides by
 * their steps from peg to peg, its square corners, and the first side or corner that breaks a
 * square, as kinds/dots/bands.ts works them out.
 */
export function checks(scene: Scene, state: State): Laid[] {
  const checked = checkedOf(scene, state);
  return scene.bands.filter((band) => checked.includes(band.id)).map(laidOf);
}

/** What a state holds, a member for every operation of the kind. */
interface Held {
  readonly picked: readonly number[];
  readonly kept: readonly Copy[];
  readonly checked: readonly string[];
  readonly laid: readonly string[];
  readonly chosen: number | null;
}

const heldOf = (scene: Scene, state: State): Held => ({
  picked: pickedOf(scene, state),
  kept: keptOf(scene, state),
  checked: checkedOf(scene, state),
  laid: laidPlaces(scene, state),
  chosen: chosenOf(scene, state),
});

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
function stateOf(scene: Scene, held: Held): State {
  return {
    ...(scene.plays.has("pick") ? { picked: held.picked } : {}),
    ...(scene.plays.has("keep") ? { kept: held.kept } : {}),
    ...(scene.plays.has("check") ? { checked: held.checked } : {}),
    ...(scene.plays.has("lay") ? { laid: held.laid } : {}),
    ...(scene.plays.has("choose") ? { chosen: held.chosen } : {}),
  };
}

/** How many the goal counts, figures of the drawing, bands or sticks' own; null with no goal. */
const countOf = (scene: Scene): number | null =>
  scene.figures?.length ?? scene.counted?.length ?? scene.stickCount?.value ?? null;

/**
 * Whether the sticks laid have grown the row the goal asks: one stick or more is laid, and the
 * sticks that lie are those of a row of that many squares side by side and no other. A row the
 * scene gives whole is met by the choice alone, never before a move.
 */
function rowGrown(scene: Scene, state: State): boolean {
  const { goal } = scene;
  if (goal?.of !== "sticks" || goal.row === null) return false;
  return laidPlaces(scene, state).length > 0 && rowOf(lyingAt(scene, state)) === goal.row;
}

/** Whether the copies are every figure the goal counts and nothing else; never of a count of 0. */
const everyFigure = (figures: readonly Figure[], kept: readonly Copy[]): boolean =>
  figures.length > 0 &&
  kept.length === figures.length &&
  figures.every((figure) => holds(kept, figure.pieces));

/**
 * Whether the solver keeps at the state: the copies kept are the first figures of the count in
 * order, and the pieces shaded the next. It keeps no other copy and drops none, so that the
 * scene's graph grows by the figures counted, not by every set of copies. The graph's distance of
 * a state is then the taps left along the count in order, not the fewest: a figure shaded out of
 * that order reads as farther, so the kind's handles show no distance and no outcome of a move.
 */
function keepsNext(scene: Scene, state: State): boolean {
  const { figures } = scene;
  if (figures === null || !scene.plays.has("keep")) return false;
  const kept = keptOf(scene, state);
  const next = figures[kept.length];
  return (
    next !== undefined &&
    figures.slice(0, kept.length).every((figure) => holds(kept, figure.pieces)) &&
    isCopy(next.pieces, pickedOf(scene, state))
  );
}

/** The operation a move is of, by its one member's name: a copy let go is of keep. */
function operationOf(name: string | undefined): OperationName | undefined {
  const operation = name === "drop" ? "keep" : name;
  return operationNames.find((known) => known === operation);
}

/**
 * Bands checked: those the move names, in place of any checked before, and none where it names
 * the very bands checked. The move is a list of one or more bands of the scene, each once.
 */
function check(scene: Scene, held: Held, value: unknown): Played<State> {
  if (!Array.isArray(value) || value.length === 0 || new Set(value).size < value.length) {
    return refuse("not-a-move");
  }
  const bands = bandsOf(scene, value);
  if (bands.length < value.length) return refuse("no-band");
  const again =
    bands.length === held.checked.length && bands.every((id, i) => id === held.checked[i]);
  return { ok: true, state: stateOf(scene, { ...held, checked: again ? [] : bands }) };
}

/**
 * A stick laid on an empty place of the scene, by the place's name: refused where a stick lies
 * there, the scene's or one laid, and at what is no empty place of the scene.
 */
function lay(scene: Scene, held: Held, value: unknown): Played<State> {
  // A scene plays lay on sticks alone, as it is read.
  const { lying, empty } = scene.sticks as Sticks;
  if (lying.includes(value as string) || held.laid.includes(value as string)) {
    return refuse("taken");
  }
  if (!empty.includes(value as string)) return refuse("no-place");
  const laid = [...held.laid, value as string].sort(byCodeUnits);
  return { ok: true, state: stateOf(scene, { ...held, laid }) };
}

function play(scene: Scene, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const operation = operationOf(Object.keys(m)[0]);
  if (operation === undefined) return refuse("not-a-move");
  if (!scene.plays.has(operation)) return refuse("op-not-in-scene");
  const held = heldOf(scene, state);
  const { picked, kept, chosen } = held;
  if ("lay" in m) return lay(scene, held, m.lay);
  if ("pick" in m) {
    if (!isPiece(scene, m.pick)) return refuse("no-piece");
    return { ok: true, state: stateOf(scene, { ...held, picked: toggled(picked, m.pick) }) };
  }
  if ("keep" in m) {
    if (!isObject(m.keep) || Object.keys(m.keep).length > 0) return refuse("not-a-move");
    if (picked.length === 0) return refuse("none-picked");
    if (holds(kept, picked)) return refuse("kept");
    const copies = [...kept, picked].sort(byPieces);
    return { ok: true, state: stateOf(scene, { ...held, picked: [], kept: copies }) };
  }
  if ("drop" in m) {
    const copy: unknown = m.drop;
    const left = kept.filter((one) => !(Array.isArray(copy) && isCopy(one, copy)));
    if (left.length === kept.length) return refuse("no-copy");
    return { ok: true, state: stateOf(scene, { ...held, kept: left }) };
  }
  if ("check" in m) return check(scene, held, m.check);
  if (!scene.box.includes(m.choose as number)) return refuse("not-in-box");
  return {
    ok: true,
    state: stateOf(scene, { ...held, chosen: chosen === m.choose ? null : (m.choose as number) }),
  };
}

function asks(scene: Scene): Ask<State> {
  const { figures, counted, stickCount } = scene;
  if (figures !== null) {
    return {
      key: "value",
      value: figures.length,
      witness: { figures: figures.map(({ pieces, corners }) => ({ pieces, corners })) },
    };
  }
  if (counted !== null) return { key: "value", value: counted.length, witness: { bands: counted } };
  if (stickCount !== null) return { key: "value", ...stickCount };
  return { key: "fewest" };
}

type Counted = Pick<Scene, "figures" | "counted" | "stickCount">;

const nothing: Counted = { figures: null, counted: null, stickCount: null };

/** What the kind's limits do not hold, said at the goal. */
const pastLimits: SceneError = {
  path: "/goal/count",
  message: "a drawing whose sets of pieces the kind's limits hold, as the count reads each",
};

/**
 * What a goal counts on a scene of sticks, read off the sticks the scene gives: the sticks that
 * lie, in the order a child counts them; the sticks of the row asked, counted under each of its
 * squares; or the squares whose every side lies, each by its cells. Undefined with its error
 * added where the pieces the sticks cut are none the count of squares reads.
 */
function stickCountOf(
  sticks: Sticks,
  goal: NonNullable<SceneRead["goal"]>,
  limit: number,
  workLimit: number,
  errors: SceneError[],
): StickCount | undefined {
  if (goal.of === "sticks") {
    if (goal.row === null) return { value: sticks.lying.length, witness: inOrder(sticks.lying) };
    const tally = tallyOf(goal.row);
    return { value: tally[tally.length - 1] as number, witness: { tally } };
  }
  const drawing = sticksDrawing(sticks.lying, "/sticks", errors);
  if (drawing === undefined) return undefined;
  const squares = squaresOf(drawing, limit, workLimit);
  if (squares === undefined) {
    errors.push(pastLimits);
    return undefined;
  }
  return { value: squares.length, witness: { squares } };
}

/**
 * What the goal counts, as the scene is read; undefined with its error added where the kind's
 * limits do not hold the count, or the sticks cut pieces it does not read.
 */
function countedOf(
  scene: SceneRead,
  limit: number,
  workLimit: number,
  errors: SceneError[],
): Counted | undefined {
  const { goal } = scene;
  if (goal === null) return nothing;
  if (scene.sticks !== null) {
    const stickCount = stickCountOf(scene.sticks, goal, limit, workLimit, errors);
    return stickCount === undefined ? undefined : { ...nothing, stickCount };
  }
  // A scene with no sticks counts none, as it is read.
  const of = goal.of as Exclude<typeof goal.of, "sticks">;
  if (scene.lattice !== null) {
    const counted = scene.bands.filter((band) => bandShape(band) === of).map((band) => band.id);
    return { ...nothing, counted };
  }
  const figures = figuresOf(scene.drawing, of, limit, workLimit);
  if (figures === undefined) {
    errors.push(pastLimits);
    return undefined;
  }
  return { ...nothing, figures };
}

/**
 * The kind dots with its limits of states and of work, which hold the scene's own graph and the
 * graph of picks the count reads alike. It refuses what is no move, not-a-move; a move of an
 * operation the scene does not play, op-not-in-scene, a copy let go being of the operation keep;
 * a pick of no piece of the drawing, no-piece; a copy kept of no piece shaded, none-picked, or of
 * the pieces of a copy kept already, kept; a copy let go that the state does not hold, no-copy;
 * bands checked that are no list of one or more, or name one twice, not-a-move, or name what is
 * no band of the scene, no-band; a stick laid where one lies, taken, or on what is no empty place
 * of the scene, no-place; and a choice of a number the box lacks, not-in-box. A piece picked
 * again is let go, and so are the number chosen and the very bands checked; a stick laid stays.
 */
export function dotsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const refused = (error: SceneError): Read<Scene> => ({ ok: false, errors: [error] });
      const errors: SceneError[] = [];
      const counted = countedOf(read.scene, limit, workLimit, errors);
      if (counted === undefined) return { ok: false, errors };
      const scene: Scene = { ...read.scene, ...counted };
      const count = countOf(scene);
      if (count !== null && scene.box.length > 0 && count > maxNumber) {
        // No box can hold such a count, so the scene is told that, not that its box lacks it.
        return refused({
          path: "/box",
          message: `no box beside a count past ${maxNumber}, the greatest number a box holds`,
        });
      }
      if (count !== null && scene.box.length > 0 && !scene.box.includes(count)) {
        return refused({ path: "/box", message: "a box that holds the count" });
      }
      return { ok: true, scene };
    },

    start: (scene: Scene): State =>
      stateOf(scene, { picked: [], kept: [], checked: [], laid: [], chosen: null }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each piece in the order of the numbers; the copy of the next figure of the count in order,
    // where the pieces shaded are it; each empty place with no stick laid, in the order of the
    // names' code units; then each number of the box in its order. No copy is let go, and no band
    // is checked: a check lays what the bands are and brings no state to the goal.
    moves(scene: Scene, state: State): readonly Move[] {
      const laid = laidPlaces(scene, state);
      return [
        ...(scene.plays.has("pick")
          ? scene.drawing.pieces.map((piece): Move => ({ pick: piece.number }))
          : []),
        ...(keepsNext(scene, state) ? [{ keep: {} } as Move] : []),
        ...(scene.plays.has("lay") && scene.sticks !== null
          ? scene.sticks.empty
              .filter((place) => !laid.includes(place))
              .sort(byCodeUnits)
              .map((place): Move => ({ lay: place }))
          : []),
        ...(scene.plays.has("choose") ? scene.box.map((number): Move => ({ choose: number })) : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      const count = countOf(scene);
      if (count === null) return false;
      return (
        chosenOf(scene, state) === count ||
        (scene.figures !== null && everyFigure(scene.figures, keptOf(scene, state))) ||
        rowGrown(scene, state)
      );
    },

    asks,
  };
}
