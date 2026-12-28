// What the Node tests of the drawing of boxes share: the scene vectors of a bag and those of its
// two other modes, with the states their sequences reach, a scene by its vector's name, a scene of
// the tests' own, and the widths a panel is tried at.
import { bag, boxes } from "../../kinds/boxes/index.ts";
import type { Scene } from "../../kinds/boxes/kind.ts";
import { isBag } from "../../kinds/boxes/modes.ts";
import { namedIn, PANEL, type ReadVector, readBy, vectorsOf } from "../vectors.fixture.ts";
import type { UnitsScene, UnitsState } from "./unitsShown.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);

/** Every vector whose scene is a bag, with the states its sequences reach. */
export const vectors = vectorsOf(folder, bag);

/** Every vector of things shared out or of heaps, with the states its sequences reach. */
export const unitsVectors = vectorsOf(folder, boxes).filter(
  (v) => !isBag(v.scene),
) as readonly ReadVector<UnitsScene, UnitsState>[];

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** The scene of a vector of things shared out or of heaps, in the same way. */
export const unitsNamed = (file: string): UnitsScene => namedIn(unitsVectors, file);

/** A bag of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(bag, input);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
