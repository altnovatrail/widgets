// The solver's showings on the panels of places and of matches, worked out with no DOM from the
// scene as the kind reads it, with no search. The ways of places: the count of every place in green
// and their working at the panel's foot, "5 × 4 × 3 = 60". The answer: of a number, its working and
// the option of it ringed; of places to open or a frame to lay, the button ringed; of a team's
// points, the one table that keeps what is told, in green where the state has it otherwise; of a
// table to fill, each match still to turn ringed in both its cells. The foot's room comes with a
// working and goes with it, so nothing above it moves. The parts laid under a showing say it.

import { branchOf, choiceOfPlace, OPEN, placePart, SAME } from "../../kinds/tree/choices.js";
import {
  allOpen,
  type ChoicesScene,
  inPlaces,
  openOf,
  placesMeet,
} from "../../kinds/tree/choicesPlay.js";
import type { Scene, State } from "../../kinds/tree/kind.js";
import {
  inMatches,
  type MatchesScene,
  stillToTurn,
  tableIn,
  workingOf,
} from "../../kinds/tree/matchesPlay.js";
import { optionPart } from "../../kinds/tree/scene.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { lineFigure } from "./board.js";
import { saidOf } from "./boardText.js";
import type { MatchesLayout } from "./matchesLayout.js";
import { answerFace, cellsOf, tableShown } from "./matchesShown.js";
import type { PlacesLayout } from "./placesLayout.js";
import { answerLine, claimLine, countsShown } from "./placesShown.js";
import { NOTHING, type Showing } from "./showings.js";
import { type Language, said } from "./text.js";

/** The option of the answer, by its part; none where the scene lays none. */
const optionOf = (scene: Scene): string[] =>
  scene.answering === null ? [] : [optionPart(scene.answering)];

/** The ways of a scene of places, whatever its goal; refused on a table of matches, `no-ways`. */
export function boardWays(scene: Scene): Showing | string {
  if (!inPlaces(scene)) return "no-ways";
  const ways = scene.choices.ways === "sets" ? "sets" : "ends";
  const line = `${claimLine(scene, "ends")}${ways === "sets" ? `, ${claimLine(scene, "sets")}` : ""}`;
  return { ...NOTHING, counts: true, line };
}

/** The answer of a goal of places; refused where the state meets a goal of the taps, `no-answer`. */
function placesAnswer(scene: Scene & ChoicesScene, state: State): Showing | string {
  const met = placesMeet(scene, state);
  if (met === true) return "no-answer";
  if (met === false) return { ...NOTHING, framed: [allOpen(scene, state) ? SAME : OPEN] };
  const counts = scene.goal?.choices !== "orders";
  return { ...NOTHING, counts, line: answerLine(scene), framed: optionOf(scene) };
}

/** The answer of a goal of matches; refused where the table is filled as the goal asks, `no-answer`. */
function matchesAnswerShown(scene: Scene & MatchesScene, state: State): Showing | string {
  const { goal, matches } = scene;
  if (goal?.matches === "fill") {
    const still = stillToTurn(scene, tableIn(scene, state));
    if (still.length === 0) return "no-answer";
    return { ...NOTHING, framed: still.flatMap((id) => cellsOf(matches, id)) };
  }
  const results = goal?.matches === "points" ? (scene.tables[0] ?? null) : null;
  return { ...NOTHING, results, line: workingOf(scene), framed: optionOf(scene) };
}

/** The answer of a scene of either mode; refused with no goal, `no-goal`. */
export function boardAnswer(scene: Scene, state: State): Showing | string {
  if (scene.goal === null) return "no-goal";
  if (inPlaces(scene)) return placesAnswer(scene, state);
  return inMatches(scene) ? matchesAnswerShown(scene, state) : "no-ways";
}

/**
 * The parts a showing rings on a layout. Where the host takes the touches no button is laid: in its
 * place the place it opens next is ringed, or the choices whose set it frames.
 */
function ringedOn(
  l: PlacesLayout | MatchesLayout,
  scene: Scene,
  state: State,
  { framed }: Showing,
): readonly string[] {
  if (!("places" in l) || l.button !== null || !inPlaces(scene)) return framed;
  return framed.flatMap((id) => {
    if (id === OPEN) return [placePart(openOf(scene, state) + 1)];
    if (id !== SAME) return [id];
    return branchOf(scene.choices).map((choice, i) => choiceOfPlace(i + 1, choice));
  });
}

/** What a showing lays over the state's figures, and the parts it rings. */
export function boardShownLaid(
  l: PlacesLayout | MatchesLayout,
  scene: Scene,
  state: State,
  showing: Showing,
): { figures: Drawn[]; stamps: []; marks: Mark[] } {
  const figures: Drawn[] = [];
  if ("places" in l && showing.counts) figures.push(...countsShown(l));
  if ("teams" in l && inMatches(scene) && showing.results !== null) {
    figures.push(...tableShown(l, scene, state, showing.results));
  }
  if (showing.line !== null && l.foot !== null) {
    figures.push(lineFigure("claim shown", l.foot, showing.line, l.device));
  }
  const ringed = ringedOn(l, scene, state, showing);
  return { figures, stamps: [], marks: ringed.map((id) => ({ id, kind: "answer" })) };
}

/**
 * The parts with what a showing says of each, after what the state says: a place's count and a
 * cell's points of the table that answers, "answer 4"; a part ringed, "answer"; and the working at
 * the foot, which is no part, on the option ringed, or on the first part where none is laid.
 */
export function boardShownSaid(
  l: PlacesLayout | MatchesLayout,
  scene: Scene,
  state: State,
  parts: readonly StagePart[],
  showing: Showing,
  lang: Language,
): StagePart[] {
  const { answer } = said(lang);
  const framed = new Set(ringedOn(l, scene, state, showing));
  const values = new Map<string, string>();
  if ("places" in l && showing.counts) {
    for (const { id, place } of l.places) values.set(id, String(place.count));
  }
  if ("teams" in l && inMatches(scene) && showing.results !== null) {
    for (const cell of l.teams.flatMap((row) => row.cells)) {
      values.set(cell.id, answerFace(scene.matches, showing.results, cell));
    }
  }
  const working = (parts.find(({ id }) => framed.has(id)) ?? parts[0])?.id;
  return parts.map((part) => {
    const value = values.get(part.id);
    const line = part.id === working ? (showing.line ?? "") : "";
    const look = saidOf(
      part.look,
      value !== undefined && `${answer} ${value}`,
      value === undefined && framed.has(part.id) && answer,
      line,
    );
    return look === part.look ? part : { ...part, look };
  });
}
