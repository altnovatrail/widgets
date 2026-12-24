// The scene vectors of solids the kind reads, for the tests of its drawing, and a scene by its
// file's name; and what a box must hold to lie within another.
import { readdirSync, readFileSync } from "node:fs";
import { solids } from "../../kinds/solids/index.ts";
import type { Scene } from "../../kinds/solids/kind.ts";
import type { Box } from "../frame.ts";
import { bounds, VIEW } from "../line/shapes.ts";
import type { Figure } from "./net.ts";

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

/** The box round a figure the panel lays: one where it lies, or a thing's scaled to its box. */
export function boundsOf(figure: Figure): Box {
  if (figure.el !== "stamp") {
    const b = bounds(figure);
    return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
  }
  const { box } = figure;
  const k = box.width / VIEW;
  const all = figure.figures.map(bounds);
  const x = box.x + k * Math.min(...all.map((b) => b.x0));
  const y = box.y + k * Math.min(...all.map((b) => b.y0));
  return {
    x,
    y,
    width: box.x + k * Math.max(...all.map((b) => b.x1)) - x,
    height: box.y + k * Math.max(...all.map((b) => b.y1)) - y,
  };
}

export { within } from "../boxes.fixture.ts";
