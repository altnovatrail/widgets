// What the learner's touch and keys mean on the flat panel of cells, worked out with no DOM: a tap
// that starts and ends on the same target is a tap there. A tap on a cell that holds a thing
// chooses it, where the scene plays choose, and on the cell chosen lets it go, as the rules have
// it. Where the scene steps a piece and plays no choose, a tap on a cell is the piece's step there,
// and the rules say why where it cannot go. A tap on the row of an option chooses the option, and
// on the one chosen lets it go. On a strip to fill, a tap on an arrow the learner writes chooses that arrow, and on the one
// chosen lets it go; a tap on an arrow of Pip's box then puts that arrow there, the move fill, and
// with no arrow chosen plays nothing and says what to tap first. A tap on ▶ does the next arrow,
// and where it has none the rules say why. A cell no move acts on, an arrow the scene gives and a
// frame take no tap: they are the pen's to mark. The arrows of the keyboard move a cursor along the
// targets, in order, and Enter or Space taps there. The marks round the arrow chosen and the
// cursor's part are worked out here too.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { OPTION, optionPart } from "../../kinds/cells/options.js";
import type { Direction } from "../../kinds/cells/path.js";
import { cellName } from "../../kinds/cells/sheet.js";
import type { Box, Point } from "../frame.js";
import type { Mark } from "../solver.js";
import { type FlatLayout, RING } from "./flat.js";
import { stepOf } from "./flatFigure.js";
import { arrowPart, boxArrowPart, PLAY_PART, stripOf } from "./flatStrip.js";

/**
 * What a tap lands on, by its part: a cell that holds a thing, a cell the piece may step to, an
 * arrow of the strip the learner writes, by its item's place from 1, ▶, an arrow of Pip's box, or
 * the row of an option, by the option's ID.
 */
export type Target = { readonly id: string; readonly box: Box } & (
  | { readonly cell: string }
  | { readonly step: string }
  | { readonly option: string }
  | { readonly arrow: number }
  | { readonly play: true }
  | { readonly boxed: Direction }
);

/**
 * What a tap may land on, in the keys' order, which is the order they lie in: the cells that hold
 * a thing, in reading order, where the scene plays choose, or, where it steps a piece and plays no
 * choose, every cell but a hole; then, where it plays a strip, the arrows the learner writes, ▶,
 * and the arrows of Pip's box, ▶ never on a strip only shown; then the rows of the options.
 */
export function targets(scene: Scene, l: FlatLayout): readonly Target[] {
  const { sheet } = scene;
  const chooses = scene.operations.some(({ op }) => op.name === "choose");
  const held = chooses ? [...(sheet.holds?.keys() ?? [])].sort((a, b) => a - b) : [];
  const chosen = held.flatMap((at): Target[] => {
    const box = l.cells[at];
    const cell = cellName(sheet, at);
    return box === undefined ? [] : [{ id: cell, box, cell }];
  });
  // A cell's tap is one move: the choice of its thing where the scene plays choose, else the step.
  const stepped =
    chooses || stepOf(scene) === undefined
      ? []
      : l.cells.flatMap((box, at): Target[] => {
          const step = cellName(sheet, at);
          return sheet.holes.has(at) ? [] : [{ id: step, box, step }];
        });
  const rows = (l.options?.rows ?? []).map(
    (row): Target => ({ id: optionPart(row.id), box: row.box, option: row.id }),
  );
  const cells = [...chosen, ...stepped];
  const options = stripOf(scene);
  const laid = l.strip;
  if (options === undefined || laid === null) return [...cells, ...rows];
  const written = laid.items.flatMap((item, i): Target[] =>
    options.items[i] === null ? [{ id: arrowPart(item.at), box: item.box, arrow: item.at }] : [],
  );
  const boxed = (options.box ?? []).flatMap((arrow, i): Target[] => {
    const box = laid.box?.cells[i];
    return box === undefined ? [] : [{ id: boxArrowPart(arrow), box, boxed: arrow }];
  });
  const play: Target[] = laid.plays ? [{ id: PLAY_PART, box: laid.play, play: true }] : [];
  return [...cells, ...written, ...play, ...boxed, ...rows];
}

const inside = (p: Point, b: Box): boolean =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/** Whether the scene has an arrow of the strip for the learner to write, which a tap chooses. */
export const writes = (scene: Scene, l: FlatLayout): boolean =>
  targets(scene, l).some((t) => "arrow" in t);

/** The target under a point of the stage, if any. */
export function hit(scene: Scene, l: FlatLayout, p: Point): Target | undefined {
  return targets(scene, l).find((t) => inside(p, t.box));
}

/**
 * What a tap does: the move it plays, if any, the arrow of the strip left chosen after it, by its
 * place, and, where the tap plays nothing, what the panel says — that an arrow is chosen, or that
 * one has to be chosen first.
 */
export interface Tap {
  readonly move?: Move;
  readonly arrow: number | null;
  readonly said?: "picked" | "first";
}

/**
 * What a tap on a target does, with an arrow of the strip chosen, by its place, or none. A move
 * lets the arrow chosen go, a cell's as the strip's, as every new state does.
 */
export function tapOn(target: Target, arrow: number | null): Tap {
  if ("cell" in target) return { move: { choose: { cell: target.cell } }, arrow: null };
  if ("step" in target) return { move: { step: { to: target.step } }, arrow: null };
  if ("option" in target) return { move: { [OPTION]: target.option }, arrow: null };
  if ("play" in target) return { move: { strip: {} }, arrow: null };
  if ("arrow" in target) {
    return target.arrow === arrow ? { arrow: null } : { arrow: target.arrow, said: "picked" };
  }
  if (arrow === null) return { arrow: null, said: "first" };
  return { move: { strip: { fill: { at: arrow, arrow: target.boxed } } }, arrow: null };
}

/** The tap of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: FlatLayout,
  from: Point,
  to: Point,
  arrow: number | null,
): Tap | undefined {
  const target = hit(scene, l, to);
  return target !== undefined && hit(scene, l, from)?.id === target.id
    ? tapOn(target, arrow)
    : undefined;
}

/** How far the keys' cursor stands out from its part, and its corners' radius, in CSS px. */
export const MARK = { out: 2, r: 8 } as const;

/**
 * The marks the panel lays over its parts, the last over the others: the arrow of the strip
 * chosen, and the part the keys' cursor stands on.
 */
export function flatMarks(arrow: number | null, cursor: string | undefined): readonly Mark[] {
  return [
    ...(arrow === null ? [] : [{ id: arrowPart(arrow), kind: "picked" }]),
    ...(cursor === undefined ? [] : [{ id: cursor, kind: "cursor" }]),
  ];
}

/**
 * The box of a mark on a part of the panel. The arrow chosen is ringed inside its cell, as the cell
 * chosen is, so that the cursor round the same arrow stands clear of it; the cursor stands a step
 * out of the part's box, and never past the panel's sides, so that one on a part at the edge is not
 * cut.
 */
export function markBox(mark: Mark, box: Box, l: FlatLayout): Box & { readonly r: number } {
  if (mark.kind === "picked") {
    return {
      x: box.x + RING.inset,
      y: box.y + RING.inset,
      width: box.width - 2 * RING.inset,
      height: box.height - 2 * RING.inset,
      r: RING.r,
    };
  }
  const x0 = Math.max(1, box.x - MARK.out);
  const y0 = Math.max(1, box.y - MARK.out);
  const x1 = Math.min(l.width - 1, box.x + box.width + MARK.out);
  const y1 = Math.min(l.height - 1, box.y + box.height + MARK.out);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0, r: MARK.r };
}
