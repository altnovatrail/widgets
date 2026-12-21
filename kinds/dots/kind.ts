// The kind dots: a drawing of points and straight lines, and the figures hidden in it, or bands
// stretched on a lattice of pegs, or sticks laid on the sides of a lattice of points, or digits and
// signs laid with sticks. A learner taps a piece the lines cut, pick, which shades it or lets it
// go, so that the pieces shaded show one figure; taps the empty copy, keep, which keeps the pieces
// shaded as a copy and lets them go, and a copy, drop, which lets it go, as a notebook draws the
// figure again for each one found; taps an empty place of sticks, lay, which lays a stick there;
// lifts a stick of a digit and puts it on another place of its number, move; and taps a thing of
// the row of options, choose, the guess of a riddle or the answer of a task. On a scene of bands, check lays
// the sides and the square corners of the bands it names, as a fork's option plays it. The goal
// asks how many triangles or squares the drawing holds, the big ones made of several pieces too,
// or only those made of so many pieces, as a lesson's step asks the small ones or the halves:
// its answer is the count of count.ts, read as the scene is read, on a graph of picks alone, so
// that the key is the same whatever the scene plays, with every figure in the order a child counts
// them as its witness; or how many of the bands are the shape, read off their corners; or, of
// sticks, how many lie, how many a row of squares takes or how many squares they make, read off
// the sticks the scene gives, whatever is laid since; or, of digits, which thing of the box one
// stick moved makes, read off the text; or the fewest moves to another text, which the search
// finds. A state meets a goal where the thing chosen is the answer, where the copies kept are
// every figure the goal counts and nothing else, where the sticks laid have grown the row
// asked, or where the sticks read as the text to reach.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { bandShape, type Laid, laidOf } from "./bands.js";
import { byPieces, type Copy, holds, isCopy } from "./copies.js";
import { type Figure, figuresOf } from "./count.js";
import {
  type Changed,
  countedSticks,
  type Digits,
  given,
  type Layout,
  layStick,
  moveStick,
  oneMoves,
  readsAs,
  sameLayout,
  sumHolds,
  towards,
} from "./digits.js";
import { toggled } from "./pieces.js";
import {
  boxPart,
  type Count,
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
  type Tallied,
  tallyOf,
  tallyUnder,
} from "./sticks.js";

/** What a goal counts on a scene of sticks or of digits: the count, and the witness that shows it. */
export interface StickCount {
  readonly value: number;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * What one stick moved makes on a scene of digits: the thing of the box, a number or a sum by its
 * ID, and the witness that shows it, the move and the text it makes.
 */
export interface Made {
  readonly thing: number | string;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * A scene of dots as the kind reads it, with what its goal counts: the figures of a drawing, or
 * the bands that are the shape asked, by their IDs in the scene's order, or the count of a scene
 * of sticks or of digits with its witness, or the thing one stick moved makes; each null with no
 * goal and where the goal asks another.
 */
export type Scene = SceneRead & {
  readonly figures: readonly Figure[] | null;
  readonly counted: readonly string[] | null;
  readonly stickCount: StickCount | null;
  readonly made: Made | null;
};

/**
 * The pieces shaded, by their numbers, ascending, where the scene plays pick; the copies kept, in
 * their order, where it plays keep; the bands checked, by their IDs in the scene's order, where it
 * plays check; the places a stick was laid on, by their names in the order of their code units,
 * where it plays lay on a lattice; where it plays lay or move on a text, each symbol's places that
 * hold a stick, in that order too, and the count of sticks moved and laid; and the thing of the
 * box chosen, a number or a sum by its ID, or null, where it plays choose.
 */
export type State = {
  readonly picked?: readonly number[];
  readonly kept?: readonly Copy[];
  readonly checked?: readonly string[];
  readonly laid?: readonly string[];
  readonly symbols?: { readonly [symbol: string]: readonly string[] };
  readonly moves?: number;
  readonly chosen?: number | string | null;
};

/**
 * A tap on a piece, by its number; a tap on the empty copy; a tap on a copy, by its pieces as the
 * state holds them; bands checked, by their IDs; a tap on an empty place, by its name; a stick
 * lifted from one place of a text and put on another; a tap on a thing of the box.
 */
export type Move =
  | { readonly pick: number }
  | { readonly keep: { readonly [member: string]: never } }
  | { readonly drop: Copy }
  | { readonly check: readonly string[] }
  | { readonly lay: string }
  | { readonly move: { readonly from: string; readonly to: string } }
  | { readonly choose: number | string };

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

/**
 * The numbers the panel writes under the squares of a row at a state, where the scene asks the
 * tally, from the left: each by the cell of its square, as kinds/dots/sticks.ts works them out
 * from the sticks that lie; none where the scene asks none. They are a drawing of the state, no
 * part and nothing the state holds.
 */
export function tallyAt(scene: Scene, state: State): Tallied[] {
  return scene.tally && scene.sticks !== null
    ? tallyUnder(scene.sticks.lying, lyingAt(scene, state))
    : [];
}

/** Whether the sticks of a scene's text change place: it plays lay or move. */
const shifts = (scene: Scene): boolean =>
  scene.digits !== null && (scene.plays.has("lay") || scene.plays.has("move"));

/**
 * Where the sticks of a scene's text lie at a state, each symbol's places in the order of their
 * code units; of no symbol on any other scene. From outside the kind, a symbol the state does not
 * name by a list lies as the text gives it, what is no place of the symbol counts as none, and a
 * place twice once.
 */
export function layoutAt(scene: Scene, state: State): Layout {
  if (scene.digits === null) return [];
  const start = given(scene.digits);
  const value: unknown = isObject(state) ? state.symbols : undefined;
  if (!shifts(scene) || !isObject(value)) return start;
  return scene.digits.symbols.map((symbol, i) => {
    const held: unknown = Object.hasOwn(value, symbol.id) ? value[symbol.id] : undefined;
    return Array.isArray(held)
      ? symbol.places.filter((place) => held.includes(place)).sort(byCodeUnits)
      : (start[i] as readonly string[]);
  });
}

/** How many sticks a state holds moved and laid on a text; what is no whole number from 0 counts as 0. */
export function movesOf(scene: Scene, state: State): number {
  const value: unknown = isObject(state) ? state.moves : undefined;
  return shifts(scene) && Number.isSafeInteger(value) && (value as number) > 0
    ? (value as number)
    : 0;
}

/**
 * What the panel reads of each symbol of a text at a state, in the text's order: its part, the
 * places that hold a stick, and the digit or the sign they read as, null where they are neither.
 */
export function symbolsAt(
  scene: Scene,
  state: State,
): { readonly id: string; readonly held: readonly string[]; readonly reads: string | null }[] {
  const layout = layoutAt(scene, state);
  return (scene.digits?.symbols ?? []).map((symbol, i) => {
    const held = layout[i] as readonly string[];
    return { id: symbol.id, held, reads: readsAs(symbol, held) };
  });
}

/** Whether a value is a thing of the scene's box: one of its numbers, or the ID of one of its sums. */
const inBox = (scene: Scene, value: unknown): value is number | string =>
  scene.box.includes(value as number) || scene.sums.some((sum) => sum.id === value);

/** The thing of the box a state holds chosen, a number or a sum by its ID; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): number | string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return scene.plays.has("choose") && inBox(scene, value) ? value : null;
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
  readonly layout: Layout;
  readonly moves: number;
  readonly chosen: number | string | null;
}

const heldOf = (scene: Scene, state: State): Held => ({
  picked: pickedOf(scene, state),
  kept: keptOf(scene, state),
  checked: checkedOf(scene, state),
  laid: laidPlaces(scene, state),
  layout: layoutAt(scene, state),
  moves: movesOf(scene, state),
  chosen: chosenOf(scene, state),
});

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
function stateOf(scene: Scene, held: Held): State {
  const symbols = (scene.digits?.symbols ?? []).map((symbol, i) => [symbol.id, held.layout[i]]);
  return {
    ...(scene.plays.has("pick") ? { picked: held.picked } : {}),
    ...(scene.plays.has("keep") ? { kept: held.kept } : {}),
    ...(scene.plays.has("check") ? { checked: held.checked } : {}),
    ...(scene.plays.has("lay") && scene.digits === null ? { laid: held.laid } : {}),
    ...(shifts(scene) ? { symbols: Object.fromEntries(symbols), moves: held.moves } : {}),
    ...(scene.plays.has("choose") ? { chosen: held.chosen } : {}),
  };
}

/** How many the goal counts, figures of the drawing, bands or sticks' own; null where it counts none. */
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
  // A scene with no text plays lay on sticks alone, as it is read.
  const { lying, empty } = scene.sticks as Sticks;
  if (lying.includes(value as string) || held.laid.includes(value as string)) {
    return refuse("taken");
  }
  if (!empty.includes(value as string)) return refuse("no-place");
  const laid = [...held.laid, value as string].sort(byCodeUnits);
  return { ok: true, state: stateOf(scene, { ...held, laid }) };
}

/**
 * The state a stick laid or moved on a text leads to, one more counted, or its refusal. A count a
 * state from outside gives at the greatest safe integer stays there: one more is no number the
 * state's schema holds.
 */
function shifted(scene: Scene, held: Held, changed: Changed): Played<State> {
  if (!changed.ok) return refuse(changed.reason);
  const moves = held.moves < Number.MAX_SAFE_INTEGER ? held.moves + 1 : held.moves;
  return { ok: true, state: stateOf(scene, { ...held, layout: changed.layout, moves }) };
}

/** A stick of a text lifted and put elsewhere: the move is its two places, `{from, to}`. */
function move(scene: Scene, held: Held, value: unknown): Played<State> {
  const named = isObject(value) ? Object.keys(value) : [];
  if (!isObject(value) || named.length !== 2 || !named.every((n) => n === "from" || n === "to")) {
    return refuse("not-a-move");
  }
  // A scene plays move on a text alone, as it is read.
  const digits = scene.digits as Digits;
  return shifted(scene, held, moveStick(digits, held.layout, value.from, value.to));
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const operation = operationOf(Object.keys(m)[0]);
  if (operation === undefined) return refuse("not-a-move");
  if (!scene.plays.has(operation)) return refuse("op-not-in-scene");
  const held = heldOf(scene, state);
  const { picked, kept, chosen } = held;
  if ("lay" in m) {
    return scene.digits === null
      ? lay(scene, held, m.lay)
      : shifted(scene, held, layStick(scene.digits, held.layout, m.lay));
  }
  if ("move" in m) return move(scene, held, m.move);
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
  if (!inBox(scene, m.choose)) return refuse("not-in-box");
  return {
    ok: true,
    state: stateOf(scene, { ...held, chosen: chosen === m.choose ? null : m.choose }),
  };
}

function asks(scene: Scene): Ask<State> {
  const { figures, counted, stickCount, made } = scene;
  if (figures !== null) {
    return {
      key: "value",
      value: figures.length,
      witness: { figures: figures.map(({ pieces, corners }) => ({ pieces, corners })) },
    };
  }
  if (counted !== null) return { key: "value", value: counted.length, witness: { bands: counted } };
  if (stickCount !== null) return { key: "value", ...stickCount };
  if (made !== null) return { key: "parts", parts: [boxPart(made.thing)], witness: made.witness };
  return { key: "fewest" };
}

type Counted = Pick<Scene, "figures" | "counted" | "stickCount" | "made">;

const nothing: Counted = { figures: null, counted: null, stickCount: null, made: null };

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
  goal: Count,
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
 * The thing of the box one stick moved makes, read off the text: a number of a text of digits, a
 * sum that is true of a sum. Every stick is tried in every empty place of every symbol, and the
 * scene is one a learner can answer only where the box holds one thing so made and no more, and a
 * stick moved within one number makes it, as the scene's own move does. Undefined with its error
 * added where the box holds none, where it holds two, or where only a stick carried to another
 * number makes the one.
 */
function madeOf(scene: SceneRead, errors: SceneError[]): Made | undefined {
  // The goal is read on a text alone, beside a box.
  const digits = scene.digits as Digits;
  const sum = digits.text.includes("=");
  const things = sum
    ? scene.sums.map(({ id, sum: text }) => ({ thing: id, text }))
    : scene.box.map((number) => ({ thing: number, text: String(number) }));
  const made = oneMoves(digits)
    .filter(({ text }) => !sum || sumHolds(text))
    .flatMap(({ from, to, text, within }) =>
      things
        .filter((one) => one.text === text)
        .map(({ thing }) => ({ thing, within, witness: { move: { from, to }, text } })),
    );
  const [thing, ...more] = [...new Set(made.map((one) => one.thing))];
  const texts = [...new Set(made.map((one) => one.witness.text))].join(" and ");
  if (thing === undefined || more.length > 0) {
    errors.push({
      path: "/box",
      message:
        thing === undefined
          ? "a box that holds what one stick moved makes"
          : `a box that holds one thing a stick moved makes: it makes ${texts}`,
    });
    return undefined;
  }
  const own = made.find(({ within }) => within);
  if (own === undefined) {
    errors.push({
      path: "/goal/move-one",
      message: `a thing a stick moved within one number makes: only a stick carried to another number makes ${texts}`,
    });
    return undefined;
  }
  return { thing, witness: own.witness };
}

/**
 * What the goal counts or makes, as the scene is read; undefined with its error added where the
 * kind's limits do not hold the count, the sticks cut pieces it does not read, or one stick moved
 * makes no one thing of the box.
 */
function countedOf(
  scene: SceneRead,
  limit: number,
  workLimit: number,
  errors: SceneError[],
): Counted | undefined {
  const { goal } = scene;
  if (goal === null || "reach" in goal) return nothing;
  if ("moveOne" in goal) {
    const made = madeOf(scene, errors);
    return made === undefined ? undefined : { ...nothing, made };
  }
  if (scene.digits !== null) {
    // A text counts its sticks alone, as it is read.
    const symbols = countedSticks(scene.digits);
    return { ...nothing, stickCount: { value: symbols.flat().length, witness: { symbols } } };
  }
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
  const sizes = "sizes" in goal ? goal.sizes : undefined;
  if (sizes === undefined) return { ...nothing, figures };
  // A size no figure has is a slip of the author's: the goal would count none of it.
  const lacking = sizes.findIndex((size) => !figures.some(({ pieces }) => pieces.length === size));
  if (lacking !== -1) {
    errors.push({
      path: `/goal/count/sizes/${lacking}`,
      message: `a size of which the drawing holds a figure: none is made of ${sizes[lacking]} pieces`,
    });
    return undefined;
  }
  return { ...nothing, figures: figures.filter(({ pieces }) => sizes.includes(pieces.length)) };
}

/**
 * The moves of sticks the solver tries on a text: under a text to reach, those that bring the
 * sticks nearer to it, and under any other goal none, since no stick moved brings a state nearer
 * to a thing chosen. A state counts its moves, so every move listed leads to a new state, and a
 * state reached by a longer way than the fewest is outside the scene's graph.
 */
function stickMoves(scene: Scene, state: State): readonly Move[] {
  const { digits, goal } = scene;
  if (digits === null || goal === null || !("reach" in goal)) return [];
  const plays = { move: scene.plays.has("move"), lay: scene.plays.has("lay") };
  return towards(digits, layoutAt(scene, state), goal.reach, plays);
}

/**
 * The kind dots with its limits of states and of work, which hold the scene's own graph and the
 * graph of picks the count reads alike. It refuses what is no move, not-a-move; a move of an
 * operation the scene does not play, op-not-in-scene, a copy let go being of the operation keep;
 * a pick of no piece of the drawing, no-piece; a copy kept of no piece shaded, none-picked, or of
 * the pieces of a copy kept already, kept; a copy let go that the state does not hold, no-copy;
 * bands checked that are no list of one or more, or name one twice, not-a-move, or name what is
 * no band of the scene, no-band; a stick laid where one lies, taken, or on what is no empty place
 * of the scene and no place of its text, no-place; a stick lifted from a place that holds none,
 * no-stick, or put on a place of another number or of a sign, other-number; and a choice of a
 * thing the box lacks, not-in-box. A piece picked again is let go, and so are the thing chosen
 * and the very bands checked; a stick laid stays.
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
      const boxed = scene.box.length + scene.sums.length > 0;
      if (count !== null && boxed && count > maxNumber) {
        // No box can hold such a count, so the scene is told that, not that its box lacks it.
        return refused({
          path: "/box",
          message: `no box beside a count past ${maxNumber}, the greatest number a box holds`,
        });
      }
      if (count !== null && boxed && !scene.box.includes(count)) {
        return refused({ path: "/box", message: "a box that holds the count" });
      }
      return { ok: true, scene };
    },

    start: (scene: Scene): State =>
      stateOf(scene, {
        picked: [],
        kept: [],
        checked: [],
        laid: [],
        layout: scene.digits === null ? [] : given(scene.digits),
        moves: 0,
        chosen: null,
      }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each piece in the order of the numbers; the copy of the next figure of the count in order,
    // where the pieces shaded are it; each empty place with no stick laid, in the order of the
    // names' code units; the moves of a text's sticks towards the text to reach; then each thing
    // of the box in its order. No copy is let go, and no band is checked: a check lays what the
    // bands are and brings no state to the goal.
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
        ...stickMoves(scene, state),
        ...(scene.plays.has("choose")
          ? [...scene.box, ...scene.sums.map((sum) => sum.id)].map(
              (thing): Move => ({ choose: thing }),
            )
          : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      const { goal } = scene;
      if (goal !== null && "reach" in goal) return sameLayout(layoutAt(scene, state), goal.reach);
      const answer = scene.made?.thing ?? countOf(scene);
      if (answer === null) return false;
      return (
        chosenOf(scene, state) === answer ||
        (scene.figures !== null && everyFigure(scene.figures, keptOf(scene, state))) ||
        rowGrown(scene, state)
      );
    },

    asks,
  };
}
