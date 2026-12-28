// The kind cards: a scene of cards in groups, options and a table of signs, a tap that chooses a
// card or an option, lays the count an option names, lays a tile of the box in a gap and turns it,
// or tries the tile an option names, chooses a part of the circles or fills a part or a circle's
// total with a number of the box, writes beside a circle how many are outside it, or, in a fork,
// supposes the parts' counts by a way of the scene; a state of what is chosen, counted, laid,
// tried, filled, written and supposed; and a goal whose answer is the cards that meet it, a count
// of them, what the tiles' dots tell, read off the scene by the solver with no search, or the count
// in parts of the circles, worked out from the totals, or of those outside them. Its state graph is
// what a learner's taps can reach, which the search core still lays and holds within the kind's
// limits, so that a lesson's walkthrough leads to the answer by taps.
import { isObject } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import {
  circlesErrors,
  filledAnswer,
  filledOf,
  fillsGoal,
  isMissesGoal,
  isRegionsGoal,
  missedOf,
  partsOf,
  wayOf,
} from "./circles.js";
import { countJson, type Laid, lay } from "./counts.js";
import { type Answer, answer } from "./goal.js";
import {
  type Card,
  type CircleId,
  type Count,
  circleIds,
  type Scene as Given,
  gapsOf,
  readScene,
  type Way,
} from "./scene.js";
import {
  broken,
  fills,
  given,
  groupOf,
  type Lying,
  type Shows,
  sides,
  triedWay,
  turn,
} from "./tiles.js";

/** An option whose tap lays a count: its ID, the count as the move names it, and that move's key. */
export interface Counter {
  readonly id: string;
  readonly count: Count;
  readonly json: Json;
  readonly key: string;
}

/** A scene as the kind plays it: as read, with what a tap may choose, count, lay or try and the answer. */
export interface Scene extends Given {
  /** The IDs a tap chooses, in the scene's order: the cards of the groups chosen from, then the options. */
  readonly choosable: readonly string[];
  /** The options whose tap lays a count, in the scene's order. */
  readonly counters: readonly Counter[];
  /** The gaps of the scene's chains and rings, by their IDs, in the scene's order. */
  readonly gaps: readonly string[];
  /** The tiles of the box a tap lays in a gap, by their IDs, none where the scene lays none. */
  readonly box: readonly string[];
  /** The tiles the options try, by their cards' IDs, in the scene's order. */
  readonly tries: readonly string[];
  readonly answer: Answer | null;
}

/**
 * What is chosen, by the IDs of the cards and options, sorted by UTF-16 code units; where a tap has
 * laid a count, the count, as the move names it; the tile of the box laid in each gap that holds
 * one, by the gap's ID; the tile tried in the gap; the number filled in each slot of the circles;
 * the circles beside which a tap has written how many are outside them; and the way their parts are
 * supposed. A state leaves out each member but the first that it holds
 * nothing of.
 */
export type State = {
  readonly chosen: readonly string[];
  readonly counted?: Json;
  readonly laid?: { readonly [gap: string]: Lying };
  readonly tried?: string;
  readonly filled?: { readonly [slot: string]: number };
  readonly missed?: readonly CircleId[];
  readonly supposed?: Way;
};

/**
 * A tap on a card or an option, by its ID; a tap that lays the count an option names; a tile of the
 * box laid in a gap as it lies; the tile in a gap turned round; a tile tried in the gap; a number
 * filled in a slot of the circles; a tap on a circle's name, which writes beside it how many are
 * outside it; or the circles' parts supposed by a way of the scene.
 */
export type Move =
  | { readonly choose: string }
  | { readonly count: Json }
  | { readonly place: { readonly at: string; readonly card: string } }
  | { readonly turn: { readonly at: string } }
  | { readonly try: { readonly card: string } }
  | { readonly fill: { readonly at: string; readonly number: number } }
  | { readonly miss: CircleId }
  | { readonly suppose: Way };

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/** The key of a count as JSON, none where it is no JSON a key takes. */
function keyOf(value: unknown): string | undefined {
  try {
    return canonicalKey(value as Json);
  } catch {
    return undefined;
  }
}

/**
 * What a state holds of what may be chosen, each once and sorted: a state reported from outside the
 * kind may hold an ID twice, out of order, or one no tap chooses, and the rules count no such item.
 */
function chosen(scene: Scene, state: State): string[] {
  const held = Array.isArray(state.chosen) ? state.chosen : [];
  return scene.choosable.filter((id) => held.includes(id)).sort(byCodeUnits);
}

/** The option whose count the state has laid, none where it has laid no count the scene names. */
export function counter(scene: Scene, state: State): Counter | undefined {
  if (state.counted === undefined) return undefined;
  const key = keyOf(state.counted);
  return scene.counters.find((c) => c.key === key);
}

/**
 * The tile of the box laid in each gap, by the gap's ID, in the scene's order of gaps: a state from
 * outside the kind may name a gap or a tile the scene does not, or one tile in two gaps, and the
 * rules count no such item, a tile only in the first gap that holds it.
 */
export function lying(scene: Scene, state: State): ReadonlyMap<string, Lying> {
  const found = new Map<string, Lying>();
  const laid: unknown = state.laid;
  if (!isObject(laid)) return found;
  for (const gap of scene.gaps) {
    const held: unknown = Object.hasOwn(laid, gap) ? laid[gap] : undefined;
    if (
      isObject(held) &&
      typeof held.card === "string" &&
      scene.box.includes(held.card) &&
      typeof held.turned === "boolean" &&
      ![...found.values()].some((lies) => lies.card === held.card)
    ) {
      found.set(gap, { card: held.card, turned: held.turned });
    }
  }
  return found;
}

/** The tile the state has tried, none where it has tried no tile an option names. */
const triedOf = (scene: Scene, state: State): string | undefined =>
  typeof state.tried === "string" && scene.tries.includes(state.tried) ? state.tried : undefined;

/** Every card of the scene by its ID. */
const cardOf = (scene: Given, id: string): Card | undefined =>
  scene.groups.flatMap((group) => group.cards).find((card) => card.id === id);

/**
 * The halves a state shows of each tile: a gap shows the tile laid in it, or tried, the way round
 * it lies there; every other tile shows itself.
 */
export function shows(scene: Scene, state: State): Shows {
  const laid = lying(scene, state);
  const tile = trial(scene, state);
  return (card) => {
    if (tile !== null && card.id === tile.gap) return turn(given(tile.tile), tile.turned);
    const held = laid.get(card.id);
    const box = held === undefined ? undefined : cardOf(scene, held.card);
    return held === undefined || box === undefined ? given(card) : turn(given(box), held.turned);
  };
}

/** The tile tried in the gap: its card, the way round it is laid and the joints it rings. */
export interface Tried {
  readonly gap: string;
  readonly card: string;
  readonly turned: boolean;
  readonly rings: readonly string[];
}

/** A tile tried: the gap, the box's card, the tile and the way round it is laid. */
function trial(
  scene: Scene,
  state: State,
): { readonly gap: string; readonly tile: Card; readonly turned: boolean } | null {
  const id = triedOf(scene, state);
  const gap = scene.gaps[0];
  const tile = id === undefined ? undefined : cardOf(scene, id);
  const at = gap === undefined ? undefined : cardOf(scene, gap);
  if (tile === undefined || gap === undefined || at === undefined) return null;
  return { gap, tile, turned: triedWay(given(tile), sides(scene, at, given).left) };
}

/**
 * The tile a state tries in the gap, faded there: the way round its first half meets the half on
 * the gap's left where one way does, else as it lies, and each joint of the gap's chain or ring
 * whose halves then differ, which the panel rings; none where it tries none.
 */
export function tried(scene: Scene, state: State): Tried | null {
  const tile = trial(scene, state);
  if (tile === null) return null;
  const group = groupOf(scene, tile.gap);
  return {
    gap: tile.gap,
    card: tile.tile.id,
    turned: tile.turned,
    rings: group === null ? [] : broken(group, shows(scene, state)),
  };
}

/**
 * What the panel writes on the cards in a state: the numbers of the count laid, or, where taps
 * number, the cards chosen in the scene's order, group by group, whatever the order of the taps;
 * none where neither is.
 */
export function laid(scene: Scene, state: State): Laid {
  const count = counter(scene, state);
  if (count !== undefined) return lay(scene, count.count);
  if (scene.choose?.number !== true) return { numbered: [], faded: [] };
  const held = chosen(scene, state);
  const cards = scene.groups.flatMap((group) => group.cards.map((card) => card.id));
  return { numbered: cards.filter((id) => held.includes(id)), faded: [] };
}

/**
 * Whether the cards a tap chooses may be a count's answer: not for a goal of kinds, whose cards are
 * the first of each kind, which a count laid picks and a learner's taps need not.
 */
const byCards = (scene: Given): boolean =>
  !(scene.goal !== null && "counts" in scene.goal && scene.goal.counts.form === "kinds");

/** The cards a count numbers, sorted, as a goal of counts compares them with its answer. */
const numbered = (scene: Given, count: Count): string[] =>
  [...lay(scene, count).numbered].sort(byCodeUnits);

/** Whether the scene's goal asks which tile fills the gap, so that laying it there answers it. */
const asksFits = (scene: Given): boolean =>
  scene.goal !== null && "domino" in scene.goal && scene.goal.domino.form === "fits";

/** Whether the gap holds the one tile that fills it, the right way round. */
function placed(scene: Scene, state: State): boolean {
  const found = scene.answer;
  const gap = scene.gaps[0];
  const at = gap === undefined ? undefined : cardOf(scene, gap);
  if (found?.parts.length !== 1 || gap === undefined || at === undefined) return false;
  const held = lying(scene, state).get(gap);
  const tile = held === undefined ? undefined : cardOf(scene, held.card);
  if (held === undefined || tile === undefined || held.card !== found.parts[0]) return false;
  const { left, right } = sides(scene, at, given);
  return fills(given(tile), held.turned, left, right);
}

/** The members a state keeps beside what is chosen, as the rules read them. */
function kept(scene: Scene, state: State): Omit<State, "chosen"> {
  const count = counter(scene, state);
  const laid = lying(scene, state);
  const tile = triedOf(scene, state);
  const filled = filledOf(scene.circles, state.filled);
  const missed = missedOf(scene.circles, state.missed);
  const way = wayOf(scene.circles, state.supposed);
  return {
    ...(count === undefined ? {} : { counted: count.json }),
    ...(laid.size === 0 ? {} : { laid: Object.fromEntries(laid) }),
    ...(tile === undefined ? {} : { tried: tile }),
    ...(filled.size === 0 ? {} : { filled: Object.fromEntries(filled) }),
    ...(missed.length === 0 ? {} : { missed }),
    ...(way === null ? {} : { supposed: way }),
  };
}

/**
 * A number of the box filled in a part or a circle's total, in place of the one there; the same
 * number again takes it back, as a second tap lets a choice go.
 */
function playFill(scene: Scene, state: State, value: unknown): Played<State> {
  if (!isObject(value) || Object.keys(value).length !== 2)
    return { ok: false, reason: "not-a-move" };
  const { at, number } = value;
  if (typeof at !== "string" || typeof number !== "number")
    return { ok: false, reason: "not-a-move" };
  const circles = scene.circles;
  const named =
    circles === null ? [] : [...circleIds.slice(0, circles.sets.length), ...partsOf(circles)];
  if (!(named as readonly string[]).includes(at)) return { ok: false, reason: "no-part" };
  const fill = circles?.fill;
  if (fill === null || fill === undefined || !fill.at.includes(at)) {
    return { ok: false, reason: "not-fillable" };
  }
  if (!fill.numbers.includes(number)) return { ok: false, reason: "not-in-box" };
  const now = { chosen: chosen(scene, state), ...kept(scene, state) };
  const filled = new Map(filledOf(circles, state.filled));
  if (filled.get(at) === number) filled.delete(at);
  else filled.set(at, number);
  const { filled: _, ...rest } = now;
  const order = fill.at.filter((slot) => filled.has(slot));
  return {
    ok: true,
    state:
      order.length === 0
        ? rest
        : {
            ...rest,
            filled: Object.fromEntries(order.map((slot) => [slot, filled.get(slot) as number])),
          },
  };
}

/**
 * The parts supposed by a way of the scene, in place of the way before; the same way again takes
 * it back. It lays the counts beside whatever the state holds, and answers nothing.
 */
function playSuppose(scene: Scene, state: State, value: unknown): Played<State> {
  if (!isObject(value)) return { ok: false, reason: "not-a-move" };
  const way = wayOf(scene.circles, value);
  if (way === null) return { ok: false, reason: "not-supposable" };
  const { supposed: before, ...rest } = { chosen: chosen(scene, state), ...kept(scene, state) };
  return { ok: true, state: before === way ? rest : { ...rest, supposed: way } };
}

/**
 * How many are outside a circle, written beside it by a tap on its name. A second tap leaves it: it
 * is read off the circle and the box, not chosen, so there is nothing to take back, and a tap
 * astray on a later step must not wipe what the step before wrote.
 */
function playMiss(scene: Scene, state: State, value: unknown): Played<State> {
  if (typeof value !== "string") return { ok: false, reason: "not-a-move" };
  const circles = scene.circles;
  const own = circles === null ? [] : circleIds.slice(0, circles.sets.length);
  const at = own.find((id) => id === value);
  if (at === undefined) return { ok: false, reason: "no-part" };
  if (circles?.miss == null) return { ok: false, reason: "not-missable" };
  const { supposed, ...now } = { chosen: chosen(scene, state), ...kept(scene, state) };
  const missed = missedOf(circles, [...(now.missed ?? []), at]);
  return {
    ok: true,
    state: { ...now, missed, ...(supposed === undefined ? {} : { supposed }) },
  };
}

/** A member of a move: an object of the members named, each a string, or a boolean where asked. */
function args(value: unknown, names: readonly string[]): Readonly<Record<string, string>> | null {
  if (!isObject(value) || Object.keys(value).length !== names.length) return null;
  const read: Record<string, string> = {};
  for (const name of names) {
    const member: unknown = value[name];
    if (typeof member !== "string") return null;
    read[name] = member;
  }
  return read;
}

/**
 * The moves of tiles: place lays a tile of the box in a gap as it lies, in place of the one there;
 * turn turns the tile laid in a gap round; try tries a tile an option names in the gap, a second
 * try of the same tile taking it back.
 */
function playTiles(
  scene: Scene,
  state: State,
  m: Readonly<Record<string, unknown>>,
): Played<State> {
  const now = { chosen: chosen(scene, state), ...kept(scene, state) };
  const known = (id: string) => cardOf(scene, id) !== undefined;
  if (Object.hasOwn(m, "try")) {
    const a = args(m.try, ["card"]);
    if (a === null) return { ok: false, reason: "not-a-move" };
    if (!known(a.card as string)) return { ok: false, reason: "no-part" };
    if (!scene.tries.includes(a.card as string)) return { ok: false, reason: "not-triable" };
    const { tried: before, ...rest } = now;
    return { ok: true, state: before === a.card ? rest : { ...rest, tried: a.card as string } };
  }
  const a = Object.hasOwn(m, "place") ? args(m.place, ["at", "card"]) : args(m.turn, ["at"]);
  if (a === null) return { ok: false, reason: "not-a-move" };
  const at = a.at as string;
  if (!known(at) || (a.card !== undefined && !known(a.card)))
    return { ok: false, reason: "no-part" };
  if (scene.box.length === 0) return { ok: false, reason: "not-placeable" };
  if (!scene.gaps.includes(at)) return { ok: false, reason: "not-a-gap" };
  const laid = new Map(lying(scene, state));
  if (a.card !== undefined) {
    if (!scene.box.includes(a.card)) return { ok: false, reason: "not-in-box" };
    // A tile lies in one gap at a time: laid in another, it leaves the first.
    for (const [gap, held] of laid) if (held.card === a.card) laid.delete(gap);
    laid.set(at, { card: a.card, turned: false });
  } else {
    const held = laid.get(at);
    if (held === undefined) return { ok: false, reason: "not-laid" };
    laid.set(at, { card: held.card, turned: !held.turned });
  }
  const order = scene.gaps.filter((gap) => laid.has(gap));
  return {
    ok: true,
    state: { ...now, laid: Object.fromEntries(order.map((gap) => [gap, laid.get(gap) as Lying])) },
  };
}

/**
 * The kind cards with its limits of states and of work. A move refuses what is no tap, not-a-move;
 * an ID of no card and no option of the scene, no-part; one the scene does not let a tap choose,
 * not-choosable; a count no option of the scene names, not-countable; a tile laid or turned where
 * the scene lays none, not-placeable, on a card that is no gap, not-a-gap, from outside the box,
 * not-in-box, or turned where none is laid, not-laid; a tile no option tries, not-triable; a
 * number written in a slot the scene does not fill, not-fillable, or one its box lacks, not-in-box;
 * those outside a circle written where the scene lets no tap write them, not-missable; and parts
 * supposed by no way of the scene, not-supposable.
 */
export function cardsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      const from = scene.groups.filter((group) => scene.choose?.from.includes(group.id));
      const choosable =
        scene.choose === null
          ? []
          : [
              ...from.flatMap((group) => group.cards.map((card) => card.id)),
              ...(scene.choose.regions && scene.circles !== null ? partsOf(scene.circles) : []),
              ...(scene.choose.options ? scene.options : [])
                .filter((option) => option.count === null && option.try === null)
                .map((option) => option.id),
            ];
      const counters = scene.options.flatMap((option): Counter[] => {
        if (option.count === null) return [];
        const json = countJson(option.count);
        return [{ id: option.id, count: option.count, json, key: canonicalKey(json) }];
      });
      const gaps = gapsOf(scene.groups).map((card) => card.id);
      const box =
        scene.place === null
          ? []
          : (scene.groups.find((g) => g.id === scene.place?.box)?.cards ?? []).map((c) => c.id);
      const tries = scene.options.flatMap((option) => (option.try === null ? [] : [option.try]));
      const laidWrong = circlesErrors(scene);
      if (laidWrong.length > 0) return { ok: false, errors: laidWrong };
      const found = answer(scene);
      if (found !== null && "refused" in found) {
        return { ok: false, errors: [{ path: "/goal", message: found.refused }] };
      }
      const fills = scene.circles?.fill !== null && scene.circles?.fill !== undefined;
      const taps = scene.choose !== null || counters.length > 0 || box.length > 0 || fills;
      // A goal of parts is met by the option of its count chosen, or by its parts filled; a count
      // the givens leave open is no answer a tap holds.
      if (found !== null && taps && isRegionsGoal(scene.goal)) {
        const byChoice = found.option !== null && choosable.includes(found.option);
        const byFill = found.untold !== true && fillsGoal(scene, scene.goal);
        if (!byChoice && !byFill) {
          const message =
            found.untold === true
              ? "a count the givens tell, where a tap answers the goal"
              : "a goal whose count a tap chooses or fills";
          return { ok: false, errors: [{ path: "/goal", message }] };
        }
        return {
          ok: true,
          scene: { ...scene, choosable, counters, gaps, box, tries, answer: found },
        };
      }
      // A scene of taps is met by taps alone: its answer is what a tap chooses, one where a tap
      // chooses one, and never none, which the scene's own state would meet before any tap; or the
      // cards a count an option names numbers; or the option that names a count's number; or the
      // one tile that fills the gap, laid there. A tile tried is a supposition, never an answer.
      // Those outside the circles a goal adds are written by taps on their names, whatever else is.
      const written = isMissesGoal(scene.goal);
      if (
        found !== null &&
        !written &&
        (scene.choose !== null || counters.length > 0 || box.length > 0)
      ) {
        const byChoice =
          scene.choose !== null &&
          ((byCards(scene) &&
            found.parts.length > 0 &&
            (scene.choose.many || found.parts.length === 1) &&
            found.parts.every((id) => choosable.includes(id))) ||
            (found.option !== null && choosable.includes(found.option)));
        const byCount =
          found.value !== null &&
          found.parts.length > 0 &&
          counters.some((c) => sameList(numbered(scene, c.count), found.parts));
        const byPlace =
          asksFits(scene) && found.parts.length === 1 && box.includes(found.parts[0] as string);
        if (!byChoice && !byCount && !byPlace) {
          const message =
            box.length > 0
              ? "a goal whose answer a tap chooses or lays in the gap"
              : counters.length > 0
                ? "a goal whose answer a tap chooses or a count lays"
                : scene.choose?.many === true
                  ? "a goal whose answer is cards a tap chooses, at least one"
                  : "a goal whose answer is one card a tap chooses";
          return { ok: false, errors: [{ path: "/goal", message }] };
        }
      }
      return {
        ok: true,
        scene: { ...scene, choosable, counters, gaps, box, tries, answer: found },
      };
    },

    start: (): State => ({ chosen: [] }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return { ok: false, reason: "not-a-move" };
      if (Object.hasOwn(m, "place") || Object.hasOwn(m, "turn") || Object.hasOwn(m, "try")) {
        return playTiles(scene, state, m);
      }
      if (Object.hasOwn(m, "fill")) return playFill(scene, state, m.fill);
      if (Object.hasOwn(m, "miss")) return playMiss(scene, state, m.miss);
      if (Object.hasOwn(m, "suppose")) return playSuppose(scene, state, m.suppose);
      const rest = kept(scene, state);
      const { counted: before, ...keep } = rest;
      if (Object.hasOwn(m, "count")) {
        if (!isObject(m.count)) return { ok: false, reason: "not-a-move" };
        const key = keyOf(m.count);
        const option = scene.counters.find((c) => c.key === key);
        if (option === undefined) return { ok: false, reason: "not-countable" };
        // A second tap on the count laid takes it back, as a second tap lets a choice go.
        const now = chosen(scene, state);
        const same = before !== undefined && keyOf(before) === option.key;
        return {
          ok: true,
          state: same ? { chosen: now, ...keep } : { chosen: now, counted: option.json, ...keep },
        };
      }
      if (typeof m.choose !== "string") return { ok: false, reason: "not-a-move" };
      const id = m.choose;
      const known =
        scene.options.some((option) => option.id === id) ||
        cardOf(scene, id) !== undefined ||
        (scene.circles !== null &&
          (
            [
              ...circleIds.slice(0, scene.circles.sets.length),
              ...partsOf(scene.circles),
            ] as readonly string[]
          ).includes(id));
      if (!known) return { ok: false, reason: "no-part" };
      if (!scene.choosable.includes(id)) return { ok: false, reason: "not-choosable" };
      const now = chosen(scene, state);
      // One choice leaves whatever else a state from outside the kind held.
      const many = scene.choose?.many === true;
      const next = now.includes(id)
        ? many
          ? now.filter((held) => held !== id)
          : []
        : many
          ? [...now, id].sort(byCodeUnits)
          : [id];
      return {
        ok: true,
        state: { chosen: next, ...rest },
      };
    },

    // A goal of those outside the circles reads what the taps on their names write and none of the
    // circles' numbers and ways, every other goal those and not what the names write: the moves
    // list what the goal reads, so that either graph stays as small as it is without the other's.
    moves: (scene: Scene): readonly Move[] => [
      ...scene.choosable.map((id) => ({ choose: id })),
      ...scene.counters.map((c) => ({ count: c.json })),
      ...scene.gaps.flatMap((at) => [
        ...scene.box.map((card) => ({ place: { at, card } })),
        ...(scene.box.length > 0 ? [{ turn: { at } }] : []),
      ]),
      ...scene.tries.map((card) => ({ try: { card } })),
      ...(isMissesGoal(scene.goal)
        ? circleIds.slice(0, scene.circles?.sets.length).map((at) => ({ miss: at }))
        : [
            ...(scene.circles?.fill?.at ?? []).flatMap((at) =>
              (scene.circles?.fill?.numbers ?? []).map((number) => ({ fill: { at, number } })),
            ),
            ...(scene.circles?.suppose ?? []).map((way) => ({ suppose: way })),
          ]),
    ],

    graphState(scene: Scene, state: State): State {
      if (isMissesGoal(scene.goal)) {
        const { filled, supposed, ...read } = state;
        return filled === undefined && supposed === undefined ? state : read;
      }
      const { missed, ...read } = state;
      return missed === undefined ? state : read;
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      // A scene only for the pen has nothing a state could hold chosen, counted or laid.
      const found = scene.answer;
      if (isMissesGoal(scene.goal)) {
        const missed = missedOf(scene.circles, state.missed);
        const option = found?.option ?? null;
        return (
          (option !== null && sameList(chosen(scene, state), [option])) ||
          scene.goal.misses.every((at) => missed.includes(at))
        );
      }
      const fills = scene.circles?.fill !== null && scene.circles?.fill !== undefined;
      if (
        found === null ||
        found.untold === true ||
        (scene.choosable.length === 0 &&
          scene.counters.length === 0 &&
          scene.box.length === 0 &&
          !fills)
      ) {
        return false;
      }
      const now = chosen(scene, state);
      if (isRegionsGoal(scene.goal) && found.value !== null) {
        return (
          (found.option !== null && sameList(now, [found.option])) ||
          filledAnswer(
            scene,
            scene.goal,
            filledOf(scene.circles, state.filled),
            found.value,
            // A bound's witness is one way of reaching it, which tells no part.
            scene.goal.bound === null ? (found.witness.regions ?? null) : null,
          )
        );
      }
      if (found.value === null) {
        // Where a tile lies in the gap, the gap shows the answer, whatever is chosen.
        const gap = scene.gaps[0];
        if (asksFits(scene) && gap !== undefined && lying(scene, state).has(gap)) {
          return placed(scene, state);
        }
        return sameList(now, found.parts);
      }
      // A count's state holds the cards counted, numbered by a count laid or chosen, or the option
      // that names its number chosen; a count of none is met by no state.
      const laid = counter(scene, state);
      const counted = found.parts.length > 0;
      return (
        (counted && laid !== undefined && sameList(numbered(scene, laid.count), found.parts)) ||
        (counted && byCards(scene) && sameList(now, found.parts)) ||
        (found.option !== null && sameList(now, [found.option]))
      );
    },

    asks: (scene: Scene): Ask<State> =>
      scene.answer === null
        ? { key: "fewest" }
        : scene.answer.untold === true
          ? { key: "untold", witness: scene.answer.witness }
          : scene.answer.value !== null
            ? { key: "value", value: scene.answer.value, witness: scene.answer.witness }
            : { key: "parts", parts: scene.answer.parts, witness: scene.answer.witness },
  };
}
