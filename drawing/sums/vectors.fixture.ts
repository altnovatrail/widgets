// What the Node tests of the drawing of sums share: the scene vectors of a wall or a magic figure,
// and those of a target, with the states their sequences reach, a scene by its vector's name, a
// scene of the tests' own, and the widths a panel is tried at.
import { sums } from "../../kinds/sums/index.ts";
import type { Scene } from "../../kinds/sums/kind.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import { inFigure } from "./layout.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/sums/vectors/", import.meta.url);

const all = vectorsOf(folder, sums);

/** Every vector of a wall or a magic figure, with the states its sequences reach. */
export const vectors = all.filter(({ scene }) => inFigure(scene));

/** Every vector of a target, with the states its sequences reach. */
export const targetVectors = all.filter(({ scene }) => scene.targets !== null);

/** Every vector of a picture of its own, with the states its sequences reach. */
export const aloneVectors = all.filter(({ scene }) => scene.alone !== null);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(all, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(sums, input);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
