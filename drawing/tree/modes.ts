// The panel of tree in either of its modes, with no DOM: a scene of ways is laid by layout.ts and
// what a state lays over it by shown.ts, a scene of coins by coinsLayout.ts and coinsShown.ts. The
// panel's document asks this module alone which, so the two modes never meet in one layout, and
// over which scenes it lays the learner's undo and reset.

import { orderOf, type Scene, type State } from "../../kinds/tree/kind.js";
import { drawable } from "../../kinds/tree/scene.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type CoinsLayout, coinsLayout } from "./coinsLayout.js";
import { coinsPartsOf, coinsShownFigures } from "./coinsShown.js";
import { inWays, type Layout, layout } from "./layout.js";
import { partsOf, shownFigures } from "./shown.js";
import type { Language } from "./text.js";

/** The panel laid in either mode. */
export type TreeLayout = Layout | CoinsLayout;

/** Whether a layout is of the mode of coins. */
export const isCoins = (l: TreeLayout): l is CoinsLayout => "holders" in l;

/**
 * The panel laid for a scene at a width: a tree of ways in the order the state holds, or coins,
 * with room for the rows of coins a showing lays, each of so many coins; without the options a
 * lesson's step hides, nor, on a task whose touches the host takes, the button that keeps a
 * payment; a tree the scene's moves leave partly undrawn whole where a showing lays it so.
 */
export const laidFor = (
  scene: Scene,
  width: number,
  state: State,
  rows: readonly number[] = [],
  hidden: readonly string[] = [],
  whole = false,
  hosted = false,
): TreeLayout =>
  inWays(scene)
    ? layout(scene, width, orderOf(scene, state), hidden, whole)
    : coinsLayout(scene, width, rows, hidden, hosted);

/**
 * Whether a tree of ways laid no longer stands as a state and its showing ask: it lies in another
 * order, or whole where no showing lays it so and the scene's moves leave some of it undrawn, or the
 * other way round.
 */
export const outgrown = (l: Layout, scene: Scene, state: State, whole: boolean): boolean =>
  l.order !== orderOf(scene, state) || l.whole !== (whole || drawable(scene) === null);

/** Every part the panel reports at a state, in the keys' order, in the layout's mode. */
export const partsAt = (l: TreeLayout, scene: Scene, state: State, lang: Language): StagePart[] =>
  isCoins(l) ? coinsPartsOf(l, scene, state, lang) : partsOf(l, scene, state, lang);

/** What a state lays over the layout, in the layout's mode. */
export const figuresAt = (
  l: TreeLayout,
  scene: Scene,
  state: State,
): { figures: Drawn[]; stamps: Stamp[] } =>
  isCoins(l) ? coinsShownFigures(l, scene, state) : shownFigures(l, scene, state);

/**
 * Whether the panel lays the learner's undo and reset over a scene: one of coins whose coins the
 * learner moves — takes, or tries a value on —, by the scene alone, so that the bar neither comes
 * nor goes with the width. A coin taken comes back by no move, and a finger has no key chord. An
 * option alone to choose takes none: a tap on it again lets it go, and the buttons would promise
 * coins that move. Nor does a scene of ways, or one of coins that plays nothing.
 */
export const undoes = (scene: Pick<Scene, "coins" | "take" | "guess">): boolean =>
  scene.coins !== null && (scene.take || scene.guess);
