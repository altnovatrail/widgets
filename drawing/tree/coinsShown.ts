// What a state of the mode of coins lays on the panel of tree, worked out with no DOM over its
// layout: each coin of a holder in its place — the coins of a value taken its last ones in the
// holder's order, laid as empty rings, so a coin taken and a coin left keep their places —, a
// hidden coin's "?" or the value tried on it; the coins taken in the tray's slots, biggest first,
// or, where the tray answers change, smallest first, each with the money counted on from the price
// under it, as a till counts to the next ten first; the slots left empty rings; a line supposed on
// the tray as its coins, one the holders lack in the dashed ring of a value asked, the holders'
// coins it takes empty rings, and the line of the table that is the same way ringed; the ways kept
// in the table's lines, from the first; the option chosen ringed, and the holder of its ID where an
// option names one; and every part with its label and what it shows.

import {
  biggestFirst,
  countOf,
  goodPart,
  HIDDEN,
  type Holder,
  slotPart,
  type Taken,
  TRAY,
  tagPart,
} from "../../kinds/tree/coins.js";
import {
  chosenOf,
  guessOf,
  keptIn,
  type Scene,
  type State,
  supposedOf,
  takenIn,
} from "../../kinds/tree/kind.js";
import { optionPart } from "../../kinds/tree/scene.js";
import {
  coinsOf,
  givenOf,
  heldOf,
  KEEP,
  kindsOf,
  type Line,
  sameLine,
} from "../../kinds/tree/table.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, words } from "../line/shapes.js";
import { thingName } from "../line/text.js";
import { chosenRing, type StagePart } from "../panel.js";
import { guessedFigures } from "./coins.js";
import { type CoinsLayout, coinAt, coinStamp, countsFrom, type LaidCoin } from "./coinsLayout.js";
import { wayFigures } from "./tableLayout.js";
import {
  coinLabel,
  countLabel,
  guessLabel,
  holderLabels,
  kindLabel,
  type Language,
  lackingLabel,
  optionLabel,
  priceLabel,
  said,
  wayLabel,
  wayLook,
} from "./text.js";

/** How round the ring round a holder chosen is at its corners. */
const HOLDER_RING = 8;

/** And round a line of the table. */
const WAY_RING = 6;

/**
 * The places of a holder's coins a list taken from it takes: of each value, as many as the list
 * holds of it, the last ones of that value in the holder's order.
 */
export function takenPlaces(holder: Holder, list: readonly number[]): ReadonlySet<number> {
  const places = new Set<number>();
  for (const value of new Set(list)) {
    let left = countOf(list, value);
    for (let i = holder.coins.length - 1; i >= 0 && left > 0; i--) {
      if (holder.coins[i] === value) {
        places.add(i + 1);
        left--;
      }
    }
  }
  return places;
}

/** The coins the tray holds: every coin taken, from the holders and the strip, biggest first. */
export const inTray = (taken: Taken): number[] => [...taken.values()].flat().sort(biggestFirst);

/**
 * The tray as a state lays it: its coins, biggest first, or smallest first where it counts on from
 * the price; and the money counted on to each, the price and the coins up to it, where it does.
 */
export function trayLaid(
  scene: Scene,
  taken: Taken,
): { readonly coins: readonly number[]; readonly counts: readonly number[] } {
  const from = countsFrom(scene);
  if (from === null) return { coins: inTray(taken), counts: [] };
  const coins = inTray(taken).reverse();
  let sum = from;
  return { coins, counts: coins.map((coin) => (sum += coin)) };
}

/** The money counted on to a slot of the tray, under it, in its box of the counts' row. */
export const countFigure = (at: Box, money: number, look = "tray-count"): Drawn =>
  words(look, at.x + at.width / 2, at.y + at.height / 2, at.height, String(money));

/**
 * What a state lays of coins: each holder's coin and the holes taken, the tray's coins, those of a
 * line supposed the holders lack told apart, the money counted on, the ways kept, a guess, the
 * choice.
 */
interface Seen {
  readonly taken: Taken;
  readonly tray: readonly { readonly coin: number; readonly lacking: boolean }[];
  readonly counts: readonly number[];
  readonly kept: readonly Line[];
  /** The place in the table, from 0, of the way a line supposed is; none where it is not kept. */
  readonly again: number;
  readonly guess: number | null;
  readonly chosen: string | null;
}

function seenOf(scene: Scene, state: State): Seen {
  const { coins } = scene;
  const own = { guess: guessOf(scene, state), chosen: chosenOf(scene, state) };
  const kept = keptIn(scene, state);
  const line = supposedOf(scene, state);
  if (coins !== null && line !== null) {
    const held = heldOf(coins, line);
    return {
      ...own,
      taken: givenOf(coins, line),
      tray: coinsOf(kindsOf(coins), line).map((coin, i) => ({ coin, lacking: held[i] === false })),
      counts: [],
      kept,
      again: kept.findIndex((way) => sameLine(way, line)),
    };
  }
  const taken: Taken = coins === null ? new Map() : takenIn(coins, state);
  const tray = trayLaid(scene, taken);
  return {
    ...own,
    taken,
    tray: tray.coins.map((coin) => ({ coin, lacking: false })),
    counts: tray.counts,
    kept,
    again: -1,
  };
}

/** A coin of a holder as a state shows it: its empty ring where taken, else a hidden coin the guess. */
const coinShown = (c: LaidCoin, taken: boolean, guess: number | null): Stamp =>
  !taken && c.coin === HIDDEN && guess !== null
    ? { look: "thing", box: coinStamp(c.box), figures: guessedFigures(guess) }
    : coinAt(c.coin, c.box, taken);

/**
 * What a state lays over the layout: each coin of each holder, a coin taken its empty ring and a
 * hidden coin the value tried on it; each coin taken or supposed in its slot of the tray; the ways
 * kept in the table's lines; the ring round the option chosen, round the holder it names and round
 * the line of the table a line supposed repeats.
 */
export function coinsShownFigures(
  l: CoinsLayout,
  scene: Scene,
  state: State,
): { figures: Drawn[]; stamps: Stamp[] } {
  const seen = seenOf(scene, state);
  const stamps: Stamp[] = [];
  for (const h of l.holders) {
    const taken = takenPlaces(h.holder, seen.taken.get(h.holder.id) ?? []);
    for (const c of h.coins) {
      stamps.push(coinShown(c, taken.has(c.place), seen.guess));
    }
  }
  seen.tray.forEach(({ coin, lacking }, i) => {
    const slot = l.slots[i];
    if (slot === undefined) return;
    stamps.push(
      lacking
        ? { look: "thing", box: coinStamp(slot), figures: guessedFigures(coin) }
        : coinAt(coin, slot),
    );
  });
  const figures: Drawn[] = [];
  const { table } = l;
  if (table !== null) figures.push(...seen.kept.flatMap((way, i) => wayFigures(table, i, way)));
  const again = table?.lines[seen.again];
  if (again !== undefined) figures.push(chosenRing(again.box, WAY_RING));
  seen.counts.forEach((n, i) => {
    const at = l.counts[i];
    if (at !== undefined) figures.push(countFigure(at, n));
  });
  const option = l.options.find((o) => o.option.id === seen.chosen);
  if (option !== undefined) figures.push(chosenRing(option.box, option.box.height / 2));
  const holder = l.holders.find((h) => h.holder.id === seen.chosen);
  if (holder !== undefined) figures.push(chosenRing(holder.box, HOLDER_RING));
  return { figures, stamps };
}

/**
 * Every part the panel reports at a state, in the keys' order: each good and its tag; each holder
 * and its coins; the strip's kinds; the tray and its slots; the button that keeps its payment; the
 * table of the ways and its lines; the options.
 */
export function coinsPartsOf(
  l: CoinsLayout,
  scene: Scene,
  state: State,
  lang: Language,
): StagePart[] {
  const seen = seenOf(scene, state);
  const words = said(lang);
  const { tray, counts } = seen;
  const kinds = scene.coins === null ? [] : kindsOf(scene.coins);
  const holders = holderLabels(
    l.holders.map((h) => h.holder),
    lang,
  );
  return [
    ...l.goods.flatMap(({ good, box, tag }): StagePart[] => [
      { id: goodPart(good.id), label: thingName({ picture: good.picture }, lang), look: "", box },
      { id: tagPart(good.id), label: priceLabel(good.price, lang), look: "", box: tag },
    ]),
    ...l.holders.flatMap((h): StagePart[] => {
      const taken = takenPlaces(h.holder, seen.taken.get(h.holder.id) ?? []);
      return [
        {
          id: h.id,
          label: holders.get(h.holder.id) as string,
          look: h.holder.id === seen.chosen ? words.chosen : "",
          box: h.box,
        },
        ...h.coins.map((c) => {
          const hidden = c.coin === HIDDEN && seen.guess !== null;
          return {
            id: c.id,
            label: coinLabel(c.coin, lang),
            look: taken.has(c.place)
              ? words.taken
              : hidden
                ? guessLabel(seen.guess as number, lang)
                : "",
            box: c.box,
          };
        }),
      ];
    }),
    ...l.strip.map((k) => ({ id: k.id, label: kindLabel(k.value, lang), look: "", box: k.box })),
    ...(l.tray === null
      ? []
      : [
          {
            id: TRAY,
            label: words.tray,
            look: tray.map(({ coin }) => coin).join(", "),
            box: l.tray,
          },
          ...l.slots.map((box, i) => {
            const coin = tray[i];
            const count = counts[i];
            return {
              id: slotPart(i + 1),
              label: coin === undefined ? words.empty : String(coin.coin),
              look: coin?.lacking
                ? lackingLabel(lang)
                : count === undefined
                  ? ""
                  : countLabel(count, lang),
              box,
            };
          }),
        ]),
    ...(l.keep === null ? [] : [{ id: KEEP, label: words.keep, look: "", box: l.keep }]),
    ...(l.table === null
      ? []
      : [
          { id: l.table.id, label: words.table, look: "", box: l.table.box },
          ...l.table.lines.map((way, i) => ({
            id: way.id,
            label: wayLabel(i + 1, lang),
            look: wayLook(kinds, seen.kept[i], lang),
            box: way.box,
          })),
        ]),
    ...l.options.map((o) => ({
      id: optionPart(o.option.id),
      label: optionLabel(scene.things, o.option, lang),
      look: o.option.id === seen.chosen ? words.chosen : "",
      box: o.box,
    })),
  ];
}
