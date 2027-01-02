// The parts of a scene of games on places: the line of whose turn it is; the squares; the squares
// nobody may cover, told under them; and the button of the opponent's own turn. A lesson's step may
// hide which squares are out, since to find them is a step of its own, and the button.
import { countOf, free } from "./places.js";
import { type PlacesState, positionIn, standingOf } from "./placesKind.js";
import type { PlacesScene } from "./placesScene.js";

export type PlacesPart =
  | { readonly id: string; readonly of: "turn" | "out" | "answer" }
  | { readonly id: string; readonly of: "square"; readonly n: number };

/** The squares that lie beside a covered one. */
export const OUT = "out";
export const squarePart = (n: number): string => `square-${n}`;

/** The names of the parts every game has, as parts.ts gives them, which reads this module. */
const TURN = "turn";
const ANSWER = "answer";

/** Whether the scene says whose turn it is or what two squares are lit: it plays something. */
export const saysTurn = ({ plays }: PlacesScene): boolean => plays.size > 0;

/** Every part at a state but those the step hides; any other ID hides nothing. */
export function placesParts(
  scene: PlacesScene,
  hidden: readonly string[],
  state: PlacesState,
): PlacesPart[] {
  const { covered, turn } = positionIn(standingOf(scene, state));
  const others =
    scene.plays.has("cover") && turn === "other" && free(scene.ground.places, covered).length > 0;
  const count = countOf(scene.ground.places);
  const all: PlacesPart[] = [
    ...(saysTurn(scene) ? [{ id: TURN, of: "turn" } as const] : []),
    ...Array.from({ length: count }, (_, i) => i + 1).map(
      (n): PlacesPart => ({ id: squarePart(n), of: "square", n }),
    ),
    ...(others ? [{ id: ANSWER, of: "answer" } as const] : []),
    { id: OUT, of: "out" },
  ];
  return all.filter(({ id }) => (id !== OUT && id !== ANSWER) || !hidden.includes(id));
}
