// What the Node tests of the drawing of cycle share: the scene vectors of a dial, a wheel, a page
// or a strip and two clocks that part the kind reads, with the states their sequences reach, a
// scene by its vector's name, a scene of the tests' own, and the widths a panel is tried at.

import type { DriftScene } from "../../kinds/cycle/driftScene.ts";
import { cycle } from "../../kinds/cycle/index.ts";
import { type DialScene, onDial, onDrift, onPage, onWheel } from "../../kinds/cycle/kind.ts";
import type { PageScene } from "../../kinds/cycle/pageScene.ts";
import type { WheelScene } from "../../kinds/cycle/wheelScene.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

const all = vectorsOf(folder, cycle);

/** Every vector of a dial, with the states its sequences reach. */
export const vectors = all.flatMap(({ file, scene, states }) =>
  onDial(scene) ? [{ file, scene, states }] : [],
);

/** Every vector of a wheel, with the states its sequences reach. */
export const wheels = all.flatMap(({ file, scene, states }) =>
  onWheel(scene) ? [{ file, scene, states }] : [],
);

/** Every vector of a month's page or a strip of dates, with the states its sequences reach. */
export const pages = all.flatMap(({ file, scene, states }) =>
  onPage(scene) ? [{ file, scene, states }] : [],
);

/** Every vector of two clocks that part, with the states its sequences reach. */
export const drifts = all.flatMap(({ file, scene, states }) =>
  onDrift(scene) ? [{ file, scene, states }] : [],
);

/** The scene of a vector of two clocks that part, by its file's name without the extension. */
export const namedDrift = (file: string): DriftScene => namedIn(drifts, file);

/** Two clocks that part of the tests' own, read by the kind. */
export const driftOf = (input: unknown): DriftScene => readBy(cycle, input) as DriftScene;

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): DialScene => namedIn(vectors, file);

/** The scene of a wheel's vector, by its file's name without the extension. */
export const namedWheel = (file: string): WheelScene => namedIn(wheels, file);

/** The scene of a page's or a strip's vector, by its file's name without the extension. */
export const namedPage = (file: string): PageScene => namedIn(pages, file);

/** A page or a strip of the tests' own, read by the kind. */
export const pageOf = (input: unknown): PageScene => readBy(cycle, input) as PageScene;

/** A dial of the tests' own, read by the kind. */
export const dialOf = (input: unknown): DialScene => readBy(cycle, input) as DialScene;

/** A wheel of the tests' own, read by the kind. */
export const wheelOf = (input: unknown): WheelScene => readBy(cycle, input) as WheelScene;

export { overlap, within } from "../boxes.fixture.ts";
// The test host's reading of an outline, as the panel of dots holds its parts to it.
export { expectOutlines } from "../dots/vectors.fixture.ts";
export { PANEL };
