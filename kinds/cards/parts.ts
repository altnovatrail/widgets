// The parts of a scene of cards, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: a card, a group and an option by the ID the scene gives
// it; a tile's half by its card and its place, a joint of a chain or a ring by the two cards that
// meet there; a row of the table by its card, a column by its own ID, a cell by both; the circles
// and their parts by the IDs they keep, `circle-1`, `in-1-2`, `out`, a total of some parts together
// `total-<n>`, the count outside a circle `miss-<n>`, and their box of numbers, `box`, each
// number `number-<n>`. They follow the scene
// alone, never the layout, so a part keeps its ID on an iPad and on a phone. A lesson's step may
// hide an option; a column of the table, with its cells, and the whole table once every column is
// hidden; the row of options, the group of tiles a tap lays in a gap, by its group's ID or by every
// tile of it, with its tiles and their halves, or a tile of it alone, with its halves; a total of
// some parts of the circles; and the box of numbers of the circles, whole or a number of it.
// Nothing else of the kind hides. The parts of a scene of heaps are heapsParts.ts's, those of digits
// picked with no order setParts.ts's, those of digits laid in places placesParts.ts's.
import { type HiddenSection, hiddenSection } from "../hidden.js";
import { partsOf } from "./circles.js";
import { type HeapsPart, heapsParts } from "./heapsParts.js";
import type { AnyScene } from "./modes.js";
import { type PlacesPart, placesParts } from "./placesParts.js";
import {
  circleIds,
  missIds,
  numberBox,
  numberId,
  type Option,
  type RegionId,
  type Scene,
  totalId,
} from "./scene.js";
import { type SetPart, setParts } from "./setParts.js";
import { halfId, joinId, joints } from "./tiles.js";

export type Part =
  | { readonly id: string; readonly of: "group"; readonly group: string }
  | { readonly id: string; readonly of: "card"; readonly card: string; readonly group: string }
  | { readonly id: string; readonly of: "half"; readonly card: string; readonly half: 1 | 2 }
  | { readonly id: string; readonly of: "join"; readonly cards: readonly [string, string] }
  | { readonly id: string; readonly of: "option" }
  | { readonly id: string; readonly of: "circle"; readonly circle: 1 | 2 | 3 }
  | { readonly id: string; readonly of: "region"; readonly region: RegionId }
  /** A total of some parts of the circles together, by its place in the scene's list from 0. */
  | { readonly id: string; readonly of: "total"; readonly total: number }
  /** The count of those outside a circle, which a tap on the circle's name writes. */
  | { readonly id: string; readonly of: "miss"; readonly circle: 1 | 2 | 3 }
  | { readonly id: string; readonly of: "numbers" }
  | { readonly id: string; readonly of: "number"; readonly number: number }
  | { readonly id: string; readonly of: "row"; readonly card: string }
  | { readonly id: string; readonly of: "column"; readonly column: string }
  | {
      readonly id: string;
      readonly of: "cell";
      readonly card: string;
      readonly column: string;
    };

/** A part of a scene of any mode. */
export type AnyPart = Part | HeapsPart | SetPart | PlacesPart;

export const rowId = (card: string): string => `row:${card}`;
export const columnId = (column: string): string => `col:${column}`;
export const cellId = (card: string, column: string): string => `cell:${card}:${column}`;

/**
 * The options in the order the panel lays them: those whose tap lays no count in the scene's order,
 * then those that lay one, on a line of their own, so a step that hides the counts, as a fork whose
 * options are moves, takes away the last line and moves no option shown.
 */
export function laidOptions(scene: Pick<Scene, "options">): readonly Option[] {
  return [
    ...scene.options.filter((o) => o.count === null),
    ...scene.options.filter((o) => o.count !== null),
  ];
}

/** The options a step's hidden parts hide, by their IDs: each option a hidden ID names. */
export function hiddenOptions(
  scene: Pick<Scene, "options">,
  hidden: readonly string[],
): ReadonlySet<string> {
  const named = new Set(hidden);
  return new Set(scene.options.filter((o) => named.has(o.id)).map((o) => o.id));
}

/**
 * What a step's hidden parts hide of the row of options, the group of tiles a tap lays in a gap:
 * the group whole, by its ID or by every tile of it, or which of its tiles. A scene that lays no
 * tile has no box, and nothing of it hides.
 */
export function hiddenBox(
  scene: Pick<Scene, "groups" | "place">,
  hidden: readonly string[],
): HiddenSection {
  const box = scene.place?.box;
  const group = scene.groups.find((g) => g.id === box);
  return group === undefined
    ? hiddenSection(null, [], hidden)
    : hiddenSection(
        group.id,
        group.cards.map((card) => card.id),
        hidden,
      );
}

/** What a step's hidden parts hide of the totals of parts of the circles: every one, or some. */
export function hiddenTotals(
  scene: Pick<Scene, "circles">,
  hidden: readonly string[],
): HiddenSection {
  const totals = scene.circles?.totals ?? [];
  return hiddenSection(
    null,
    totals.map((_, i) => totalId(i)),
    hidden,
  );
}

/** What a step's hidden parts hide of the box of numbers of the circles: the box whole, or numbers of it. */
export function hiddenNumbers(
  scene: Pick<Scene, "circles">,
  hidden: readonly string[],
): HiddenSection {
  const numbers = scene.circles?.fill?.numbers ?? [];
  return hiddenSection(numbers.length === 0 ? null : numberBox, numbers.map(numberId), hidden);
}

/**
 * The columns of the table a step's hidden parts hide, by their IDs in the scene: each column whose
 * part a hidden ID names. Any other ID hides nothing.
 */
export function hiddenColumns(scene: Scene, hidden: readonly string[]): ReadonlySet<string> {
  const named = new Set(hidden);
  return new Set(
    (scene.table?.columns ?? []).filter((c) => named.has(columnId(c.id))).map((c) => c.id),
  );
}

/**
 * Every part of the scene a step shows, in its order: each group and its cards, a tile followed by
 * its halves, the group's joints after its cards — the circles' group its cards alone —; the
 * circles, their parts, the counts outside them, the totals of some parts together and their box of
 * numbers; the options, in
 * the order the panel lays them; then the table's rows, columns and cells, row by row. The rows go
 * in the order the table names their groups, as the panel lays them. `hidden` is the step's hidden
 * parts, by their IDs: an option named goes; a column named goes with its cells, and once every
 * column goes the table goes whole, its rows too; the row of options named, or every tile of it,
 * goes whole, its tiles and halves with it, and a tile of it named goes with its halves — the box
 * is a row, with no joints —; a total of parts named goes; the box of numbers named goes whole, and
 * a number of it named alone; an ID of any other part, or of none, is left out of the reckoning,
 * and that part stays. With nothing hidden it is every part of the scene.
 */
function thingsParts(scene: Scene, hidden: readonly string[]): Part[] {
  const all: Part[] = [];
  const box = hiddenBox(scene, hidden);
  const circles = scene.circles;
  for (const group of scene.groups) {
    if (box.whole && group.id === scene.place?.box) continue;
    // The circles' group is laid in the circles' parts, with no section and no part of its own.
    if (group.id !== circles?.cards) all.push({ id: group.id, of: "group", group: group.id });
    for (const card of group.cards) {
      if (box.members.has(card.id)) continue;
      all.push({ id: card.id, of: "card", card: card.id, group: group.id });
      if (card.tile === null) continue;
      for (const half of [1, 2] as const) {
        all.push({ id: halfId(card.id, half), of: "half", card: card.id, half });
      }
    }
    for (const [a, b] of joints(group)) {
      all.push({ id: joinId(a.id, b.id), of: "join", cards: [a.id, b.id] });
    }
  }
  if (circles !== null) {
    circleIds.slice(0, circles.sets.length).forEach((id, i) => {
      all.push({ id, of: "circle", circle: (i + 1) as 1 | 2 | 3 });
    });
    for (const region of partsOf(circles)) all.push({ id: region, of: "region", region });
    missIds(circles).forEach((id, i) => {
      all.push({ id, of: "miss", circle: (i + 1) as 1 | 2 | 3 });
    });
    const totals = hiddenTotals(scene, hidden).members;
    circles.totals.forEach((_, i) => {
      const id = totalId(i);
      if (!totals.has(id)) all.push({ id, of: "total", total: i });
    });
    const numbers = hiddenNumbers(scene, hidden);
    if (!numbers.whole && circles.fill !== null) {
      all.push({ id: numberBox, of: "numbers" });
      for (const n of circles.fill.numbers) {
        const id = numberId(n);
        if (!numbers.members.has(id)) all.push({ id, of: "number", number: n });
      }
    }
  }
  const hiddenOption = hiddenOptions(scene, hidden);
  for (const option of laidOptions(scene)) {
    if (!hiddenOption.has(option.id)) all.push({ id: option.id, of: "option" });
  }
  const gone = hiddenColumns(scene, hidden);
  if (scene.table !== null && gone.size < scene.table.columns.length) {
    const { rows } = scene.table;
    const columns = scene.table.columns.filter((c) => !gone.has(c.id));
    const cards = rows.flatMap((id) => scene.groups.find((g) => g.id === id)?.cards ?? []);
    for (const card of cards) all.push({ id: rowId(card.id), of: "row", card: card.id });
    for (const column of columns) {
      all.push({ id: columnId(column.id), of: "column", column: column.id });
    }
    for (const card of cards) {
      for (const column of columns) {
        all.push({ id: cellId(card.id, column.id), of: "cell", card: card.id, column: column.id });
      }
    }
  }
  return all;
}

/** Every part of a scene that a step shows, in the order the panel reports them. */
export function parts(scene: Scene, hidden?: readonly string[]): Part[];
export function parts(scene: AnyScene, hidden?: readonly string[]): AnyPart[];
export function parts(scene: AnyScene | Scene, hidden: readonly string[] = []): AnyPart[] {
  if (!("mode" in scene)) return thingsParts(scene, hidden);
  switch (scene.mode) {
    case "heaps":
      return heapsParts(scene, hidden);
    case "set":
      return setParts(scene, hidden);
    case "places":
      return placesParts(scene, hidden);
  }
}

/** The options in words, that a task's own buttons say already, by their parts; never a card or a tile to choose, which only the panel shows. */
export const offered = (scene: AnyScene | Pick<Scene, "options">): readonly string[] =>
  "options" in scene ? scene.options.map((option) => option.id) : [];
