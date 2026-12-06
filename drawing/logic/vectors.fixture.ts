// What the Node tests of logic's drawing share: the scene vectors the kind reads, a scene by its
// vector's name, a scene of the tests' own, and what holds a box within another and apart.
import { readdirSync, readFileSync } from "node:fs";
import { logic } from "../../kinds/logic/index.ts";
import type { Scene, State } from "../../kinds/logic/kind.ts";

/** The panel of the brief's phone of 390 CSS px: the sheet of 306 less its sides. */
export const PANEL = 298;

const folder = new URL("../../kinds/logic/vectors/", import.meta.url);

interface Vector {
  readonly scene: unknown;
  readonly sequences?: readonly (readonly { readonly state?: State }[])[];
}

/** Every vector whose scene the kind reads, with the states its sequences reach, the start first. */
export const vectors: readonly {
  readonly file: string;
  readonly scene: Scene;
  readonly states: readonly State[];
}[] = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort((a, b) => Number(a > b) - Number(a < b))
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as Vector;
    const read = logic.read(vector.scene);
    if (!read.ok) return [];
    const reached = (vector.sequences ?? []).flatMap((sequence) =>
      sequence.flatMap((step) => (step.state === undefined ? [] : [step.state])),
    );
    return [{ file, scene: read.scene, states: [logic.start(read.scene), ...reached] }];
  });

/** The scene of a vector, by its file's name without the extension. */
export function named(file: string): Scene {
  const vector = vectors.find((v) => v.file === `${file}.json`);
  if (vector === undefined) throw new Error(`no vector ${file}`);
  return vector.scene;
}

/** The scene of a vector as JSON, to change a member of. */
export function jsonOf(file: string): Record<string, unknown> {
  const vector = JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Vector;
  return vector.scene as Record<string, unknown>;
}

/** A scene of the tests' own, read by the kind. */
export function sceneOf(input: unknown): Scene {
  const read = logic.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

export { overlap, within } from "../boxes.fixture.ts";
