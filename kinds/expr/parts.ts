// The parts of a scene of expr, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: a tile by its order from the left, "tile-1"; a box by
// its order, "op-1"; a box of the machine turned round under its box, "turn-op-1"; the row of options,
// "box", and each of its cards, a number "box-15", an operation "box-add-3", "box-take-3", "box-times-3" or "box-divide-3". The
// box lays its number cards on a line and its operation cards on a line of their own under them,
// each in the scene's order, and its parts follow that order. They follow the scene alone, never
// the layout or the state, so a part keeps its ID on an iPad and on a phone. A scene of rule cards
// or of a walk is not drawn yet, and has none. A scene with a letter has its boxes', "tile-3" of a
// row, "brick-2-1" of a wall, its row from the bottom, and "tile-2-1" with the box "op-2-1" after it
// of the second machine; then the row of options.
//
// A lesson's step may hide each turned box and each card among the options by its own name, so that the
// turned machine and the operations come on one scene from a later step with every other part where
// it stood: a hidden turned box keeps its room, and a card its cell. "box" hides the row of options whole,
// with its cards, and so does a step that hides every card of it: the box then keeps its room, so
// the panel is as tall as on the step that shows it. Tiles and boxes of the chain never hide.
import { type HiddenSection, hiddenSection } from "../hidden.js";
import { type Card, cardPart, opPart, tilePart, turnedPart } from "./chain.js";
import { machineOp } from "./letter.js";
import type { LetterScene } from "./letterScene.js";
import type { Scene } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "cell"; readonly cell: string }
  | {
      readonly id: string;
      readonly of: "machine-op";
      readonly line: number;
      readonly place: number;
    }
  | { readonly id: string; readonly of: "tile" | "op" | "turned"; readonly n: number }
  | { readonly id: string; readonly of: "box" }
  | { readonly id: string; readonly of: "card"; readonly card: Card };

/** The row of options, as a part. */
export const BOX = "box";

/** The cards of the row of options in the order it lays them: its numbers, then its operations. */
export const boxCards = (box: readonly Card[]): readonly Card[] => [
  ...box.filter((card) => typeof card === "number"),
  ...box.filter((card) => typeof card === "string"),
];

/** What a step's hidden parts hide of the row of options: the box whole, or which of its cards. */
export const hiddenBox = (box: readonly Card[], hidden: readonly string[]): HiddenSection =>
  hiddenSection(BOX, boxCards(box).map(cardPart), hidden);

/** The row of options and its cards, but what a step hides of them. */
function boxParts(cards: readonly Card[], hidden: readonly string[]): Part[] {
  const gone = hiddenBox(cards, hidden);
  if (cards.length === 0 || gone.whole) return [];
  return [
    { id: BOX, of: "box" },
    ...boxCards(cards).flatMap((card): Part[] =>
      gone.members.has(cardPart(card)) ? [] : [{ id: cardPart(card), of: "card", card }],
    ),
  ];
}

/** The boxes of a letter's picture in the order they can be made, a machine's own after each tile. */
const letterCells = ({ cells, ops }: LetterScene): Part[] =>
  [...cells.values()].flatMap(({ id, line, place }): Part[] => {
    const op = ops[line - 1]?.[place - 1];
    const cell: Part = { id, of: "cell", cell: id };
    return op === undefined
      ? [cell]
      : [cell, { id: machineOp(line, place), of: "machine-op", line, place }];
  });

/**
 * Every part of the scene, in the order the panel reports them: each tile and the box after it,
 * along the chain; the turned boxes, where the scene turns the machine; the row of options and its cards.
 * A turned box or a card the step's hidden parts name is left out, and the box with every card of
 * it where it names "box" or every card; any other name hides nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  if (scene.mode === "letter") return [...letterCells(scene), ...boxParts(scene.box, hidden)];
  if (scene.mode !== "chain") return [];
  const named = new Set(hidden);
  const chain = scene.tiles.flatMap((_, i): Part[] => [
    { id: tilePart(i + 1), of: "tile", n: i + 1 },
    ...(i < scene.ops.length ? [{ id: opPart(i + 1), of: "op", n: i + 1 } as const] : []),
  ]);
  const turned = (scene.turned ?? []).flatMap((_, i): Part[] =>
    named.has(turnedPart(i + 1)) ? [] : [{ id: turnedPart(i + 1), of: "turned", n: i + 1 }],
  );
  return [...chain, ...turned, ...boxParts(scene.box, hidden)];
}

/**
 * The row of options that a task's own buttons say already, by its part: under a chain, and with a
 * letter where the number in its place is the answer; for a box's number the cards are tried.
 */
export const offered = (scene: Scene): readonly string[] => {
  const says = scene.mode === "chain" || (scene.mode === "letter" && scene.goal?.asks === "letter");
  return says && scene.box.length > 0 ? [BOX] : [];
};
