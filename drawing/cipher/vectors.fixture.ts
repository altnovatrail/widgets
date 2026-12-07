// What the Node tests of the drawing of cipher share: the scene vectors, with the states their
// sequences reach, a scene by its vector's name, a scene of the tests' own, and the widths a panel
// is tried at.
import { cipher } from "../../kinds/cipher/index.ts";
import type { Scene } from "../../kinds/cipher/kind.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/cipher/vectors/", import.meta.url);

/** Every vector the kind reads, with the states its sequences reach. */
export const vectors = vectorsOf(folder, cipher);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(cipher, input);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
