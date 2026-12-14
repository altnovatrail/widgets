// The parts of a scene of expr, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: a tile by its order from the left, "tile-1"; a box by
// its order, "op-1"; a box of the machine turned round under its box, "turn-op-1"; Pip's box,
// "box", and each of its cards, a number "box-15", an operation "box-add-3" or "box-take-3". The
// box lays its number cards on a line and its operation cards on a line of their own under them,
// each in the scene's order, and its parts follow that order. They follow the scene alone, never
// the layout or the state, so a part keeps its ID on an iPad and on a phone. A scene of rule cards
// or of a walk is not drawn yet, and has none.
//
// A lesson's step may hide each turned box and each card of Pip's box by its own name, so that the
// turned machine and the operations come on one scene from a later step with every other part where
// it stood: a hidden turned box keeps its room, and a card its cell. Tiles, boxes of the chain and
// the box itself never hide.
import { type Card, cardPart, opPart, tilePart, turnedPart } from "./chain.js";
import type { Scene } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "tile" | "op" | "turned"; readonly n: number }
  | { readonly id: string; readonly of: "box" }
  | { readonly id: string; readonly of: "card"; readonly card: Card };

/** Pip's box, as a part. */
export const BOX = "box";

/** The cards of Pip's box in the order it lays them: its numbers, then its operations. */
export const boxCards = (box: readonly Card[]): readonly Card[] => [
  ...box.filter((card) => typeof card === "number"),
  ...box.filter((card) => typeof card === "string"),
];

/**
 * Every part of the scene, in the order the panel reports them: each tile and the box after it,
 * along the chain; the turned boxes, where the scene turns the machine; Pip's box and its cards.
 * A turned box or a card the step's hidden parts name is left out; any other name hides nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  if (scene.mode !== "chain") return [];
  const named = new Set(hidden);
  const chain = scene.tiles.flatMap((_, i): Part[] => [
    { id: tilePart(i + 1), of: "tile", n: i + 1 },
    ...(i < scene.ops.length ? [{ id: opPart(i + 1), of: "op", n: i + 1 } as const] : []),
  ]);
  const turned = (scene.turned ?? []).flatMap((_, i): Part[] =>
    named.has(turnedPart(i + 1)) ? [] : [{ id: turnedPart(i + 1), of: "turned", n: i + 1 }],
  );
  const box: Part[] =
    scene.box.length === 0
      ? []
      : [
          { id: BOX, of: "box" },
          ...boxCards(scene.box).flatMap((card): Part[] =>
            named.has(cardPart(card)) ? [] : [{ id: cardPart(card), of: "card", card }],
          ),
        ];
  return [...chain, ...turned, ...box];
}
