// What the Node tests of the drawing of dots share: every scene vector the kind reads, and those
// of lines and of squared paper, of bands, of sticks and of digits apart; a scene, read and as
// JSON, by its vector's name; a scene of the tests' own; the widths a panel is tried at; and what
// the test host's reading asks of every part's outline.
import { expect } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Scene } from "../../kinds/dots/kind.ts";
import { outlineProblems } from "../../template/outline.ts";
import type { StagePart } from "../panel.ts";
import { jsonIn, namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/dots/vectors/", import.meta.url);

/** Every vector the kind reads, of whatever it draws, with the states its sequences reach. */
export const allVectors = vectorsOf(folder, dots);

/** Every vector of a drawing of lines or of squared paper, with the states its sequences reach. */
export const vectors = allVectors.filter(({ scene }) => scene.drawing.points.length > 0);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/**
 * Every vector of bands on a lattice, with the states its sequences reach and, where it plays
 * check, every band checked at once, which no tap makes and which lays the most.
 */
export const bandVectors = allVectors
  .filter(({ scene }) => scene.bands.length > 0)
  .map((v) => ({
    ...v,
    states: v.scene.plays.has("check")
      ? [...v.states, { ...v.states[0], checked: v.scene.bands.map((b) => b.id) }]
      : v.states,
  }));

/** The scene of a vector of bands, by its file's name without the extension. */
export const bandsNamed = (file: string): Scene => namedIn(bandVectors, file);

/** Every vector of sticks on a lattice, with the states its sequences reach. */
export const stickVectors = allVectors.filter(({ scene }) => scene.sticks !== null);

/** The scene of a vector of sticks, by its file's name without the extension. */
export const sticksNamed = (file: string): Scene => namedIn(stickVectors, file);

/** Every vector of digits and signs, with the states its sequences reach. */
export const textVectors = allVectors.filter(({ scene }) => scene.digits !== null);

/** The scene of a vector of digits, by its file's name without the extension. */
export const textNamed = (file: string): Scene => namedIn(textVectors, file);

/** A vector's scene as JSON, as its file holds it, by the file's name without the extension. */
export const jsonOf = (file: string): Record<string, unknown> => jsonIn(folder, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(dots, input);

/**
 * The lesson's key with its copies and Pip's choice together, as JSON, as a task of the topic plays
 * them: the lesson's own scene keeps copies and plays no choice.
 */
export const keyChoosingJson: Record<string, unknown> = {
  ...jsonOf("dots-lesson-key-copies"),
  operations: { pick: {}, keep: {}, choose: {} },
};

/** That scene, read by the kind. */
export const keyChoosing: Scene = sceneOf(keyChoosingJson);

/** Each outline holds what the protocol asks of one beyond its schema, and its schema's counts. */
export function expectOutlines(
  parts: readonly Pick<StagePart, "id" | "box" | "outline">[],
  at: string,
): void {
  for (const part of parts) {
    if (part.outline === undefined) continue;
    expect(outlineProblems(part.id, part.box, part.outline), at).toEqual([]);
    expect(part.outline.length, `${at} ${part.id}`).toBeLessThanOrEqual(16);
    for (const polygon of part.outline) {
      expect(polygon.length, `${at} ${part.id}`).toBeGreaterThanOrEqual(3);
      expect(polygon.length, `${at} ${part.id}`).toBeLessThanOrEqual(32);
    }
  }
}

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
