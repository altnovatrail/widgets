// The parts of a scene of logic, each with its ID, which the widget's parts carry and a handle, a
// mark and a lesson's step name: on a row each place by its number, "3"; in a table each name and
// each thing at the head of its row or column, "head:kit" and "head:drum", each row, "row:kit",
// each column, "col:drum", and each cell, "cell:kit:drum", as cards names a table's; each slot
// of the group the scene fills, by the member it stands for, "slot:drum", that of a member the
// scene gives among them, where the scene plays fill; the row of options, "box", and each item,
// "box-remy", "box-untold". They follow the scene alone, never the layout, so a part keeps its ID
// on an iPad and on a phone. No state changes them.
//
// A lesson's step may hide the row of options whole, by "box", or an item of it by its own name, so that the
// box comes on one scene from a later step with every other part where it stood; a box whose every
// item is hidden goes whole. No other part of logic hides.
import { cellId, columnId, rowId } from "../cards/parts.js";
import { hiddenSection } from "../hidden.js";
import { boxPart, type Scene } from "./scene.js";

export type Part = {
  readonly id: string;
  readonly of: "place" | "head" | "row" | "column" | "cell" | "slot" | "box" | "item";
};

/** The part of a name or a thing at the head of its row or column: "head:<id>". */
export const headPart = (member: string): string => `head:${member}`;

/** The part of a slot, by the member it stands for: "slot:<id>". */
export const slotPart = (member: string): string => `slot:${member}`;

/** The part of the row of options, round its cells. */
export const BOX_PART = "box";

/**
 * Every part of the scene, in the order the panel reports them: the places of the row; the
 * table's heads — the names, then the things —, its rows, its columns and its cells, row by row;
 * the slots, where the scene plays fill, in the order of the group it fills; the row of options and its
 * items in the box's order. The box or an item of it that the step's hidden parts name is left
 * out; any other name hides nothing.
 */
export function parts(
  scene: Pick<Scene, "who" | "what" | "row" | "table" | "fill" | "box">,
  hidden: readonly string[] = [],
): Part[] {
  const out: Part[] = [];
  if (scene.row !== null) out.push(...scene.what.map((p): Part => ({ id: p.id, of: "place" })));
  if (scene.table) {
    for (const m of [...scene.who, ...scene.what]) out.push({ id: headPart(m.id), of: "head" });
    for (const name of scene.who) out.push({ id: rowId(name.id), of: "row" });
    for (const thing of scene.what) out.push({ id: columnId(thing.id), of: "column" });
    for (const name of scene.who) {
      for (const thing of scene.what) out.push({ id: cellId(name.id, thing.id), of: "cell" });
    }
  }
  if (scene.fill !== null) {
    for (const member of scene[scene.fill]) out.push({ id: slotPart(member.id), of: "slot" });
  }
  const box = boxHidden(scene, hidden);
  if (box.whole) return out;
  out.push({ id: BOX_PART, of: "box" });
  for (const item of scene.box) {
    if (!box.members.has(boxPart(item))) out.push({ id: boxPart(item), of: "item" });
  }
  return out;
}

/** What a lesson's step hides of the row of options: the box whole, or which of its items by their parts. */
export const boxHidden = (scene: Pick<Scene, "box">, hidden: readonly string[]) =>
  hiddenSection(BOX_PART, scene.box.map(boxPart), hidden);
