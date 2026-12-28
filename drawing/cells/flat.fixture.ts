// What the Node tests of the flat panel share: a scene read by the kind, a scene vector's by its
// file, the state its moves lead to, the scenes of every vector seen flat, the widths the briefs
// measure at, and how two boxes lie to each other.
import { readdirSync, readFileSync } from "node:fs";
import { cells } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { readCell, type State } from "../../kinds/cells/sheet.ts";
import type { Box } from "../frame.ts";
import { flatLayout } from "./flat.ts";
import { HELD_NONE, layTaps, pieceTapped, placeTapped } from "./flatPieces.ts";

/** The panel of the briefs' phone of 390 CSS px: the sheet of 306 less its sides. */
export const PANEL = 298;

const folder = new URL("../../kinds/cells/vectors/", import.meta.url);

/** A scene as the kind reads it; throws where it refuses it. */
export function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

/** The scene of a vector as its file writes it, before the kind reads it. */
export const written = (file: string): Record<string, unknown> =>
  (JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as { scene: never }).scene;

/** The scene of a vector by its file's name. */
export const named = (file: string): Scene => read(written(file));

/** The scene of a vector whose options take a tap, whatever its file says of them. */
export function tapped(file: string): Scene {
  const { options_tap: _, ...scene } = written(file);
  return read(scene);
}

/** The scene of a vector seen flat, whatever its file says of its view. */
export const flat = (file: string): Scene => read({ ...written(file), view: "flat" });

/** The state the moves lead to from the scene's start; throws at one the rules refuse. */
export function stateAfter(scene: Scene, ...moves: readonly Move[]): State {
  let state = cells.start(scene);
  for (const move of moves) {
    const played = cells.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    state = played.state;
  }
  return state;
}

/**
 * The state of a scene of pieces once figures are laid by the learner's taps from its start, each
 * by its cells: the piece chosen, turned until it lies so, and the cell its first square goes on.
 */
export function laidByTaps(
  scene: Scene,
  width: number,
  figures: readonly (readonly string[])[],
): State {
  const laid = flatLayout(scene, width).pieces;
  if (laid === null) throw new Error("the scene lays no pieces");
  let state = cells.start(scene);
  let held = HELD_NONE;
  for (const figure of figures) {
    const taps = layTaps(scene, figure);
    if (taps === undefined) throw new Error(`no piece lies on ${figure}`);
    // The first tap chooses the piece, which lies as the figure before left it; each after turns it.
    const ways = laid.slots[taps.piece]?.piece.ways.length ?? 1;
    const turns = (taps.way - (held.ways[taps.piece] ?? 0) + ways) % ways;
    for (let tap = 0; tap <= turns; tap += 1) {
      held = pieceTapped({ scene, state, laid, held }, taps.piece).held;
    }
    const on = readCell(scene.sheet, taps.cell, "", []) as number;
    const placed = placeTapped({ scene, state, laid, held }, on);
    const next = cells.play(scene, state, placed.move as Move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${figure}: ${next.reason}`);
    state = next.state;
    held = { ...held, piece: null };
  }
  return state;
}

/** Every scene vector seen flat that the kind reads, with its file's name. */
export const flatVectors: readonly { readonly file: string; readonly scene: Scene }[] = readdirSync(
  folder,
)
  .filter((file) => file.endsWith(".json"))
  .sort((a, b) => Number(a > b) - Number(a < b))
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as {
      scene?: { view?: unknown };
    };
    const r = vector.scene?.view === "flat" ? cells.read(vector.scene) : undefined;
    return r?.ok === true ? [{ file, scene: r.scene }] : [];
  });

export { within } from "../boxes.fixture.ts";

/** The middle of a box. */
export const middle = (b: Box): { readonly x: number; readonly y: number } => ({
  x: b.x + b.width / 2,
  y: b.y + b.height / 2,
});
