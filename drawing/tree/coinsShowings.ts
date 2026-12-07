// The solver's showings on the panel of tree in the mode of coins, worked out with no DOM. The
// counting on of a holder: each coin, biggest first, a green badge with the money so far. The ways
// to pay a price exactly: the payments of the solver's state graph that make the price, each once
// as the tray lays it, a row of coins each under the options, biggest first, the rows of the fewest
// coins ringed. The answer: of the fewest coins, the payment of the fewest faded in the tray's
// slots past the coins taken and the money counted on in the slots, or its coins ringed in their
// holders where there is no tray; of the hidden coins, their value in a badge on each; of the goals
// read off the holders, the counting on of the holders they read and the holder that answers; and
// the option of the answer ringed. The parts laid under a showing say it.

import type { Json } from "../../cores/kind.js";
import {
  type Coins,
  coinPart,
  countOf,
  HIDDEN,
  paidBy,
  type Taken,
} from "../../kinds/tree/coins.js";
import { type Move, type Scene, type State, takenIn } from "../../kinds/tree/kind.js";
import { optionPart } from "../../kinds/tree/scene.js";
import type { Solved } from "../../shell/widget.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { type CoinsLayout, coinAt, type LaidCoin, slotPart } from "./coinsLayout.js";
import { inTray, takenPlaces } from "./coinsShown.js";
import { BADGE, badgeOf, NOTHING, type Showing } from "./showings.js";
import { coinsShownLook, type Language } from "./text.js";

/** What the solver computes at the state now, asked only where a showing needs it. */
export type Solver = () => Solved<State, Move>;

/** The most ways to pay a showing lays: past them the rows would pass a phone's screen. */
export const MOST_WAYS = 6;

/** A row of the ways to pay, by its place from 1: no part, only what a showing rings. */
export const rowPart = (n: number): string => `way-${n}`;

/**
 * The counting on of a holder's coins, or of every holder's where none is named. Refused on a
 * scene of ways, `no-coins`; for a holder the scene lacks or a scene with none, `no-holder`; where
 * a holder counted has a hidden coin, `hidden`, as its money is not known.
 */
export function countShown(scene: Scene, holder: string | undefined): Showing | string {
  const coins = scene.coins;
  if (coins === null) return "no-coins";
  const counted =
    holder === undefined ? coins.holders : coins.holders.filter((h) => h.id === holder);
  if (counted.length === 0) return "no-holder";
  if (counted.some((h) => h.coins.includes(HIDDEN))) return "hidden";
  return { ...NOTHING, counted: counted.map((h) => h.id) };
}

/**
 * A way to pay: its coins as the tray lays them, biggest first, and each payment of the graph that
 * takes them, by the coins taken of each holder — two holders may give a coin of one value.
 */
interface Way {
  readonly coins: readonly number[];
  readonly payments: readonly Taken[];
}

/** Two rows of coins in order, biggest first: by the first coin where they differ, else the shorter. */
function byCoins(a: readonly number[], b: readonly number[]): number {
  const k = Math.min(a.length, b.length);
  const i = a.slice(0, k).findIndex((coin, j) => coin !== b[j]);
  return i < 0 ? a.length - b.length : (b[i] as number) - (a[i] as number);
}

/**
 * Every way to pay the price of a goal of the fewest coins exactly, read off the solver's state
 * graph — every payment the holders, the strip and the tray allow —, each once as the tray lays it,
 * biggest first, in that order. Refused where the goal names no price, `no-price`, and where the
 * solver has no graph, by its reason.
 */
function waysToPay(scene: Scene, coins: Coins, solver: Solver): readonly Way[] | string {
  const goal = scene.goal;
  const price = goal?.coins === "fewest" ? goal.price : null;
  if (price === null) return "no-price";
  const solved = solver();
  if (!solved.ok) return solved.reason;
  const found = new Map<string, { coins: number[]; payments: Taken[] }>();
  for (const layer of solved.answers.layers) {
    for (const { state } of layer) {
      const taken = takenIn(coins, state);
      if (paidBy(taken) !== price) continue;
      const list = inTray(taken);
      const key = list.join(",");
      const way = found.get(key) ?? { coins: list, payments: [] };
      way.payments.push(taken);
      found.set(key, way);
    }
  }
  return [...found.values()].sort((a, b) => byCoins(a.coins, b.coins));
}

/** The fewest coins of the ways. */
const fewestOf = (ways: readonly Way[]): number => Math.min(...ways.map((way) => way.coins.length));

/**
 * The ways to pay the price exactly, a row each, the rows of the fewest coins ringed. Refused on a
 * scene of ways, `no-coins`; where the goal names no price, `no-price`; where no way pays it,
 * `no-ways`; past `MOST_WAYS` ways, `too-many`; and where the solver has no graph, by its reason.
 */
export function coinWaysShown(scene: Scene, solver: Solver): Showing | string {
  if (scene.coins === null) return "no-coins";
  const ways = waysToPay(scene, scene.coins, solver);
  if (typeof ways === "string") return ways;
  if (ways.length === 0) return "no-ways";
  if (ways.length > MOST_WAYS) return "too-many";
  const fewest = fewestOf(ways);
  return {
    ...NOTHING,
    rows: ways.map((way) => way.coins),
    framed: ways.flatMap((way, i) => (way.coins.length === fewest ? [rowPart(i + 1)] : [])),
  };
}

/** Whether a list of coins is among another's: no value more often. */
const among = (list: readonly number[], of: readonly number[]): boolean =>
  list.every((coin) => countOf(list, coin) <= countOf(of, coin));

/** The coins of a list less those of another, each value as often as the other has it. */
function less(list: readonly number[], taken: readonly number[]): number[] {
  const left = [...taken];
  return list.filter((coin) => {
    const i = left.indexOf(coin);
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
}

/**
 * The answer of the fewest coins: the first payment of the fewest, biggest first, that holds the
 * coins taken, holder by holder. With a tray, its coins the tray lacks faded in the slots past
 * those taken, the slots counting the money on; with none, its coins still to take ringed in their
 * holders. The option of its count ringed. Refused where no way pays the price, `no-answer`, and
 * where no payment of the fewest holds the coins taken, `other-payment`: undo shows the way back.
 */
function fewestAnswer(scene: Scene, coins: Coins, state: State, solver: Solver): Showing | string {
  const ways = waysToPay(scene, coins, solver);
  if (typeof ways === "string") return ways;
  if (ways.length === 0) return "no-answer";
  const fewest = fewestOf(ways);
  const taken = takenIn(coins, state);
  const holds = (payment: Taken): boolean =>
    [...taken].every(([id, list]) => among(list, payment.get(id) ?? []));
  const best = ways
    .filter((way) => way.coins.length === fewest)
    .flatMap((way) => way.payments.map((payment) => ({ coins: way.coins, taken: payment })))
    .find((payment) => holds(payment.taken));
  if (best === undefined) return "other-payment";
  const option = scene.options?.some((o) => o.id === String(fewest)) === true;
  const framed = option ? [optionPart(String(fewest))] : [];
  if (coins.tray !== null) {
    return { ...NOTHING, faded: less(best.coins, inTray(taken)), tally: true, framed };
  }
  const still = coins.holders.flatMap((holder) => {
    const now = takenPlaces(holder, taken.get(holder.id) ?? []);
    return [...takenPlaces(holder, best.taken.get(holder.id) ?? [])]
      .filter((place) => !now.has(place))
      .sort((a, b) => a - b)
      .map((place) => coinPart(holder.id, place));
  });
  return { ...NOTHING, framed: [...still, ...framed] };
}

/**
 * The answer of a goal of coins at a state: of `fewest` as `fewestAnswer` lays it; of `missing`
 * the hidden coins' value; of a goal read off the holders, the counting on of those it reads, the
 * holder of the most or the least ringed; and the option that answers ringed. Refused on a scene
 * of ways, `no-coins`, and with no goal, `no-goal`.
 */
export function coinsAnswer(scene: Scene, state: State, solver: Solver): Showing | string {
  const { coins, goal } = scene;
  if (coins === null) return "no-coins";
  if (goal?.coins === undefined) return "no-goal";
  if (goal.coins === "fewest") return fewestAnswer(scene, coins, state, solver);
  const option = scene.answering === null ? [] : [optionPart(scene.answering)];
  if (goal.coins === "missing") return { ...NOTHING, value: scene.count, framed: option };
  const holders = (scene.witness?.holders ?? {}) as { readonly [id: string]: Json };
  return {
    ...NOTHING,
    counted: Object.keys(holders),
    framed: [...(scene.holder === null ? [] : [scene.holder]), ...option],
  };
}

/** A holder's coins in the order they are counted on: biggest first, then in their places. */
const countedOrder = (coins: readonly LaidCoin[]): LaidCoin[] =>
  [...coins].sort((a, b) => (b.coin as number) - (a.coin as number) || a.place - b.place);

/** The money counted on to each coin of the holders counted, and to each slot where the tray counts. */
function countedTo(l: CoinsLayout, tray: readonly number[], showing: Showing): Map<string, number> {
  const money = new Map<string, number>();
  for (const id of showing.counted) {
    let sum = 0;
    for (const c of countedOrder(l.holders.find((h) => h.holder.id === id)?.coins ?? [])) {
      sum += c.coin as number;
      money.set(c.id, sum);
    }
  }
  if (showing.tally) {
    let sum = 0;
    for (const [i, coin] of [...tray, ...showing.faded].entries()) {
      sum += coin;
      money.set(slotPart(i + 1), sum);
    }
  }
  return money;
}

/**
 * A coin's box moved up and right by half a badge's height, so that a badge at its top right
 * straddles the disc's corner and leaves the coin's number in sight.
 */
const cornered = (box: Box, size: number): Box => ({
  ...box,
  x: box.x + 0.7 * size,
  y: box.y - 0.7 * size,
});

/** The boxes of the parts a showing of coins lays on, by their IDs: each coin's and each slot's. */
const boxesOf = (l: CoinsLayout): Map<string, Box> =>
  new Map([
    ...l.holders.flatMap((h) => h.coins.map((c) => [c.id, c.box] as const)),
    ...l.slots.map((box, i) => [slotPart(i + 1), box] as const),
  ]);

/** The value the showing lays on each hidden coin, by its part. */
const valueOn = (l: CoinsLayout, showing: Showing): Map<string, number> =>
  new Map(
    showing.value === null
      ? []
      : l.holders.flatMap((h) =>
          h.coins.filter((c) => c.coin === HIDDEN).map((c) => [c.id, showing.value as number]),
        ),
  );

/**
 * What a showing of coins lays over the state's figures: a badge across the top right corner of
 * each coin counted and each slot of the tray's counting on, with the money so far; a badge with the value on each hidden coin; the
 * coins of a payment faded in the slots past those taken; the rows of the ways to pay; and its
 * marks, each part and row ringed, with the boxes of the rows, which are no parts.
 */
export function coinsShownLaid(
  l: CoinsLayout,
  scene: Scene,
  state: State,
  showing: Showing,
): { figures: Drawn[]; stamps: Stamp[]; marks: Mark[]; rows: Map<string, Box> } {
  const tray = scene.coins === null ? [] : inTray(takenIn(scene.coins, state));
  const size = BADGE[l.device];
  const boxes = boxesOf(l);
  const figures: Drawn[] = [];
  const badges = [...countedTo(l, tray, showing), ...valueOn(l, showing)];
  for (const [id, n] of badges) {
    const box = boxes.get(id);
    if (box !== undefined) figures.push(...badgeOf(cornered(box, size), n, size));
  }
  const stamps: Stamp[] = [];
  for (const [i, coin] of showing.faded.entries()) {
    const slot = l.slots[tray.length + i];
    if (slot !== undefined) stamps.push({ ...coinAt(coin, slot), look: "thing faded" });
  }
  for (const [i, row] of showing.rows.entries()) {
    for (const [k, coin] of row.entries()) {
      const box = l.ways[i]?.[k];
      if (box !== undefined) stamps.push(coinAt(coin, box));
    }
  }
  return {
    figures,
    stamps,
    marks: showing.framed.map((id) => ({ id, kind: "answer" })),
    rows: new Map(l.rows.map((box, i) => [rowPart(i + 1), box] as const)),
  };
}

/**
 * The parts with what a showing of coins says of each, after what the state says: a coin or a slot
 * counted on, "counted 12"; a hidden coin or a slot the answer lays a value on, "answer 5"; a part
 * ringed, "answer".
 */
export function coinsShownSaid(
  l: CoinsLayout,
  scene: Scene,
  state: State,
  parts: readonly StagePart[],
  showing: Showing,
  lang: Language,
): StagePart[] {
  const tray = scene.coins === null ? [] : inTray(takenIn(scene.coins, state));
  const counted = countedTo(l, tray, showing);
  const value = valueOn(l, showing);
  for (const [i, coin] of showing.faded.entries()) value.set(slotPart(tray.length + i + 1), coin);
  const framed = new Set(showing.framed);
  return parts.map((part) => {
    const said = coinsShownLook(
      { counted: counted.get(part.id), value: value.get(part.id), answer: framed.has(part.id) },
      lang,
    );
    if (said === "") return part;
    return { ...part, look: part.look === "" ? said : `${part.look}, ${said}` };
  });
}
