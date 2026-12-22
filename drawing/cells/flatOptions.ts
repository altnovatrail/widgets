// The strips of a task's options on the flat panel of cells, worked out with no DOM: "which strip
// takes the duck to the bread", each option's strip a row of arrows with its letter at its left,
// one under another beneath the sheet and the scene's own strip; a row is the option's part and a
// tap's target, the row of the option chosen is ringed, and the row of the one a fork walks ringed
// in dashes. The arrows are laid and drawn as the strip's own are, a frame with its bracket and
// count; there is no ▶, since no tap plays an option's strip. The state changes no box here.
import type { Scene } from "../../kinds/cells/kind.js";
import { chosenOption, optionPart } from "../../kinds/cells/options.js";
import { optionStripsOf } from "../../kinds/cells/parts.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { StripOptions } from "../../kinds/cells/strip.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  type Along,
  arrowSide,
  inLines,
  itemFigures,
  itemStamps,
  itemWidth,
  type LaidItem,
  LINE_GAP,
  laidItem,
  lineWidth,
} from "./flatStrip.js";
import type { Stamp } from "./flatThings.js";
import { flatWords, itemSaid, type Language } from "./text.js";

/** An option that sets a strip: its ID, the letter the panel writes beside it, and its strip. */
export interface OptionStrip {
  readonly id: string;
  readonly letter: string;
  readonly strip: StripOptions;
}

const LETTERS = "ABCDEFGHIJ";

/**
 * The letter the panel writes beside each option, in the options' order: its ID in capitals where
 * every ID is one letter or digit, as a task writes "a" to "e"; else the letter of its place, from
 * A, so that no two options read alike and none is a word a row has no room for.
 */
export function optionLetters(ids: readonly string[]): readonly string[] {
  const short = ids.every((id) => id.length === 1);
  return ids.map((id, i) => (short ? id.toUpperCase() : (LETTERS[i] ?? String(i + 1))));
}

/**
 * The strips of a scene's options, in the options' order, where every option sets a strip and no
 * other operation; undefined where the scene has no options or one of them sets anything else,
 * which the panel does not lay.
 */
export function optionStrips(scene: Scene): readonly OptionStrip[] | undefined {
  const strips = optionStripsOf(scene);
  if (strips === undefined) return undefined;
  const letters = optionLetters(strips.map(({ id }) => id));
  return strips.map(({ id, strip }, i) => ({ id, letter: letters[i] as string, strip }));
}

/** How far a row's box stands out of its letter and arrows, and the room between two rows. */
export const ROW_PAD = 3;
export const ROW_GAP = 2;
/** How far the ring of the option chosen stands in from its row's box, and its corners' radius. */
export const CHOSEN = { inset: 1.5, r: 8 } as const;

/** An option's row where it lies: its box, the square of its letter, and its strip's items. */
export interface LaidOption {
  readonly id: string;
  readonly letter: string;
  /** The row's box: its letter and its arrows with a margin, the part's box and the tap's target. */
  readonly box: Box;
  readonly mark: Box;
  readonly items: readonly LaidItem[];
}

export interface OptionsLaid {
  readonly rows: readonly LaidOption[];
  /** Where the rows' room ends. */
  readonly bottom: number;
}

/**
 * The options' rows laid on a panel of a width from a height down, an arrow's cell of a side: each
 * row its letter in a square of that side and its strip's items after it, an item going on to the
 * row's next line where it would pass the room; the rows one under another from one left edge, the
 * block they make centred. A cell is narrower than the side asked only where the longest frame of
 * any strip would pass the room at it.
 */
export function optionsLayout(
  options: readonly OptionStrip[],
  width: number,
  top: number,
  side: number,
  edge: number,
): OptionsLaid {
  const room = Math.max(1, width - 2 * edge - 2 * ROW_PAD);
  // The letter's square is an arrow's cell, beside the longest frame on its line.
  const cell = arrowSide(
    options.flatMap(({ strip }) => strip.items),
    side,
    room,
    1,
  );
  const placed = options.map(({ strip }) =>
    inLines(
      strip.items.map((item) => ({ width: itemWidth(item, cell), gap: 0 })),
      Math.max(1, room - cell),
    ),
  );
  const lines = placed.map((row) => (row[row.length - 1]?.line ?? 0) + 1);
  const wide = placed.map((row, i) =>
    Math.max(...Array.from({ length: lines[i] as number }, (_, line) => lineWidth(row, line))),
  );
  const block = cell + Math.max(0, ...wide) + 2 * ROW_PAD;
  const left = Math.floor((width - block) / 2);
  let y = top;
  const rows = options.map(({ id, letter, strip }, i): LaidOption => {
    const count = lines[i] as number;
    const height = count * cell + (count - 1) * LINE_GAP;
    const box: Box = {
      x: left,
      y,
      width: cell + (wide[i] as number) + 2 * ROW_PAD,
      height: height + 2 * ROW_PAD,
    };
    const mark: Box = { x: left + ROW_PAD, y: y + ROW_PAD, width: cell, height: cell };
    const items = strip.items.map((item, k) => {
      const at = placed[i]?.[k] as Along;
      return laidItem(
        item,
        k + 1,
        {
          x: mark.x + cell + at.along,
          y: mark.y + at.line * (cell + LINE_GAP),
          width: at.width,
          height: cell,
        },
        cell,
      );
    });
    y += box.height + ROW_GAP;
    return { id, letter, box, mark, items };
  });
  return { rows, bottom: rows.length === 0 ? top : y - ROW_GAP };
}

/** What the options' rows draw that no state changes: each strip's cells, brackets and counts. */
export function optionsFigures(
  options: readonly OptionStrip[],
  laid: OptionsLaid,
): readonly Drawn[] {
  return laid.rows.flatMap((row, i) => itemFigures(options[i]?.strip.items ?? [], row.items));
}

/** The letters and the arrows of the options' rows, each scaled to its square. */
export function optionsStamps(
  options: readonly OptionStrip[],
  laid: OptionsLaid,
): readonly Stamp[] {
  return laid.rows.flatMap((row, i) => [
    { look: "option-letter", box: row.mark, figures: [words("letter", 50, 53, 58, row.letter)] },
    ...itemStamps(options[i]?.strip.items ?? [], row.items, "strip-arrow"),
  ]);
}

/** The option a state holds chosen among those laid, by its ID. */
export const chosenRow = (scene: Scene, state: State): string | undefined =>
  scene.options === undefined ? undefined : chosenOption(scene.options, state);

/**
 * What a state lays of the options, inside a row's box: the ring of the row chosen, and the dashed
 * one of the row whose strip is walked, where it is not the one chosen.
 */
export function optionsShown(
  chosen: string | undefined,
  laid: OptionsLaid,
  walked?: string,
): readonly Drawn[] {
  return laid.rows.flatMap(({ id, box }) =>
    id === chosen || id === walked
      ? [
          rect(
            id === chosen ? "flat-chosen" : "flat-walked",
            box.x + CHOSEN.inset,
            box.y + CHOSEN.inset,
            box.width - 2 * CHOSEN.inset,
            box.height - 2 * CHOSEN.inset,
            CHOSEN.r,
          ),
        ]
      : [],
  );
}

/** The most characters the widget protocol takes of a part's label. */
export const LABEL = 200;

/**
 * The options' parts, in their order: each the part a key names, "option-<id>", its box its row,
 * its label its letter and its arrows in words, a frame's count before its own, cut short where
 * the longest strip's words would pass what a label holds, its look that it is chosen and that its
 * strip is walked.
 */
export function optionsParts(
  options: readonly OptionStrip[],
  laid: OptionsLaid,
  chosen: string | undefined,
  lang: Language,
  walked?: { readonly id: string; readonly off?: true },
): readonly StagePart[] {
  const w = flatWords(lang);
  return laid.rows.map((row, i): StagePart => {
    const arrows = (options[i]?.strip.items ?? []).map((item) => itemSaid(item, lang));
    const said = w.option(row.letter, arrows.join(", "));
    return {
      id: optionPart(row.id),
      label: said.length > LABEL ? `${said.slice(0, LABEL - 1)}…` : said,
      look: [
        ...(row.id === chosen ? [w.chosen] : []),
        ...(row.id === walked?.id ? [walked.off === true ? w.walkedOff : w.walked] : []),
      ].join(", "),
      box: row.box,
    };
  });
}
