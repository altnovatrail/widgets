// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. What a vector draws is read from its scene and the taps it plays, so a new
// member of the scene counts here with no change.
import { isObject } from "../../cores/json.js";
import type { CasesScene } from "../../kinds/tree/cases.js";
import type { Choices } from "../../kinds/tree/choices.js";
import { type Coins, HIDDEN } from "../../kinds/tree/coins.js";
import { tree } from "../../kinds/tree/index.js";
import type { Scene } from "../../kinds/tree/kind.js";
import type { Matches } from "../../kinds/tree/matches.js";
import { isTag } from "./layout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/tree/vectors/`. */
export const SAMPLE: readonly string[] = [
  "chance-6-fork.json",
  "chance-6-key-share.json",
  "chance-6-key-throws.json",
  "chance-6-key.json",
  "chance-6-riddle.json",
  "coins-4-fork.json",
  "coins-piggy-least.json",
  "count-in-groups-6-fork.json",
  "count-in-groups-6-key-fours.json",
  "count-in-groups-6-key-half.json",
  "count-in-groups-6-riddle.json",
  "enumeration-2-fork.json",
  "enumeration-castle-tree-house.json",
  "enumeration-missing-drawing-log-rock.json",
  "enumeration-paper-masks.json",
  "enumeration-two-of-five-stickers.json",
  "figure-counting-6-fork.json",
  "figure-counting-6-key-ends.json",
  "tree-coins-thousand.json",
  "tree-four-in-a-row.json",
  "tree-group-cases.json",
  "tree-guess-cases.json",
  "tree-lock-repeats.json",
  "tree-look.json",
  "tree-matches-fill.json",
  "tree-matches-fork.json",
  "tree-matches-key.json",
  "tree-places-eleven.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one. The list is empty once the panel draws them.
 */
export const UNDRAWN_SCENE: readonly string[] = [];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** Whether the panel draws every member the vector's scene names, which the engines then play. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/** What a move of equal cases plays to a state; null for a move of another mode. */
function casesPlayed(
  move: Record<string, unknown>,
  before: Record<string, unknown>,
  now: Record<string, unknown>,
): string | null {
  const grew = (member: string) => {
    const [was, is] = [before[member], now[member]].map((list) =>
      Array.isArray(list) ? list.length : 0,
    ) as [number, number];
    return is > was;
  };
  if ("swap" in move) return grew("joined") ? "a card joined" : "a card let go";
  if ("all" in move) return grew("joined") ? "every card joined" : "every card let go";
  if ("case" in move) return grew("opened") ? "a case opened" : "a case folded";
  if ("ends" in move) return "a case's number written";
  if ("lucky" in move) return grew("lucky") ? "a cell marked" : "a cell's mark taken";
  return "sum" in move ? "a sum marked" : null;
}

/** What a move plays to a state, read off the move and the state before it. */
function played(move: Record<string, unknown>, before: Record<string, unknown>, state: unknown) {
  if ("grow" in move) return "grow";
  if ("grow-all" in move) return "grow-all";
  const now = isObject(state) ? state : {};
  if ("take" in move) {
    // A coin of a holder is its holder and its place, "purse.3"; a kind of the strip has no dot.
    return String(move.take).includes(".") ? "a take" : "a take from the strip";
  }
  if ("guess" in move) return now.guess === null ? "a guess let go" : "guess";
  if ("keep" in move) return "keep";
  if ("suppose" in move) {
    const what = typeof move.suppose === "string" ? "claim" : "line";
    return now.supposed === null ? `a ${what} let go` : `a ${what} supposed`;
  }
  if ("open" in move) return "a place opened";
  if ("same" in move) return now.same === true ? "a set framed" : "a frame let go";
  if ("turn" in move) return "a match turned";
  if ("lay" in move) return "a table laid";
  const own = casesPlayed(move, before, now);
  if (own !== null) return own;
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a scene lays, each thing a few words: its choices — levels, one group or a map's roads —, a
 * label, each look of a thing, a friend's name under its picture, the ways and the order of one
 * group, whether a thing may stand twice in it and four may stand in a row, the leaves joined, tick
 * cells, the root alone or grown, the nodes alone that grow, options and those with pictures, the
 * goal by what it asks.
 */
function laid(scene: Scene, found: Set<string>): void {
  if (scene.coins !== null) {
    laidCoins(scene, scene.coins, found);
    return;
  }
  if (scene.choices !== null) {
    laidPlaces(scene, scene.choices, found);
    return;
  }
  if (scene.matches !== null) {
    laidMatches(scene, scene.matches, found);
    return;
  }
  if (scene.cases !== null) {
    laidCases(scene, scene.cases, found);
    return;
  }
  if (scene.roads !== null) found.add("a map's roads");
  else if (scene.group !== null)
    found.add(`one group of ${scene.group.ways}, order ${scene.order}`);
  else found.add(`levels ${scene.levels.length}`);
  if (scene.levels.some((level) => level.label !== null)) found.add("a label");
  for (const thing of scene.things.values()) {
    if (isTag(thing)) found.add("a name tag");
    else if ("picture" in thing) found.add(thing.name === undefined ? "a picture" : "a friend");
    else if ("card" in thing) found.add("a card");
    else found.add("shape" in thing ? "a shape" : "a bead");
  }
  if (scene.group?.repeat === true) found.add("a thing twice");
  if (scene.depth === 4 && scene.group !== null) found.add("four in a row");
  if (scene.ticks) found.add("tick cells");
  found.add(scene.grown.includes("root") ? "the root grown" : "the root alone");
  if (scene.grows !== null) found.add("nodes that grow alone");
  if (scene.options !== null) found.add("options");
  if (scene.options?.some((option) => option.things !== undefined)) found.add("an option's things");
  if (scene.goal !== null) found.add(`goal ${String(scene.goal.ways ?? "coins")}`);
}

/**
 * What a scene of coins lays, each thing a few words: each look of a holder, a holder's label, a
 * hidden coin, a coin of three figures, goods, the strip, the tray, the table of ways, options and
 * those that name a holder.
 */
function laidCoins(scene: Scene, coins: Coins, found: Set<string>): void {
  for (const holder of coins.holders) {
    found.add(`a holder ${holder.look}`);
    if (holder.label !== null) found.add("a holder's label");
    if (holder.coins.includes(HIDDEN)) found.add("a hidden coin");
  }
  const shown = [...coins.holders.flatMap((holder) => holder.coins), ...(coins.strip ?? [])];
  if (shown.some((coin) => coin !== HIDDEN && coin >= 100)) found.add("a coin of three figures");
  if (coins.goods.length > 0) found.add("goods");
  if (coins.strip !== null) found.add("the strip");
  if (coins.tray !== null) found.add("the tray");
  if (coins.table !== null) found.add("a table of ways");
  if (scene.options !== null) found.add("options");
  const ids = new Set(coins.holders.map((holder) => holder.id));
  if (scene.options?.some((option) => ids.has(option.id))) found.add("an option names a holder");
}

/** What a scene of places lays: its labels, choices by numbers, those used up, the button, the orders. */
function laidPlaces(scene: Scene, { places, named, orders }: Choices, found: Set<string>): void {
  found.add("places");
  if (places.some((place) => place.label !== null)) found.add("a place's label");
  if (!named) found.add("choices by numbers");
  if (places.some((place) => place.gone.length > 0)) found.add("a choice used up");
  if (scene.open || scene.same) found.add("a button of the places");
  if (orders > 1 && (scene.same || scene.suppose)) found.add("the orders of one set");
  if (scene.options !== null) found.add("options");
}

/** What a table of matches lays: teams by names, matches won at the start, and each thing told. */
function laidMatches(scene: Scene, matches: Matches, found: Set<string>): void {
  found.add("a table of matches");
  if ([...scene.things.values()].some(isTag)) found.add("a team by its name");
  if (matches.won) found.add("every match won");
  if (matches.results.size > 0) found.add("a result told");
  if (matches.told.points.size > 0) found.add("points told");
  if (matches.told.total !== null) found.add("a total told");
  if (matches.told.draws !== null) found.add("draws told");
  if (scene.options !== null) found.add("options");
}

/** What a scene of equal cases lays, by its mode: each form of its picture. */
function laidCases(scene: Scene, cases: CasesScene, found: Set<string>): void {
  if (cases.mode === "partners") {
    found.add(cases.dice === null ? `orders of ${cases.names.length} names` : "throws in pairs");
    if (cases.rules.length === 2) found.add("a second exchange");
    if (cases.plays.has("all")) found.add("a button that joins all");
    return;
  }
  if (cases.mode === "middle") {
    found.add(cases.towns ? "cases by towns" : "cases by digits");
    if (cases.plays.has("ends")) found.add("numbers to write at a case");
    if (cases.products) found.add("a case's product");
    return;
  }
  found.add("a table of throws");
  if (cases.drawn) found.add("two drawn at once");
  if (cases.writes !== null) found.add("a number in each cell");
  if (cases.played.size > 0) found.add("throws played");
  const tags = [...scene.things.values()].some(isTag);
  if (!cases.numbers) found.add(tags ? "sides by names" : "sides by pictures");
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each move
 * it plays to a state — a grow, a fork's grow-all, a choice, one in place of another and one let
 * go, a take from a holder or from the strip, a guess and one let go, a payment kept, a line
 * or a claim supposed and one let go, a place opened, a set framed and one let go, a match turned, a
 * table laid; of equal cases a card joined, a case opened, its number written and a cell marked, and
 * each let go. A vector the kind does not take, with no start, or whose scene the panel
 * does not draw draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = tree.read(vector.scene);
  if (!read.ok) return found;
  laid(read.scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
