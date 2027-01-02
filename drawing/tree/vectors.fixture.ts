// What the Node tests of the drawing of tree share: the scene vectors of the mode of ways and of the
// mode of coins, with the states their sequences reach, a scene by its vector's name, a scene of
// the tests' own, and the widths a panel is tried at.
import { tree } from "../../kinds/tree/index.ts";
import type { Scene } from "../../kinds/tree/kind.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import { inWays } from "./layout.ts";

/**
 * The widths of a panel that comes while a phone's sheet is drawn back, or fills a phone's sheet
 * beside the tools, narrower than the brief's phone.
 */
export const NARROW = [210, 246, 287] as const;

/**
 * The widths every vector is laid at: the narrow ones, the phone's panel, a phone's whole width and
 * the test host's.
 */
export const WIDTHS = [...NARROW, PANEL, 390, 640] as const;

export const folder = new URL("../../kinds/tree/vectors/", import.meta.url);

const all = vectorsOf(folder, tree);

/** Every vector of the mode of ways, with the states its sequences reach. */
export const vectors = all.filter(({ scene }) => inWays(scene));

/** The scene of a vector of the mode of ways, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** Every vector of the mode of coins, with the states its sequences reach. */
export const coinVectors = all.filter(({ scene }) => scene.coins !== null);

/** Every vector of places, every one of a table of matches, and both, with the states they reach. */
export const placeVectors = all.filter(({ scene }) => scene.choices !== null);
export const matchVectors = all.filter(({ scene }) => scene.matches !== null);
export const boardVectors = [...placeVectors, ...matchVectors];

/** Every vector of equal cases, with the states they reach. */
export const casesVectors = all.filter(({ scene }) => scene.cases !== null);

/** The scene of a vector of equal cases, by its file's name without the extension. */
export const namedCases = (file: string): Scene => namedIn(casesVectors, file);

/** The scene of a vector of places or of matches, by its file's name without the extension. */
export const namedBoard = (file: string): Scene => namedIn(boardVectors, file);

/** The scene of a vector of the mode of coins, by its file's name without the extension. */
export const namedCoins = (file: string): Scene => namedIn(coinVectors, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(tree, input);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
