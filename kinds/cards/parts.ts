// The parts of a scene of cards, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: a card, a group and an option by the ID the scene gives
// it; a tile's half by its card and its place, a joint of a chain or a ring by the two cards that
// meet there; a row of the table by its card, a column by its own ID, a cell by both. They follow the scene
// alone, never the layout, so a part keeps its ID on an iPad and on a phone.
import type { Scene } from "./scene.js";
import { halfId, joinId, joints } from "./tiles.js";

export type Part =
  | { readonly id: string; readonly of: "group"; readonly group: string }
  | { readonly id: string; readonly of: "card"; readonly card: string; readonly group: string }
  | { readonly id: string; readonly of: "half"; readonly card: string; readonly half: 1 | 2 }
  | { readonly id: string; readonly of: "join"; readonly cards: readonly [string, string] }
  | { readonly id: string; readonly of: "option" }
  | { readonly id: string; readonly of: "row"; readonly card: string }
  | { readonly id: string; readonly of: "column"; readonly column: string }
  | {
      readonly id: string;
      readonly of: "cell";
      readonly card: string;
      readonly column: string;
    };

export const rowId = (card: string): string => `row:${card}`;
export const columnId = (column: string): string => `col:${column}`;
export const cellId = (card: string, column: string): string => `cell:${card}:${column}`;

/**
 * Every part of the scene, in its order: each group and its cards, a tile followed by its halves,
 * the group's joints after its cards; the options; then the table's rows, columns and cells, row
 * by row. The rows go in the order the table names their groups, as the panel lays them.
 */
export function parts(scene: Scene): Part[] {
  const all: Part[] = [];
  for (const group of scene.groups) {
    all.push({ id: group.id, of: "group", group: group.id });
    for (const card of group.cards) {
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
  for (const option of scene.options) all.push({ id: option.id, of: "option" });
  if (scene.table !== null) {
    const { rows, columns } = scene.table;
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
