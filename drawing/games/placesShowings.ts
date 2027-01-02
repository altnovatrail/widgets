// The tutor's showings on places, worked out with no DOM by the game itself: the next square to
// cover, the opponent's button or the partner asked; and the answer — every square sure to win, the
// partner, or the squares of both to the learner's win.
import { free, winning } from "../../kinds/games/places.js";
import {
  nextPlace,
  type PlacesState,
  placesMeet,
  placesStart,
  positionIn,
  standingOf,
} from "../../kinds/games/placesKind.js";
import { squarePart } from "../../kinds/games/placesParts.js";
import type { PlacesScene } from "../../kinds/games/placesScene.js";
import { placesMoved } from "./placesShown.js";
import { NOTHING, type Showing } from "./showings.js";

interface Seen {
  readonly scene: PlacesScene;
  readonly state: PlacesState;
}

const over = ({ scene, state }: Seen): boolean =>
  free(scene.ground.places, positionIn(standingOf(scene, state)).covered).length === 0;

/** The next move toward the goal by its part, refused as a heap's is. */
export function placesNext({ scene, state }: Seen): Showing | string {
  const { goal } = scene;
  if (goal === null) return "no-goal";
  if (placesMeet(scene, state)) return "met";
  if (goal.asks === "partner") return { ...NOTHING, next: [squarePart(goal.to)] };
  if (over({ scene, state })) return "over";
  const move = nextPlace(scene, state);
  return move === undefined ? "no-answer" : { ...NOTHING, next: placesMoved(move) };
}

/** The answer, refused as a heap's is: a square asked first, once one was covered, is `past`. */
export function placesAnswer({ scene, state }: Seen): Showing | string {
  const { goal, ground } = scene;
  if (goal === null) return "no-goal";
  if (goal.asks === "partner") return { ...NOTHING, answer: [squarePart(goal.to)] };
  const now = positionIn(standingOf(scene, state));
  if (goal.asks !== "win") {
    const { covered } = positionIn(standingOf(scene, placesStart(scene)));
    return now.covered.length === covered.length
      ? { ...NOTHING, answer: goal.squares.map(squarePart) }
      : "past";
  }
  if (placesMeet(scene, state)) return "met";
  if (over({ scene, state })) return "over";
  const covers = winning(ground, now);
  if (covers === null) return "no-answer";
  const of = (who: string) =>
    covers.filter((cover) => cover.who === who).map(({ square }) => squarePart(square));
  return { ...NOTHING, answer: of("child"), theirs: of("other") };
}
