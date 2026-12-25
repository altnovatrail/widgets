// What the tutor shows of the pieces of the flat panel of cells, worked out with no DOM: "which
// piece fills the hole". The answer is the piece, or the pieces, the goal asks, ringed round their
// slots and letters; a cover lays a piece faded on the board's hole in the way that covers the
// most — the answer's in the way that fills it, or any piece named, tried as a child lays it in the
// mind —, the squares it leaves over and those it leaves bare ringed. Both are read off the scene
// with no search, and neither changes the state: the hole is the board's as the scene gives it,
// whatever the learner has laid in it.
import { isObject } from "../../cores/json.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { holeOf, layOver } from "../../kinds/cells/lay.js";
import { optionPart } from "../../kinds/cells/options.js";
import type { Square } from "../../kinds/cells/polyomino.js";
import { cellAt } from "../../kinds/cells/sheet.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import type { FlatLayout } from "./flat.js";
import { boardLaid, type Covered, overFigures, type Piece, piecesOf } from "./flatPieces.js";

/** A showing of the pieces: the answer's, ringed, or a piece laid faded over the hole. */
export type PieceShown = "answer" | "cover";

/** The looks of a piece the tutor lays over the hole: faded, its edge dashed, the squares ringed. */
export const COVER = { piece: "flat-cover", ring: "flat-left shown" } as const;

/**
 * The parts the scene's goal names as its key, read off the scene: the option that leads to it, or
 * the figures of a set that fill the hole, with what shows them, of an option its own; none where
 * the key is no parts.
 */
function asked(
  scene: Scene,
): { readonly parts: readonly string[]; readonly witness: unknown } | undefined {
  const answered = scene.options?.answer;
  if (answered !== undefined) {
    const each = Array.isArray(answered.witness.options) ? answered.witness.options : [];
    const own = each.find((told) => isObject(told) && told.option === answered.id);
    return { parts: [optionPart(answered.id)], witness: own };
  }
  const goal = scene.goal;
  const ask = goal?.goal.asks?.(scene.sheet, goal.options);
  return ask?.key === "parts" ? { parts: ask.parts, witness: ask.witness } : undefined;
}

/**
 * The cells each figure of a set's answer lies on, or each option's beside the one left over, by
 * its ID, as the goal's witness tells them; none where it tells none.
 */
function laidCells(scene: Scene, witness: unknown): ReadonlyMap<string, readonly number[]> {
  const laid = isObject(witness) && Array.isArray(witness.laid) ? witness.laid : [];
  const cells = new Map<string, readonly number[]>();
  for (const entry of laid) {
    if (!isObject(entry) || typeof entry.figure !== "string" || !Array.isArray(entry.cells)) {
      continue;
    }
    const at = entry.cells.map((name) =>
      typeof name === "string" ? cellAt(scene.sheet, name) : undefined,
    );
    if (at.every((cell) => cell !== undefined)) cells.set(entry.figure, at);
  }
  return cells;
}

/**
 * A piece laid over the hole: on the cells the goal's witness lays it on, where it tells them, else
 * in the way that covers the most, as a piece laid over the hole lies.
 */
function covered(scene: Scene, piece: Piece, on: readonly number[] | undefined): Covered {
  const { cols } = scene.sheet;
  if (on !== undefined) {
    const squares = [...on]
      .sort((a, b) => a - b)
      .map((cell): Square => [Math.floor(cell / cols), cell % cols]);
    return { part: piece.part, squares, over: [], bare: [] };
  }
  const { hole, off } = holeOf(scene.sheet);
  return { part: piece.part, ...layOver(piece.ways, hole, off) };
}

/**
 * What the tutor shows of the pieces of a scene seen flat, read off the scene, or why there is
 * nothing to show: the scene lies on the table, `not-seen-flat`, or lays no pieces, `no-position`;
 * a piece named is none of its pieces, `not-a-piece`; the answer is asked of a scene with no goal,
 * `no-goal`, or whose key names no piece, `no-position`; a cover where the panel lays no board or
 * the board has no hole, `no-hole`. The answer rings the pieces of the key; a cover lays the piece
 * named, or each piece of the key, over the hole, or, where the key is the piece left over, each other.
 */
export function pieceShown(
  scene: Scene,
  shown: PieceShown,
  named?: unknown,
): { readonly pieces: readonly string[] } | { readonly cover: readonly Covered[] } | string {
  if (scene.view !== "flat") return "not-seen-flat";
  const pieces = piecesOf(scene);
  if (pieces === undefined) return "no-position";
  if (shown === "cover" && (!boardLaid(scene, pieces) || holeOf(scene.sheet).hole.length === 0)) {
    return "no-hole";
  }
  if (shown === "cover" && named !== undefined) {
    const piece = pieces.pieces.find((p) => p.id !== undefined && p.id === named);
    return piece === undefined ? "not-a-piece" : { cover: [covered(scene, piece, undefined)] };
  }
  if (scene.goal === null) return "no-goal";
  const key = asked(scene);
  const answer = pieces.pieces.filter((piece) => key?.parts.includes(piece.part));
  if (answer.length === 0) return "no-position";
  if (shown === "answer") return { pieces: answer.map((piece) => piece.part) };
  const on = laidCells(scene, key?.witness);
  // Pieces that fill the hole together lie where the witness lays each, or not at all.
  if (answer.length > 1 && answer.some((piece) => !on.has(piece.id ?? ""))) return "no-position";
  // Of a piece left over the witness lays the others, which show why nothing asks for it.
  const lying = pieces.pieces.filter((piece) => on.has(piece.id ?? ""));
  return {
    cover: (lying.length === 0 ? answer : lying).map((piece) =>
      covered(scene, piece, on.get(piece.id ?? "")),
    ),
  };
}

/** The pieces laid faded over the hole, on the board whose first cell's corner is given. */
export function coverFigures(cover: readonly Covered[], l: FlatLayout): readonly Drawn[] {
  const corner = l.cells[0];
  if (corner === undefined || l.pieces === null) return [];
  const side = l.pieces.board;
  return cover.flatMap((lay) => overFigures(COVER, lay, { x: corner.x, y: corner.y }, side));
}

/** The box a piece's marks stand round, its slot and its letter; none for a part that is no piece. */
export function slotBox(l: FlatLayout, part: string): Box | undefined {
  return l.pieces?.slots.find(({ piece }) => piece.part === part)?.box;
}
