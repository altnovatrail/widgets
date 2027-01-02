// The panel of tree in each of its modes, with no DOM: a scene of ways is laid by layout.ts and what
// a state lays over it by shown.ts, a scene of coins by coinsLayout.ts and coinsShown.ts, one of
// places by placesLayout.ts and placesShown.ts, a table of matches by matchesLayout.ts and
// matchesShown.ts, and a scene of equal cases by casesPanel.ts. The panel's document asks this module
// alone which, so no two modes meet in one layout, and over which scenes it lays the learner's undo
// and reset.

import { inCases } from "../../kinds/tree/cases.js";
import { inPlaces } from "../../kinds/tree/choicesPlay.js";
import { orderOf, type Scene, type State } from "../../kinds/tree/kind.js";
import { inMatches } from "../../kinds/tree/matchesPlay.js";
import { drawable } from "../../kinds/tree/scene.js";
import type { Fitted } from "../cells/alonePicture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { StagePart } from "../panel.js";
import { casesLayout } from "./casesPanel.js";
import { type CasesLayout, nowOf } from "./casesPicture.js";
import { type CoinsLayout, coinsLayout } from "./coinsLayout.js";
import { coinsPartsOf, coinsShownFigures } from "./coinsShown.js";
import { inWays, type Layout, layout } from "./layout.js";
import { type MatchesLayout, matchesLayout } from "./matchesLayout.js";
import { matchesFigures, matchesPartsOf } from "./matchesShown.js";
import { type PlacesLayout, placesLayout } from "./placesLayout.js";
import { placesFigures, placesPartsOf } from "./placesShown.js";
import type { Showing } from "./showings.js";
import { partsOf, shownFigures } from "./shown.js";
import type { Language } from "./text.js";

/** The panel laid for places or for a table of matches. */
export type BoardLayout = PlacesLayout | MatchesLayout;

/** The panel laid in any mode. */
export type TreeLayout = Layout | CoinsLayout | BoardLayout | CasesLayout;

/** Whether a layout is of places or of matches. */
export const isBoard = (l: TreeLayout): l is BoardLayout => "foot" in l;

/** Whether a layout is of equal cases. */
export const isCases = (l: TreeLayout): l is CasesLayout => "picture" in l;

/** Whether a layout is of the tree of ways. */
export const isWays = (l: TreeLayout): l is Layout => "nodes" in l;

/** Whether a layout is of the mode of coins. */
export const isCoins = (l: TreeLayout): l is CoinsLayout => "holders" in l;

/**
 * The panel laid for a scene at a width: a tree of ways in the order the state holds, or coins,
 * places or matches, with room for the rows of coins a showing lays, each of so many coins, or at
 * the foot for its one line of numbers; without the options a
 * lesson's step hides, nor, on a task whose touches the host takes, the button that keeps a
 * payment or opens a place; a tree the scene's moves leave partly undrawn whole where a showing lays it so.
 */
export const laidFor = (
  scene: Scene,
  width: number,
  state: State,
  rows: readonly number[] = [],
  hidden: readonly string[] = [],
  whole = false,
  hosted = false,
): TreeLayout => {
  if (inCases(scene)) return casesLayout(scene, width, hosted);
  if (inPlaces(scene)) return placesLayout(scene, width, rows.length > 0, hidden, hosted);
  if (inMatches(scene)) return matchesLayout(scene, width, rows.length > 0, hidden);
  return inWays(scene)
    ? layout(scene, width, orderOf(scene, state), hidden, whole)
    : coinsLayout(scene, width, rows, hidden, hosted);
};

/** The rows a showing lays under a panel, each by its length: of coins, or its one line of numbers. */
export const rowsShown = (showing: Showing | undefined): readonly number[] =>
  showing === undefined || showing.line === null
    ? (showing?.rows ?? []).map((row) => row.length)
    : [1];

/** The rows a layout keeps room for, as `rowsShown` counts them. */
export function rowsLaid(l: CoinsLayout | BoardLayout | CasesLayout): readonly number[] {
  if (isCases(l)) return [];
  if (isCoins(l)) return l.ways.map((row) => row.length);
  return l.foot === null ? [] : [1];
}

/**
 * Whether a tree of ways laid no longer stands as a state and its showing ask: it lies in another
 * order, or whole where no showing lays it so and the scene's moves leave some of it undrawn, or the
 * other way round.
 */
export const outgrown = (l: Layout, scene: Scene, state: State, whole: boolean): boolean =>
  l.order !== orderOf(scene, state) || l.whole !== (whole || drawable(scene) === null);

/**
 * Every part the panel reports at a state, in the keys' order, in the layout's mode; of equal cases
 * with the answer where the tutor shows it.
 */
export function partsAt(
  l: TreeLayout,
  scene: Scene,
  state: State,
  lang: Language,
  answered = false,
): StagePart[] {
  if (isCases(l)) {
    return inCases(scene) ? [...l.picture.parts(nowOf(scene, state, lang, answered))] : [];
  }
  if ("places" in l) return inPlaces(scene) ? placesPartsOf(l, scene, state, lang) : [];
  if ("teams" in l) return inMatches(scene) ? matchesPartsOf(l, scene, state, lang) : [];
  return isCoins(l) ? coinsPartsOf(l, scene, state, lang) : partsOf(l, scene, state, lang);
}

/** What a state lays over the layout, in the layout's mode, its words in a language. */
export function figuresAt(
  l: TreeLayout,
  scene: Scene,
  state: State,
  lang: Language = "en",
  answered = false,
): { figures: Fitted[]; stamps: Stamp[] } {
  const none = { figures: [], stamps: [] };
  if (isCases(l)) {
    if (!inCases(scene)) return none;
    return {
      figures: [...l.picture.figures(nowOf(scene, state, lang, answered))],
      stamps: [...l.picture.stamps],
    };
  }
  if ("places" in l) return inPlaces(scene) ? placesFigures(l, scene, state, lang) : none;
  if ("teams" in l) return inMatches(scene) ? matchesFigures(l, scene, state, lang) : none;
  return isCoins(l) ? coinsShownFigures(l, scene, state) : shownFigures(l, scene, state);
}

/**
 * Whether the panel lays the learner's undo and reset over a scene: one of coins whose coins the
 * learner moves — takes, or tries a value on —, by the scene alone, so that the bar neither comes
 * nor goes with the width. A coin taken comes back by no move, and a finger has no key chord. An
 * option alone to choose takes none: a tap on it again lets it go, and the buttons would promise
 * coins that move. Nor does a scene of ways, one of coins that plays nothing, or one of places or of
 * matches, whose taps go round to where they began or only open.
 */
export const undoes = (scene: Pick<Scene, "coins" | "take" | "guess">): boolean =>
  scene.coins !== null && (scene.take || scene.guess);
