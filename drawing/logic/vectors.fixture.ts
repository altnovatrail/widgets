// What the Node tests of logic's drawing share: the scene vectors the kind reads, a scene by its
// vector's name, a scene of the tests' own, and what holds a box within another and apart.
import { logic } from "../../kinds/logic/index.ts";
import type { Scene } from "../../kinds/logic/kind.ts";
import { jsonIn, namedIn, readBy, vectorsOf } from "../vectors.fixture.ts";

const folder = new URL("../../kinds/logic/vectors/", import.meta.url);

/** Every vector whose scene the kind reads, with the states its sequences reach, the start first. */
const all = vectorsOf(folder, logic);

/** Those of a match or of tellers, which the panel lays by its own layout. */
export const vectors = all.filter(({ scene }) => scene.alone === null);

/** Those of a picture of its own, which its module lays. */
export const aloneVectors = all.filter(({ scene }) => scene.alone !== null);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(all, file);

/** The scene of a vector as JSON, to change a member of. */
export const jsonOf = (file: string): Record<string, unknown> => jsonIn(folder, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(logic, input);

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL } from "../vectors.fixture.ts";
