// What the Node tests of the drawing of bars share: the scene vectors of each mode the kind reads,
// with the states their sequences reach, a scene by its vector's name, a scene of the tests' own,
// and the widths a panel is tried at.
import { bars, things } from "../../kinds/bars/index.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import { isPoints, isStrips } from "../../kinds/bars/modes.ts";
import type { PointsScene, PointsState } from "../../kinds/bars/points.ts";
import type { StripsScene, StripsState } from "../../kinds/bars/stripsKind.ts";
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

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
