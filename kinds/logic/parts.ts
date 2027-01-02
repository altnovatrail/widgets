// The parts of a scene of logic, each with its ID, which the widget's parts carry and a handle, a
// mark and a lesson's step name: on a row each place by its number, "3"; in a table each name and
// each thing at the head of its row or column, "head:kit" and "head:drum", each row, "row:kit",
// each column, "col:drum", and each cell, "cell:kit:drum", as cards names a table's, on several
// lists a row through every table and a list's columns after those of the one before; each slot of
// the group the scene fills, by the member it stands for, "slot:drum", that of a member the scene
// gives among them, where the scene plays fill; the button of the learner's supposition, "assume",
// where the scene names a name to assume; the row of options, "box", and each item,
// "box-remy", "box-untold". On tellers: the rule's words, "rule"; each teller, "teller:a", its
// sentence, "says:a", and, where the scene asks squares for the learner's marks, its square,
// "mark:a"; of a teller of two sentences the two together, "says:a", and each, "says:a:1" and
// "says:a:2", with its square, "mark:a:1"; and in the table of the cases each case at the head of
// its row, "head:in-a", each row, "row:in-a", each sentence's column under its teller, "col:a" or
// "col:a:1", and each cell, "cell:in-a:b". They follow the scene alone, never the layout, so a part
// keeps its ID on an iPad and on a phone. No state changes them.
//
// A lesson's step may hide the row of options whole, by "box", or an item of it by its own name, so that the
// box comes on one scene from a later step with every other part where it stood; a box whose every
// item is hidden goes whole. The button of the supposition hides alone, by "assume". No other part
// of logic hides. Of a picture of its own, its parts are its module's, and its buttons hide each by its
// name.
import { cellId, columnId, rowId } from "../cards/parts.js";
import { hiddenSection } from "../hidden.js";
import { partsAlone } from "./pictures.js";
import { boxPart, type Lists, type Scene, thingsOf } from "./scene.js";
import { answers } from "./ties.js";
import { casesOf, sentencesOf, type Truth } from "./truth.js";

export type Part = {
  readonly id: string;
  readonly of:
    | "place"
    | "head"
    | "row"
    | "column"
    | "cell"
    | "slot"
    | "button"
    | "box"
    | "item"
    | "rule"
    | "teller"
    | "says"
    | "mark"
    | "picture";
};

/** The part of a name or a thing at the head of its row or column: "head:<id>". */
export const headPart = (member: string): string => `head:${member}`;

/** The part of a slot, by the member it stands for: "slot:<id>". */
export const slotPart = (member: string): string => `slot:${member}`;

/** The part of the words of the tellers' rule. */
export const RULE_PART = "rule";

/** The part of a teller: "teller:<id>". */
export const tellerPart = (teller: string): string => `teller:${teller}`;

/** The part of a sentence, by its key, or of a teller's two together, by the teller: "says:<id>". */
export const saysPart = (key: string): string => `says:${key}`;

/** The part of a sentence's square for the learner's tick or cross, by its key: "mark:<id>". */
export const markPart = (key: string): string => `mark:${key}`;

/** The part of the button that supposes the scene's name at a place, or takes that back. */
export const ASSUME_PART = "assume";

/** The part of the row of options, round its cells. */
export const BOX_PART = "box";

/**
 * Every part of the scene, in the order the panel reports them: the rule, then each teller, its
 * sentence and its square, then the table of their cases; or the places of the row; the
 * table's heads — the names, then the things —, its rows, its columns and its cells, row by row;
 * the slots, where the scene plays fill, in the order of the group it fills; the button of the
 * supposition; the row of options and its items in the box's order. The button, the box or an item
 * of it that the step's hidden parts name is left out; any other name hides nothing.
 */
export function parts(
  scene: Lists &
    Pick<Scene, "who" | "row" | "table" | "fill" | "assume" | "box" | "truth" | "alone">,
  hidden: readonly string[] = [],
): Part[] {
  if (scene.alone !== null) {
    return partsAlone(scene.alone).filter(({ id, of }) => of === "picture" || !hidden.includes(id));
  }
  const out: Part[] = [];
  if (scene.row !== null) out.push(...scene.what.map((p): Part => ({ id: p.id, of: "place" })));
  if (scene.truth !== null) out.push(...truthParts(scene.truth, scene.table));
  else if (scene.table) {
    const things = thingsOf(scene);
    for (const m of [...scene.who, ...things]) out.push({ id: headPart(m.id), of: "head" });
    for (const name of scene.who) out.push({ id: rowId(name.id), of: "row" });
    for (const thing of things) out.push({ id: columnId(thing.id), of: "column" });
    for (const name of scene.who) {
      for (const thing of things) out.push({ id: cellId(name.id, thing.id), of: "cell" });
    }
  }
  if (scene.fill !== null) {
    for (const member of scene[scene.fill]) out.push({ id: slotPart(member.id), of: "slot" });
  }
  if (assumeShown(scene, hidden)) out.push({ id: ASSUME_PART, of: "button" });
  const box = boxHidden(scene, hidden);
  if (box.whole) return out;
  out.push({ id: BOX_PART, of: "box" });
  for (const item of scene.box) {
    if (!box.members.has(boxPart(item))) out.push({ id: boxPart(item), of: "item" });
  }
  return out;
}

/** Whether a panel lays the button of the supposition: where the scene has it and no step hides it. */
export const assumeShown = (scene: Pick<Scene, "assume">, hidden: readonly string[]): boolean =>
  scene.assume !== null && !hidden.includes(ASSUME_PART);

/** What a lesson's step hides of the row of options: the box whole, or which of its items by their parts. */
export const boxHidden = (scene: Pick<Scene, "box">, hidden: readonly string[]) =>
  hiddenSection(BOX_PART, scene.box.map(boxPart), hidden);

/** The parts of the tellers, and of the table of their cases where the panel draws it. */
function truthParts(truth: Truth, table: boolean): Part[] {
  const out: Part[] = [{ id: RULE_PART, of: "rule" }];
  const keys = sentencesOf(truth).map((sentence) => sentence.key);
  for (const { id, sentences } of truth.tellers) {
    out.push({ id: tellerPart(id), of: "teller" });
    if (sentences.length > 1) out.push({ id: saysPart(id), of: "says" });
    for (const { key } of sentences) {
      out.push({ id: saysPart(key), of: "says" });
      if (truth.marks) out.push({ id: markPart(key), of: "mark" });
    }
  }
  if (!table) return out;
  const cases = casesOf(truth).map((c) => c.id);
  for (const id of cases) out.push({ id: headPart(id), of: "head" });
  for (const id of cases) out.push({ id: rowId(id), of: "row" });
  for (const key of keys) out.push({ id: columnId(key), of: "column" });
  for (const row of cases) for (const key of keys) out.push({ id: cellId(row, key), of: "cell" });
  return out;
}

/**
 * The row of options, names, things a word names and numbers, that a task's own buttons say already, by their parts; of a
 * picture of its own, the two answers it offers.
 */
export const offered = (scene: Pick<Scene, "box" | "alone">): readonly string[] => [
  ...(scene.box.length > 0 ? [BOX_PART] : []),
  ...(scene.alone?.goal?.asks === "possible" ? answers : []),
];
