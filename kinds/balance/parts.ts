// The parts of a scene of balance, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: a balance by its number, "b1"; its pans, "b1-left" and
// "b1-right"; a thing on a pan, "b1-right-teddy-bear", each copy of two or more by its place on the
// pan, "b2-right-basketball-2"; an option, "option-bell"; a place of the row of the chain, "order-1",
// and the gap after it, "order-1-2". A scene that lays a number on a pan or the row of options is drawn as
// rows of shapes and numbers in place of the balances: a row, "row-1", its sides, "row-1-left", each
// item by its place on its side, "row-1-left-2", its "=", "row-1-eq", and each number of the box,
// "number-4". They follow the scene alone, never the layout or the state, so a part keeps its ID on
// an iPad and on a phone.
//
// A lesson's step may hide the row of the chain, whole, by naming any of its places or gaps, so that
// the row comes on one scene from a later step with every part above it where it stood; an option,
// by its ID, and every option once each is named; and on rows a number among the options, by its ID, and
// the box whole once each is named — the box has no part of its own to name. Nothing else of the
// kind hides.
import { hiddenSection } from "../hidden.js";
import type { Scene } from "./kind.js";
import { askedNumbersOf, askedOf, type Item, numberPart, optionPart } from "./scene.js";

/** A pan's side, or a row's. */
export type Side = "left" | "right";

export type Part =
  | { readonly id: string; readonly of: "balance" | "row"; readonly n: number }
  | { readonly id: string; readonly of: "pan" | "side"; readonly n: number; readonly side: Side }
  | { readonly id: string; readonly of: "thing"; readonly thing: string }
  | { readonly id: string; readonly of: "option"; readonly option: string }
  | { readonly id: string; readonly of: "place"; readonly place: number }
  | { readonly id: string; readonly of: "gap"; readonly places: readonly [number, number] }
  | { readonly id: string; readonly of: "item"; readonly n: number; readonly side: Side }
  | { readonly id: string; readonly of: "eq"; readonly n: number }
  | { readonly id: string; readonly of: "number"; readonly number: number };

/** The part of a place of the row of the chain, from 1. */
export const placePart = (place: number): string => `order-${place}`;

/** The part of the gap between a place of the row and the next. */
export const gapPart = (place: number): string => `order-${place}-${place + 1}`;

/** What an item of a row is: a thing, by its ID, a number, or the "?". */
export type Token =
  | { readonly thing: string }
  | { readonly number: number }
  | { readonly asked: true };

/** An item of a row, with no place yet: its part, its row and side, and its place on the side from 1. */
export interface RowItem {
  readonly id: string;
  readonly row: number;
  readonly side: Side;
  readonly at: number;
  readonly token: Token;
}

/** A row as the task writes it: its number from 1, whether it is the "?", and its sides' items. */
export interface Written {
  readonly n: number;
  readonly asked: boolean;
  readonly left: readonly RowItem[];
  readonly right: readonly RowItem[];
}

/**
 * Whether the scene is drawn as rows of shapes and numbers: it lays a number on a pan, as every row
 * of the topic of shape sums does, or the row of options beside its rows. The balances of things alone stay
 * balances.
 */
export const isRows = (scene: Pick<Scene, "box" | "balances">): boolean =>
  scene.box.length > 0 ||
  scene.balances.some((b) => b.numbers.left.length > 0 || b.numbers.right.length > 0);

/** The items of a side, each copy of a thing one, then its numbers in the scene's order. */
function sideItems(
  n: number,
  side: Side,
  things: readonly Item[],
  numbers: readonly number[],
): RowItem[] {
  const tokens: Token[] = [
    ...things.flatMap((item) => Array.from({ length: item.count }, () => ({ thing: item.thing }))),
    ...numbers.map((number) => ({ number })),
  ];
  return tokens.map((token, i) => ({
    id: `row-${n}-${side}-${i + 1}`,
    row: n,
    side,
    at: i + 1,
    token,
  }));
}

/**
 * The rows of a scene as the task writes them: each balance in the scene's order, then, where the
 * goal asks a number, the "?" row — the things and numbers asked before its "=", the "?" after it.
 */
export function writtenRows(scene: Pick<Scene, "balances" | "goal">): readonly Written[] {
  const rows: Written[] = scene.balances.map((b, i) => ({
    n: i + 1,
    asked: false,
    left: sideItems(i + 1, "left", b.left, b.numbers.left),
    right: sideItems(i + 1, "right", b.right, b.numbers.right),
  }));
  const asked = askedOf(scene.goal);
  if (asked !== undefined && scene.goal !== null && !("as" in scene.goal)) {
    const n = rows.length + 1;
    rows.push({
      n,
      asked: true,
      left: sideItems(n, "left", asked, askedNumbersOf(scene.goal)),
      right: [{ id: `row-${n}-right-1`, row: n, side: "right", at: 1, token: { asked: true } }],
    });
  }
  return rows;
}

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
  scene: Pick<Scene, "places" | "box" | "balances">,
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
 * The parts of rows of shapes and numbers, in order: each row, its sides, items and "=", then the
 * numbers of the box but those the step hides.
 */
function rowsParts(scene: Scene, hidden: readonly string[]): Part[] {
  const gone = hiddenNumbers(scene, hidden);
  const items = (items: readonly RowItem[]): Part[] =>
    items.map((it) => ({ id: it.id, of: "item", n: it.row, side: it.side }));
  return [
    ...writtenRows(scene).flatMap((r): Part[] => [
      { id: `row-${r.n}`, of: "row", n: r.n },
      { id: `row-${r.n}-left`, of: "side", n: r.n, side: "left" },
      ...items(r.left),
      { id: `row-${r.n}-eq`, of: "eq", n: r.n },
      { id: `row-${r.n}-right`, of: "side", n: r.n, side: "right" },
      ...items(r.right),
    ]),
    ...scene.box.flatMap((number): Part[] => {
      const id = numberPart(number);
      return gone.has(id) ? [] : [{ id, of: "number", number }];
    }),
  ];
}

/**
 * Every part of the scene, in the order the panel reports them: each balance, then its left pan
 * and its things, its right pan and its things; the options but those the step's hidden parts hide;
 * each place of the row followed by the gap after it, none of them where the step's hidden parts
 * hide the row. Rows of shapes and numbers give their own. Any other ID hides nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  if (isRows(scene)) return rowsParts(scene, hidden);
  const balances = scene.balances.flatMap((balance, i): Part[] => {
    const n = i + 1;
    const pan = (side: Side): Part[] => [
      { id: `b${n}-${side}`, of: "pan", n, side },
      ...panThings(`b${n}-${side}`, balance[side]).map(
        (t): Part => ({ id: t.id, of: "thing", thing: t.thing }),
      ),
    ];
    return [{ id: `b${n}`, of: "balance", n }, ...pan("left"), ...pan("right")];
  });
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
