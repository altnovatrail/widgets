// Lists of numbers one under the other, worked out with no DOM: each list's words over its cards,
// the cards side by side from the left, so that a child reads each list along and two of them down;
// behind the last card three dots, as the list goes on, in a dashed tile where a tap lays the next
// number, or past the last card of divisors that fill their places with more to come; and a number
// held against every list — ringed where it stands in one, else laid faded and
// ringed red between the two numbers it falls between —, a list too long for its room leaving out
// its numbers after the first. A step along a phone's sheet and an iPad's sizes the cards by the
// width alone. Nothing here says that a number is in both: the learner finds it.
import type { Line, State } from "../../kinds/line/line.js";
import {
  beforeIn,
  indexIn,
  type List,
  lengthOf,
  lengthsOf,
  listPart,
  mostLaid,
  numberIn,
  placeIn,
  roomOf,
  supposedNumberOf,
} from "../../kinds/line/lists.js";
import type { Box, Point } from "../frame.js";
import type { Tapped } from "./gesture.js";
import type { Layout } from "./layout.js";
import type { Picture } from "./picture.js";
import { type Language, text } from "./text.js";
import { thingSize } from "./thing.js";
import { nameSize, wordsWidth } from "./words.js";

/** What a card's room in a list shows. */
export type Cell =
  | { readonly of: "card"; readonly number: number; readonly tried: boolean }
  /** The number held against the list, which it steps over: between the cards beside it. */
  | { readonly of: "out"; readonly number: number }
  /** The numbers left out, or those the list goes on to. */
  | { readonly of: "more" }
  /** Where the next number goes, as the learner lays it. */
  | { readonly of: "next" }
  | { readonly of: "room" };

/** The lists of a line as a state shows them, each its words and a cell for each of its places. */
export interface ListsShown {
  readonly room: number;
  readonly lists: readonly {
    readonly label: string;
    readonly cells: readonly Cell[];
    /** Whether divisors are missing past its last card, with no place left to say so. */
    readonly beyond: boolean;
  }[];
}

/** The cells of a list a number is held against, before its room is filled: its numbers as far as it. */
function held(list: List, number: number, room: number): Cell[] {
  const at = indexIn(list, number);
  // The numbers before the one held, and past it the next, where the list steps over it.
  const before = beforeIn(list, number);
  const card = (i: number): Cell => ({ of: "card", number: numberIn(list, i), tried: i === at });
  const end: Cell[] =
    at !== null
      ? [card(at)]
      : [{ of: "out", number }, ...(before < lengthOf(list) ? [card(before)] : [])];
  const numbers = Array.from({ length: before }, (_, i) => card(i));
  if (numbers.length + end.length <= room) return [...numbers, ...end];
  // The first number, a sign that some are left out, and as many of the last as there is room for;
  // where that leaves none before the number held, the first gives way to it.
  const last = room - 2 - end.length;
  const more: Cell = { of: "more" };
  return last > 0
    ? [card(0), more, ...numbers.slice(-last), ...end]
    : [more, ...numbers.slice(-1), ...end];
}

/** The lists of a line at a state; null where it has none. `plays` is whether the scene plays next. */
export function listsShown(
  line: Line,
  state: State,
  plays: boolean,
  supposes: boolean,
): ListsShown | null {
  const { lists } = line;
  if (lists === null) return null;
  const room = roomOf(line, lists);
  const lengths = lengthsOf(line, lists, state);
  const number = supposes ? supposedNumberOf(line, state) : null;
  return {
    room,
    lists: lists.map((list, k) => {
      const cells: Cell[] =
        number === null
          ? Array.from({ length: lengths[k] ?? 0 }, (_, i) => ({
              of: "card",
              number: numberIn(list, i),
              tried: false,
            }))
          : held(list, number, room);
      // With a number held against the lists the tile stays, and a tap there goes on from what the
      // learner has laid.
      const most = mostLaid(line, lists, list);
      const goesOn = plays && (lengths[k] ?? 0) < most;
      // A list of divisors shown to its last, 1, goes on to none.
      const to = number === null ? (lengths[k] ?? 0) : beforeIn(list, number) + 1;
      const ended = to >= lengthOf(list);
      if (cells.length < room && !ended) cells.push({ of: goesOn ? "next" : "more" });
      // A list named as a number's divisors reads as all of them; one of steps has no end to miss.
      const beyond = cells.length >= room && !ended && "divisors" in list;
      while (cells.length < room) cells.push({ of: "room" });
      return { label: list.label, cells, beyond };
    }),
  };
}

/** The cell of a place, with its list and its index in it, from 0. */
export function cellOf(
  { lists, room }: ListsShown,
  index: number,
): { readonly list: number; readonly at: number; readonly cell: Cell } {
  const list = Math.floor(index / room);
  const at = index % room;
  return { list, at, cell: lists[list]?.cells[at] ?? { of: "room" } };
}

/**
 * The lists on a stage: the widest slot of a card on a phone's sheet, `narrow` wide, and on an
 * iPad's, `wide`, along a line between them; the size of a list's words, their room over the cards,
 * and the room under a list; and what the stage keeps over the first.
 */
export const LISTS = {
  ...{ narrow: 298, least: 40, wide: 630, most: 56 },
  ...{ words: 13, over: 24, under: 8, top: 2, edge: 5 },
} as const;

/** Where the lists lie: the middle of each place's card, and each list's words and whole box. */
export interface ListsLaid {
  readonly slot: number;
  readonly thing: number;
  readonly spots: readonly Point[];
  readonly words: readonly {
    readonly at: Point;
    readonly text: string;
    readonly size: number;
    readonly room: number;
  }[];
  readonly boxes: readonly Box[];
  readonly height: number;
}

/** The dots after a list's last card, clear of a ring round it: how far off the first is, and apart. */
const BEYOND = { off: 7, apart: 4.5, side: 2 } as const;
const DOTS = BEYOND.off + 2 * BEYOND.apart + BEYOND.side;

/**
 * The lists of a line laid on a stage of a width, their block in its middle, each from the left; more
 * divisors than places leave room for the dots past the last card.
 */
export function listsLayout(line: Line, lists: readonly List[], width: number): ListsLaid {
  const { narrow, least, wide, most, words, over, under, top, edge } = LISTS;
  const count = roomOf(line, lists);
  const share = Math.min(1, Math.max(0, (width - narrow) / (wide - narrow)));
  const all = Math.max(0, width - 2 * edge);
  const open = least + (most - least) * share;
  const longer = lists.some((list) => "divisors" in list && lengthOf(list) > count);
  const padOf = (of: number) => (of - thingSize(of)) / 2;
  const free = Math.min(all / count, open);
  const taken = longer ? Math.max(0, DOTS - edge - padOf(free)) : 0;
  const slot = Math.min((all - taken) / count, open);
  const thing = thingSize(slot);
  const pad = padOf(slot);
  const widest = Math.max(...lists.map(({ label }) => wordsWidth(label, words)));
  const block = Math.min(all, Math.max(count * slot, widest + 2 * pad));
  const middle = (width - block) / 2;
  const x0 = longer ? Math.min(middle, width - DOTS + pad - count * slot) : middle;
  const each = over + thing + under;
  const y = (k: number) => top + k * each;
  return {
    slot,
    thing,
    spots: lists.flatMap((_, k) =>
      Array.from({ length: count }, (_none, i) => ({
        x: x0 + (i + 0.5) * slot,
        y: y(k) + over + thing / 2,
      })),
    ),
    words: lists.map(({ label }, k) => ({
      at: { x: x0 + pad, y: y(k) + words / 2 + 2 },
      text: label,
      size: nameSize(label, block - 2 * pad, words),
      room: block - 2 * pad,
    })),
    boxes: lists.map((_, k) => ({ x: x0, y: y(k), width: block, height: over + thing + 2 })),
    height: top + lists.length * each,
  };
}

/** The dots past the last card of each list that goes on with no place left. */
export function beyondDots(
  { lists, room }: ListsShown,
  { spots, thing }: Pick<Layout, "spots" | "thing">,
): Point[] {
  return lists.flatMap(({ beyond }, k) => {
    const last = spots[(k + 1) * room - 1]?.at;
    if (!beyond || last === undefined) return [];
    return [0, 1, 2].map((n) => ({
      x: last.x + thing / 2 + BEYOND.off + n * BEYOND.apart,
      y: last.y,
    }));
  });
}

/** What a place of a list says: its list's words, and what stands there. */
export function cellLabel(shown: ListsShown, index: number, lang: Language): string {
  const { list, at, cell } = cellOf(shown, index);
  const said = text(lang);
  const cells = shown.lists[list]?.cells ?? [];
  const beside = (by: number): number | null => {
    const other = cells[at + by];
    return other?.of === "card" ? other.number : null;
  };
  const what =
    cell.of === "card"
      ? `${cell.number}${cell.tried ? `, ${said.numberTried}` : ""}`
      : cell.of === "out"
        ? said.numberOut(cell.number, beside(-1), beside(1))
        : cell.of === "more"
          ? said.listMore
          : cell.of === "next"
            ? said.nextNumber
            : said.listRoom;
  const goesOn = shown.lists[list]?.beyond === true && at === cells.length - 1;
  return `${shown.lists[list]?.label ?? ""} — ${what}${goesOn ? `, ${said.listMore}` : ""}`;
}

/** What a place of a list shows, as text: a part changed where it differs. */
export const cellLook = (shown: ListsShown, index: number): string => {
  const { cell } = cellOf(shown, index);
  if (cell.of === "card") return `${cell.number}${cell.tried ? " supposed" : ""}`;
  return cell.of === "out" ? `${cell.number} break` : cell.of === "room" ? "" : cell.of;
};

/** What a tap on a place of the lists does: past a list's last number it lays the next. */
export function nextOnPlace(shown: Picture, lists: ListsShown, place: number): Tapped {
  const { list, at } = cellOf(lists, place - shown.line.first);
  const next = lists.lists[list]?.cells.findIndex((cell) => cell.of === "next") ?? -1;
  return next >= 0 && at >= next ? { move: { next: list + 1 } } : {};
}

/** The place the number a move lays goes on, by its list, from the state the move comes to. */
export function placeLaid(line: Line, list: unknown, state: State): number | undefined {
  const lists = line.lists ?? [];
  const length = lengthsOf(line, lists, state)[Number(list) - 1];
  return length === undefined ? undefined : placeIn(line, lists, Number(list) - 1, length - 1);
}

/** The list a part names, by its index, or -1. */
export const listNamed = (id: string, lists: readonly unknown[]): number =>
  lists.findIndex((_, k) => listPart(k + 1) === id);
