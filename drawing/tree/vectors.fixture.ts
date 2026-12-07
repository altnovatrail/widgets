// What the Node tests of the drawing of tree share: the scene vectors of the mode of ways, with the
// states their sequences reach, a scene by its vector's name, a scene of the tests' own, and the
// widths a panel is tried at.
import { tree } from "../../kinds/tree/index.ts";
import type { Scene } from "../../kinds/tree/kind.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import { inWays } from "./layout.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

export const folder = new URL("../../kinds/tree/vectors/", import.meta.url);

/** Every vector of the mode of ways, with the states its sequences reach. */
export const vectors = vectorsOf(folder, tree).filter(({ scene }) => inWays(scene));

/** The scene of a vector of the mode of ways, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(tree, input);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
