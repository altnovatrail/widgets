// What the Node tests of the drawing of cycle share: the scene vectors of a dial the kind reads,
// with the states their sequences reach, a scene by its vector's name, a scene of the tests' own,
// and the widths a panel is tried at.
import { cycle } from "../../kinds/cycle/index.ts";
import { type DialScene, onPage, onWheel, type Scene } from "../../kinds/cycle/kind.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

const onDial = (scene: Scene): scene is DialScene => !onWheel(scene) && !onPage(scene);

/** Every vector of a dial, with the states its sequences reach. */
export const vectors = vectorsOf(folder, cycle).flatMap(({ file, scene, states }) =>
  onDial(scene) ? [{ file, scene, states }] : [],
);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): DialScene => namedIn(vectors, file);

/** A dial of the tests' own, read by the kind. */
export const dialOf = (input: unknown): DialScene => readBy(cycle, input) as DialScene;

export { overlap, within } from "../boxes.fixture.ts";
// The test host's reading of an outline, as the panel of dots holds its parts to it.
export { expectOutlines } from "../dots/vectors.fixture.ts";
export { PANEL };
