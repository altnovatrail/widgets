// What the Node tests of the panels share of a kind's scene vectors: every vector whose scene the
// kind reads, with the states its sequences reach, a scene by its vector's name, a vector's scene as
// JSON, a scene of the tests' own read by the kind, and the width of a phone's panel.
import { readdirSync, readFileSync } from "node:fs";
import type { Read } from "../cores/kind.ts";

/** The panel of a brief's phone of 390 CSS px: the sheet of 306 less its sides. */
export const PANEL = 298;

/** What the fixture asks of a kind: its reading of a scene, and the state a scene starts at. */
interface Reads<Scene, State> {
  read(input: unknown): Read<Scene>;
  start(scene: Scene): State;
}

interface Vector<State> {
  readonly scene: unknown;
  readonly sequences?: readonly (readonly { readonly state?: State }[])[];
}

/** A vector the kind reads: its file, its scene and its states, the start first. */
export interface ReadVector<Scene, State> {
  readonly file: string;
  readonly scene: Scene;
  readonly states: readonly State[];
}

const vectorOf = <State>(folder: URL, file: string): Vector<State> =>
  JSON.parse(readFileSync(new URL(file, folder), "utf8")) as Vector<State>;

/** Every vector of a folder whose scene the kind reads, with the states its sequences reach. */
export function vectorsOf<Scene, State>(
  folder: URL,
  kind: Reads<Scene, State>,
): readonly ReadVector<Scene, State>[] {
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => Number(a > b) - Number(a < b))
    .flatMap((file) => {
      const vector = vectorOf<State>(folder, file);
      const read = kind.read(vector.scene);
      if (!read.ok) return [];
      const reached = (vector.sequences ?? []).flatMap((sequence) =>
        sequence.flatMap((step) => (step.state === undefined ? [] : [step.state])),
      );
      return [{ file, scene: read.scene, states: [kind.start(read.scene), ...reached] }];
    });
}

/** The scene of a vector among those read, by its file's name without the extension. */
export function namedIn<Scene>(
  vectors: readonly { readonly file: string; readonly scene: Scene }[],
  file: string,
): Scene {
  const vector = vectors.find((v) => v.file === `${file}.json`);
  if (vector === undefined) throw new Error(`no vector ${file}`);
  return vector.scene;
}

/** The scene of a vector as JSON, to change a member of. */
export function jsonIn(folder: URL, file: string): Record<string, unknown> {
  return vectorOf(folder, `${file}.json`).scene as Record<string, unknown>;
}

/** A scene of the tests' own, read by the kind. */
export function readBy<Scene>(kind: Pick<Reads<Scene, unknown>, "read">, input: unknown): Scene {
  const read = kind.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}
