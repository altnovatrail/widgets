// The parts of a scene of balance, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: a balance by its number, "b1"; its pans, "b1-left" and
// "b1-right"; a thing on a pan, "b1-right-teddy-bear", each copy of two or more by its place on the
// pan, "b2-right-basketball-2"; an option, "option-bell"; a place of the row of the chain,
// "order-1", and the gap after it, "order-1-2". A scene that lays a number on a pan or the row of
// options is drawn as rows of shapes and numbers in place of the balances: a row, "row-1", its
// sides, "row-1-left", each item by its place on its side, "row-1-left-2", its "=", "row-1-eq", and
// each number of the box, "number-4". Where the scene joins its rows, the place of the new row is
// "sum", under the rows and over the "?" row, and what the state has in it its sides, items and "=" as
// a row's, "sum-left-3", with no number of its own; the button that halves it is "halve", and
// where a row comes off a row, or the sum of the rows is shared, the button that shares it is "share". They follow the scene alone, never the layout, so a part
// keeps its ID on an iPad and on a phone; on a scene of moves the things on the pans follow the
// state, as the moves leave them, and the balance of the "?" a goal of a count asks is "asked": the
// things asked on its "asked-left", "asked-left-book", and what the swaps make of them on its
// "asked-right", "asked-right-apple-3", or a "?" there where no swap lays on it. The numbers beside
// balances are "number-4" as beside rows. Where the learner weighs things alike, each is "thing-3", by
// its place among the letters, wherever it lies; those off the balance lie in "beside"; the balance is
// "b1" with its pans, the button that weighs "weigh", a row of the log "log-2", and, where the scene
// lays them, the words of what each thing can still be "marks". The parts of a beam at the mean of all
// are those of leverParts.ts.
//
// A lesson's step may hide the row of the chain, whole, by naming any of its places or gaps, so that
// the row comes on one scene from a later step with every part above it where it stood; the balance
// of the "?" a swap lays on, whole, by naming it or either pan, its room kept; an option,
// by its ID, and every option once each is named; and a number among the options, by its ID, and
// the box whole once each is named — the box has no part of its own to name; and the button "halve",
// "share" or "weigh", or the words "marks", by its ID, its room kept; and of a beam what leverParts.ts
// names. Nothing else of the kind hides.
import { hiddenSection } from "../hidden.js";
import { type Alike, trialPart } from "./alike.js";
import { type Holds, heldIn, heldInAll, joinedOf, sharesSum } from "./join.js";
import type { Scene } from "./kind.js";
import { isWeighed, type Pan } from "./level.js";
import { isLever } from "./leverKind.js";
import { type LeverPart, leverParts } from "./leverParts.js";
import {
  askedNumbersOf,
  askedOf,
  type Scene as Given,
  type Item,
  isRows,
  numberPart,
  optionPart,
} from "./scene.js";
import { isTrial } from "./trial.js";

export { isRows, trialPart };

/** A pan's side, or a row's. */
export type Side = "left" | "right";

export type Part =
  | { readonly id: string; readonly of: "balance" | "row" | "share"; readonly n: number }
  | { readonly id: string; readonly of: "pan" | "side"; readonly n: number; readonly side: Side }
  | { readonly id: string; readonly of: "thing"; readonly thing: string }
  | { readonly id: string; readonly of: "option"; readonly option: string }
  | { readonly id: string; readonly of: "place"; readonly place: number }
  | { readonly id: string; readonly of: "gap"; readonly places: readonly [number, number] }
  | { readonly id: string; readonly of: "item"; readonly n: number; readonly side: Side }
  | { readonly id: string; readonly of: "eq"; readonly n: number }
  | { readonly id: string; readonly of: "alike" | "log"; readonly n: number }
  | { readonly id: string; readonly of: "sum" | "button" | "beside" | "marks" }
  | { readonly id: string; readonly of: "number"; readonly number: number }
  | LeverPart;

/** The part of the pill under a balance's foot that shares both its pans, the balance from 1. */
export const sharePart = (n: number): string => `b${n}-share`;

/**
 * The part of the place of the new row, which leads its sides' and items' too, and of its button: the
 * one that halves it, or, where a row comes off a row or a sum is shared, the one that shares.
 */
export const SUM = "sum";
export const HALVE = "halve";
export const SHARE = "share";
export const buttonPart = (scene: Pick<Given, "joinLess" | "joinShare">): string =>
  sharesSum(scene) ? SHARE : HALVE;

/**
 * The parts of a scene whose learner weighs things alike, beside its things: a weighing of the log,
 * from 1, the things' room beside the balance, the button, and the words of what each can still be.
 */
export const logPart = (n: number): string => `log-${n}`;
export const TRAY = "beside";
export const WEIGH = "weigh";
export const MARKS = "marks";

/** Whether the button that weighs is laid: the step does not hide it. */
export const weighLaid = (hidden: readonly string[]): boolean => !hidden.includes(WEIGH);

/** Whether the words of what each thing can still be are laid, and whether the step shows them. */
export const marksShown = (
  scene: { readonly alike: Pick<Alike, "marks"> },
  hidden: readonly string[],
): boolean => scene.alike.marks && !hidden.includes(MARKS);

/** The part of a place of the row of the chain, from 1. */
export const placePart = (place: number): string => `order-${place}`;

/** The part of the gap between a place of the row and the next. */
export const gapPart = (place: number): string => `order-${place}-${place + 1}`;

/**
 * What an item of a row is: a thing, by its ID, a number, or the "?"; a thing or a number taken
 * away where minus, the number itself above 0.
 */
export type Token =
  | { readonly thing: string; readonly minus?: true }
  | { readonly number: number; readonly minus?: true }
  | { readonly asked: true };

/**
 * An item of a row, with no place yet: its part, its row, 0 for the new row, and side, and its place
 * on the side from 1.
 */
export interface RowItem {
  readonly id: string;
  readonly row: number;
  readonly side: Side;
  readonly at: number;
  readonly token: Token;
}

/**
 * A row as the task writes it: its part, its number from 1, 0 for the new row, which has none,
 * whether it is the "?", and its sides' items.
 */
export interface Written {
  readonly id: string;
  readonly n: number;
  readonly asked: boolean;
  readonly left: readonly RowItem[];
  readonly right: readonly RowItem[];
}

/**
 * The items of a side: what it adds, each copy of a thing one, then its numbers in the scene's
 * order; then what it takes away, so, as "20 − circle" or "square − circle − 3".
 */
function sideItems(
  row: string,
  n: number,
  side: Side,
  things: readonly Item[],
  numbers: readonly number[],
): RowItem[] {
  const terms = (minus: boolean): Token[] => [
    ...things
      .filter((item) => (item.minus === true) === minus)
      .flatMap((item) =>
        Array.from(
          { length: item.count },
          (): Token => (minus ? { thing: item.thing, minus: true } : { thing: item.thing }),
        ),
      ),
    ...numbers
      .filter((number) => number < 0 === minus)
      .map((number): Token => (minus ? { number: -number, minus: true } : { number })),
  ];
  const tokens = [...terms(false), ...terms(true)];
  return tokens.map((token, i) => ({
    id: `${row}-${side}-${i + 1}`,
    row: n,
    side,
    at: i + 1,
    token,
  }));
}

const rowPart = (n: number): string => `row-${n}`;

/**
 * The rows of a scene as the task writes them: each balance in the scene's order, then, where the
 * goal asks a number, the "?" row — the things and numbers asked before its "=", the "?" after it.
 */
export function writtenRows(scene: Pick<Scene, "balances" | "goal">): readonly Written[] {
  const rows: Written[] = scene.balances.map((b, i) => ({
    id: rowPart(i + 1),
    n: i + 1,
    asked: false,
    left: sideItems(rowPart(i + 1), i + 1, "left", b.left, b.numbers.left),
    right: sideItems(rowPart(i + 1), i + 1, "right", b.right, b.numbers.right),
  }));
  const asked = askedOf(scene.goal);
  if (asked !== undefined && scene.goal !== null && !("as" in scene.goal)) {
    const n = rows.length + 1;
    rows.push({
      id: rowPart(n),
      n,
      asked: true,
      left: sideItems(rowPart(n), n, "left", asked, askedNumbersOf(scene.goal)),
      right: [{ id: `row-${n}-right-1`, row: n, side: "right", at: 1, token: { asked: true } }],
    });
  }
  return rows;
}

/** What the new row holds as a row: its shapes, each copy one, and their number; null where it holds none. */
function writtenHeld(holds: Holds): Written | null {
  if (holds.things.length === 0) return null;
  return {
    id: SUM,
    n: 0,
    asked: false,
    left: sideItems(SUM, 0, "left", holds.things, []),
    right: sideItems(SUM, 0, "right", [], [holds.number]),
  };
}

/** The new row as a state fills it, null while it is empty: a state of none of the scene's is empty. */
export const writtenSum = (scene: Given, state?: unknown): Written | null =>
  scene.join ? writtenHeld(heldIn(scene, joinedOf(scene, state))) : null;

/** The new row with the most it may hold, the widest it is, where the scene lays its place. */
export const fullSum = (scene: Given): Written | null =>
  scene.join ? writtenHeld(heldInAll(scene)) : null;

/** Whether the panel lays the new row's button: its place laid, and the step not hiding it. */
export const buttonLaid = (
  scene: Pick<Given, "join" | "joinLess" | "joinShare">,
  hidden: readonly string[],
): boolean => scene.join && !hidden.includes(buttonPart(scene));

/** The items of every row in order: each row's left side, then its right. */
export const rowItemsOf = (scene: Pick<Scene, "balances" | "goal">): readonly RowItem[] =>
  writtenRows(scene).flatMap((r) => [...r.left, ...r.right]);

/**
 * The things on a pan, one by one, each with its part: a thing once on the pan by its ID, each copy
 * of two or more by its place among them from 1.
 */
export function panThings(
  pan: string,
  items: readonly Item[],
): { readonly id: string; readonly thing: string }[] {
  return items.flatMap((item) =>
    Array.from({ length: item.count }, (_, i) => ({
      id: item.count === 1 ? `${pan}-${item.thing}` : `${pan}-${item.thing}-${i + 1}`,
      thing: item.thing,
    })),
  );
}

/**
 * Whether a lesson's step hides the row of the chain: the scene lays one, on balances, and the
 * step's hidden parts name a place of it or a gap between two.
 */
export function rowHidden(
  scene: Pick<Scene, "places" | "box" | "balances" | "goal">,
  hidden: readonly string[],
): boolean {
  if (scene.places === 0 || isRows(scene) || hidden.length === 0) return false;
  const named = new Set(hidden);
  return Array.from({ length: scene.places }, (_, i) => i + 1).some(
    (place) => named.has(placePart(place)) || (place < scene.places && named.has(gapPart(place))),
  );
}

/** The options a lesson's step hides, by their parts: each one named, every one where all are. */
export const hiddenOptions = (
  scene: Pick<Scene, "options">,
  hidden: readonly string[],
): ReadonlySet<string> => hiddenSection(null, scene.options.map(optionPart), hidden).members;

/** The numbers of the row of options a lesson's step hides, by their parts: each one named, every one where all are. */
export const hiddenNumbers = (
  scene: Pick<Scene, "box">,
  hidden: readonly string[],
): ReadonlySet<string> => hiddenSection(null, scene.box.map(numberPart), hidden).members;

/**
 * The parts of rows of shapes and numbers, in order: each row, its sides, items and "=", the place of
 * the new row before the "?" row with what the state has in it, its button, then the
 * numbers of the box but those the step hides.
 */
function rowsParts(scene: Scene, hidden: readonly string[], state: unknown): Part[] {
  const gone = hiddenNumbers(scene, hidden);
  const items = (items: readonly RowItem[]): Part[] =>
    items.map((it) => ({ id: it.id, of: "item", n: it.row, side: it.side }));
  const within = (r: Written): Part[] => [
    { id: `${r.id}-left`, of: "side", n: r.n, side: "left" },
    ...items(r.left),
    { id: `${r.id}-eq`, of: "eq", n: r.n },
    { id: `${r.id}-right`, of: "side", n: r.n, side: "right" },
    ...items(r.right),
  ];
  const rowOf = (r: Written): Part[] => [{ id: r.id, of: "row", n: r.n }, ...within(r)];
  const rows = writtenRows(scene);
  const sum = writtenSum(scene, state);
  return [
    ...rows.filter((r) => !r.asked).flatMap(rowOf),
    ...(scene.join ? [{ id: SUM, of: "sum" } as const] : []),
    ...(sum === null ? [] : within(sum)),
    ...rows.filter((r) => r.asked).flatMap(rowOf),
    ...(buttonLaid(scene, hidden) ? [{ id: buttonPart(scene), of: "button" } as const] : []),
    ...scene.box.flatMap((number): Part[] => {
      const id = numberPart(number);
      return gone.has(id) ? [] : [{ id, of: "number", number }];
    }),
  ];
}

/** The parts of the learner's weighing: the things, their room, the balance, the button and the log. */
const trialParts = (alike: Alike, hidden: readonly string[]): Part[] => [
  ...alike.letters.map((_, i): Part => ({ id: trialPart(i + 1), of: "alike", n: i + 1 })),
  { id: TRAY, of: "beside" },
  ...(marksShown({ alike }, hidden) ? [{ id: MARKS, of: "marks" } as const] : []),
  { id: "b1", of: "balance", n: 1 },
  { id: "b1-left", of: "pan", n: 1, side: "left" },
  { id: "b1-right", of: "pan", n: 1, side: "right" },
  ...(weighLaid(hidden) ? [{ id: WEIGH, of: "button" } as const] : []),
  ...Array.from(
    { length: alike.log },
    (_, i): Part => ({ id: logPart(i + 1), of: "log", n: i + 1 }),
  ),
];

/** The things of a pan of a state, as items: its numbers lie on no pan of balances drawn. */
export const heldItems = (pan: Pan): Item[] =>
  pan.flatMap((item) => ("thing" in item ? [{ thing: item.thing, count: item.count }] : []));

/**
 * Whether the "?" of a goal of a count is a balance of its own, the things asked on its left pan and
 * what the swaps leave of them on its right: where a swap may lay on it. Where none may, the "?"
 * stands on the right pan of the things asked, and beside a box, whose numbers ask it, nowhere.
 */
export const weighsAsked = (scene: Pick<Given, "moves">): boolean => scene.moves.includes("swap");

/**
 * The pans of the balances, and of the "?" a goal of a count asks, as a state of moves leaves
 * them, or as the scene lays them where the scene has no moves or the state is none of its own.
 */
export function pansOf(
  scene: Given,
  state?: unknown,
): {
  readonly balances: readonly { readonly left: Item[]; readonly right: Item[] }[];
  readonly asked: { readonly left: Item[]; readonly right: Item[] } | null;
} {
  const goal = scene.goal;
  const askedPans = (right: Item[]) => {
    if (goal === null || !("count" in goal)) return null;
    if (weighsAsked(scene)) return { left: [...goal.as], right };
    return scene.box.length > 0 ? null : { left: right, right: [] };
  };
  if (scene.moves.length > 0 && isWeighed(scene, state)) {
    return {
      balances: state.balances.map((b) => ({ left: heldItems(b.left), right: heldItems(b.right) })),
      asked: askedPans(heldItems(state.asked ?? [])),
    };
  }
  return {
    balances: scene.balances.map((b) => ({ left: [...b.left], right: [...b.right] })),
    asked: askedPans(goal !== null && "count" in goal ? [...goal.as] : []),
  };
}

/** Whether a lesson's step hides the balance of the "?", by its part or a pan's. */
export const askedHidden = (scene: Pick<Given, "moves">, hidden: readonly string[]): boolean =>
  weighsAsked(scene) &&
  hidden.some((id) => id === ASKED || id === `${ASKED}-left` || id === `${ASKED}-right`);

/** The part of the balance-like group of the "?" a goal of a count asks, and of its pans. */
export const ASKED = "asked";

/**
 * Every part of the scene, in the order the panel reports them: each balance, then its left pan and
 * its things, its right pan and its things; the numbers beside the balances but those the step
 * hides; the "?" of a goal of a count, unless the step hides it; the options but those the step's
 * hidden parts hide; each place of the row followed by the gap after it, none of them where the
 * step's hidden parts hide the row. On a scene of moves the things are those the state holds. Rows
 * of shapes and numbers give their own, those of a new row the state's, and so does the learner's
 * weighing. Any other ID hides nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = [], state?: unknown): Part[] {
  if (isTrial(scene)) return trialParts(scene.alike, hidden);
  if (isLever(scene)) return leverParts(scene.lever, hidden);
  if (isRows(scene)) return rowsParts(scene, hidden, state);
  const held = pansOf(scene, state);
  const shares = scene.moves.includes("share");
  const group = (id: string, n: number, pans: { left: Item[]; right: Item[] }): Part[] => {
    const pan = (side: Side): Part[] => [
      { id: `${id}-${side}`, of: "pan", n, side },
      ...panThings(`${id}-${side}`, pans[side]).map(
        (t): Part => ({ id: t.id, of: "thing", thing: t.thing }),
      ),
    ];
    return [{ id, of: "balance", n }, ...pan("left"), ...pan("right")];
  };
  const balances = held.balances.flatMap((pans, i): Part[] => [
    ...group(`b${i + 1}`, i + 1, pans),
    ...(shares ? [{ id: sharePart(i + 1), of: "share", n: i + 1 } as const] : []),
  ]);
  const lost = hiddenNumbers(scene, hidden);
  for (const number of scene.box) {
    const id = numberPart(number);
    if (!lost.has(id)) balances.push({ id, of: "number", number });
  }
  if (held.asked !== null && !askedHidden(scene, hidden)) {
    balances.push(...group(ASKED, held.balances.length + 1, held.asked));
  }
  const gone = hiddenOptions(scene, hidden);
  const options = scene.options.flatMap((option): Part[] => {
    const id = optionPart(option);
    return gone.has(id) ? [] : [{ id, of: "option", option }];
  });
  const row = rowHidden(scene, hidden)
    ? []
    : Array.from({ length: scene.places }, (_, i): Part[] => {
        const place = i + 1;
        return [
          { id: placePart(place), of: "place", place },
          ...(place < scene.places
            ? [{ id: gapPart(place), of: "gap", places: [place, place + 1] } as const]
            : []),
        ];
      }).flat();
  return [...balances, ...options, ...row];
}

/** The options and the numbers of the row of options, that a task's own buttons say already, by their parts. */
export const offered = (scene: Pick<Scene, "options" | "box">): readonly string[] => [
  ...scene.options.map(optionPart),
  ...scene.box.map(numberPart),
];
