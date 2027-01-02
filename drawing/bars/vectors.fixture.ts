// What the Node tests of the drawing of bars share: the scene vectors of each mode the kind reads,
// with the states their sequences reach, a scene by its vector's name, a scene of the tests' own,
// and the widths a panel is tried at.

import type { DoublingScene, DoublingState } from "../../kinds/bars/doubling.ts";
import { bars, things } from "../../kinds/bars/index.ts";
import type { JobScene, JobState } from "../../kinds/bars/job.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import type { LeastScene, LeastState } from "../../kinds/bars/least.ts";
import {
  isDoubling,
  isJob,
  isLeast,
  isPercent,
  isPlans,
  isPoints,
  isRatio,
  isStore,
  isStrips,
  isTenfold,
} from "../../kinds/bars/modes.ts";
import type { PercentScene, PercentState } from "../../kinds/bars/percent.ts";
import type { PlansScene, PlansState } from "../../kinds/bars/plans.ts";
import type { PointsScene, PointsState } from "../../kinds/bars/points.ts";
import type { RatioScene, RatioState } from "../../kinds/bars/ratio.ts";
import type { StoreScene, StoreState } from "../../kinds/bars/store.ts";
import type { StripsScene, StripsState } from "../../kinds/bars/stripsKind.ts";
import type { TenfoldScene, TenfoldState } from "../../kinds/bars/tenfold.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import { inParts } from "./layout.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

export const folder = new URL("../../kinds/bars/vectors/", import.meta.url);

const all = vectorsOf(folder, things);

/** Every vector of the mode of parts, with the states its sequences reach. */
export const vectors = all.filter(({ scene }) => inParts(scene));

/** Every vector of the mode of rows, with the states its sequences reach. */
export const rowVectors = all.filter(({ scene }) => !inParts(scene));

/** The scene of a vector of the mode of parts, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** The scene of a vector of the mode of rows, by its file's name without the extension. */
export const namedRows = (file: string): Scene => namedIn(rowVectors, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(things, input);

/** Every vector of the mode of strips, with the states its sequences reach. */
export const stripsVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isStrips(scene) ? [{ file, scene, states: states as readonly StripsState[] }] : [],
);

/** The scene of a vector of the mode of strips, by its file's name without the extension. */
export const namedStrips = (file: string): StripsScene => namedIn(stripsVectors, file);

/** Every vector of the mode of points, with the states its sequences reach. */
export const pointsVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isPoints(scene) ? [{ file, scene, states: states as readonly PointsState[] }] : [],
);

/** The scene of a vector of the mode of points, by its file's name without the extension. */
export const namedPoints = (file: string): PointsScene => namedIn(pointsVectors, file);

/** Every vector of the mode of a ratio, with the states its sequences reach. */
export const ratioVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isRatio(scene) ? [{ file, scene, states: states as readonly RatioState[] }] : [],
);

/** The scene of a vector of the mode of a ratio, by its file's name without the extension. */
export const namedRatio = (file: string): RatioScene => namedIn(ratioVectors, file);

/** Every vector of the mode of percents, with the states its sequences reach. */
export const percentVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isPercent(scene) ? [{ file, scene, states: states as readonly PercentState[] }] : [],
);

/** The scene of a vector of the mode of percents, by its file's name without the extension. */
export const namedPercent = (file: string): PercentScene => namedIn(percentVectors, file);

/** Every vector of the mode of two plans, with the states its sequences reach. */
export const plansVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isPlans(scene) ? [{ file, scene, states: states as readonly PlansState[] }] : [],
);

/** The scene of a vector of the mode of two plans, by its file's name without the extension. */
export const namedPlans = (file: string): PlansScene => namedIn(plansVectors, file);

/** Every vector of the mode of a job, with the states its sequences reach. */
export const jobVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isJob(scene) ? [{ file, scene, states: states as readonly JobState[] }] : [],
);

/** The scene of a vector of the mode of a job, by its file's name without the extension. */
export const namedJob = (file: string): JobScene => namedIn(jobVectors, file);

/** Every vector of the mode of pieces that double, with the states its sequences reach. */
export const doublingVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isDoubling(scene) ? [{ file, scene, states: states as readonly DoublingState[] }] : [],
);

/** The scene of a vector of the mode of pieces that double, by its file's name without the extension. */
export const namedDoubling = (file: string): DoublingScene => namedIn(doublingVectors, file);

/** Every vector of the mode of a point moved, with the states its sequences reach. */
export const tenfoldVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isTenfold(scene) ? [{ file, scene, states: states as readonly TenfoldState[] }] : [],
);

/** The scene of a vector of the mode of a point moved, by its file's name without the extension. */
export const namedTenfold = (file: string): TenfoldScene => namedIn(tenfoldVectors, file);

/** Every vector of the mode of the least there can be, with the states its sequences reach. */
export const leastVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isLeast(scene) ? [{ file, scene, states: states as readonly LeastState[] }] : [],
);

/** The scene of a vector of the mode of the least there can be, by its file's name without the extension. */
export const namedLeast = (file: string): LeastScene => namedIn(leastVectors, file);

/** Every vector of the mode of a store that is refilled, with the states its sequences reach. */
export const storeVectors = vectorsOf(folder, bars).flatMap(({ file, scene, states }) =>
  isStore(scene) ? [{ file, scene, states: states as readonly StoreState[] }] : [],
);

/** The scene of a vector of the mode of a store that is refilled, by its file's name without the extension. */
export const namedStore = (file: string): StoreScene => namedIn(storeVectors, file);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
