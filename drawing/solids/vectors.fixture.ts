// The scene vectors of solids the kind reads, for the tests of its drawing, and a scene by its
// file's name; and what a box must hold to lie within another.
import { readdirSync, readFileSync } from "node:fs";
import { solids } from "../../kinds/solids/index.ts";
import type { Scene } from "../../kinds/solids/kind.ts";
import type { Box } from "../frame.ts";

/** The sheet of the brief's phone of 390 CSS px, beside the tool bar. */
export const SHEET = 306;

const folder = new URL("../../kinds/solids/vectors/", import.meta.url);

export const vectors: readonly { readonly file: string; readonly scene: Scene }[] = readdirSync(
  folder,
)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = solids.read(vector.scene);
    return r.ok ? [{ file, scene: r.scene }] : [];
  });

export function named(file: string): Scene {
  const found = vectors.find((v) => v.file === `${file}.json`);
  if (found === undefined) throw new Error(`no vector ${file}`);
  return found.scene;
}

export function read(scene: unknown): Scene {
  const r = solids.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

export const within = (inner: Box, outer: Box, slack = 0.01): boolean =>
  inner.x >= outer.x - slack &&
  inner.y >= outer.y - slack &&
  inner.x + inner.width <= outer.x + outer.width + slack &&
  inner.y + inner.height <= outer.y + outer.height + slack;
