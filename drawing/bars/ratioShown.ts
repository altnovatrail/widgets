// What the panel of a ratio of bars draws and says at a state, worked out with no DOM: the figures
// of the rows back to front — each strip in its colour, a part that came under slanted strokes and
// one that went dashed, its cells by hairlines under the edges of the parts the ratio says —, the
// brace that counts what came, the cards, the number asked and the options; every part it reports
// with its label and its look; and the panel the drawing plays.
import { optionPart } from "../../kinds/bars/parts.js";
import type { RatioMove, RatioScene, RatioState } from "../../kinds/bars/ratio.js";
import {
  ASKED_PART,
  CHANGE_PART,
  ratioParts,
  sidePart,
  splitPart,
} from "../../kinds/bars/ratioParts.js";
import type { Box } from "../frame.js";
import { type Drawn, path } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { curl } from "./curl.js";
import {
  boxed,
  cardFigures,
  type Figure,
  lineFigure,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  placeFigure,
  plain,
} from "./modePanel.js";
import {
  type LaidSide,
  RATIO_SIZES,
  type RatioLayout,
  ratioLayout,
  ratioTargets,
} from "./ratio.js";
import {
  askedLook,
  changeLabel,
  optionLooks,
  partsLook,
  ratioLook,
  ratioRefusal,
  ratioSaid,
  rowName,
  splitLabel,
  standsLook,
  stripLabel,
} from "./ratioText.js";

/** The look of a strip: its colour where the scene names one, or one of its own by its place. */
const sideLook = (l: RatioLayout, side: 0 | 1): string =>
  `strip-unit ${l.colors[side] ?? (side === 0 ? "first" : "second")}`;

/** Slanted strokes over a part that came, which tell it apart with no colour. */
export function hatch({ x, y, width, height }: Box): Drawn {
  const step = 7;
  const strokes: string[] = [];
  for (let at = step / 2; at < width + height; at += step) {
    const [x1, y1] = at < height ? [0, at] : [at - height, height];
    const [x2, y2] = at < width ? [at, 0] : [width, at - width];
    strokes.push(`M${x + x1} ${y + y1} L${x + x2} ${y + y2}`);
  }
  return path("strip-hatch", strokes.join(" "));
}

/** A strip: its cells, those that came under strokes, those gone dashed, and the parts' edges. */
const sideFigures = (l: RatioLayout, { side, cells, parts, box }: LaidSide): Drawn[] => [
  ...cells.flatMap(({ box: cell, is }) => {
    if (is === "gone") return [boxed("strip-gone", cell)];
    const own = boxed(sideLook(l, side), cell);
    return is === "came" ? [own, hatch(cell)] : [own];
  }),
  ...parts.map((part) => boxed("strip-bound", part)),
  boxed("strip-edge", box),
];

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function ratioFigures(l: RatioLayout, showing: ModeShowing | undefined): Figure[] {
  const s = RATIO_SIZES[l.device];
  const answer = showing?.number ?? null;
  const { brace, asked, change } = l;
  return [
    ...l.names.flatMap(({ side, swatch, name }) => [
      plain(boxed(sideLook(l, side), swatch, 3)),
      lineFigure("row-words", name),
    ]),
    ...l.rows.flatMap(({ title, sides, words: said, cards }) => [
      lineFigure("row-words", title),
      ...sides.flatMap((side) => sideFigures(l, side)).map(plain),
      ...said.map((line) => lineFigure("row-words quiet mover", line)),
      ...cards.flatMap((card) => cardFigures(card, s.card.face)).map(plain),
    ]),
    ...(change === null ? [] : [lineFigure("row-words", change.line)]),
    ...(brace === null
      ? []
      : [
          plain(path("strip-brace", curl(brace.curve, brace.side))),
          plain(placeFigure(brace.number, "told", brace.text)),
        ]),
    lineFigure("row-words quiet", l.note),
    ...(asked === null
      ? []
      : [
          lineFigure("row-words end", asked.words),
          plain(
            answer === null
              ? placeFigure(asked.number, "asked", "?")
              : placeFigure(asked.number, "answer", String(answer)),
          ),
        ]),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function ratioReported(
  l: RatioLayout,
  scene: RatioScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { asked, change } = l;
  const answer = showing?.number ?? null;
  return [
    ...l.rows.flatMap(({ row, into, sides, box }): StagePart[] => [
      { id: row, label: rowName(row, lang), look: ratioLook(scene[row], into, lang), box },
      ...sides.map(({ side, cells, box: strip }) => {
        const count = (is: "came" | "gone") => cells.filter((cell) => cell.is === is).length;
        const [came, gone] = [count("came"), count("gone")];
        const { id, label } = scene.sides[side];
        return {
          id: sidePart(row, id),
          label: stripLabel(row, label, lang),
          look: partsLook(cells.length - gone, came, gone, lang),
          box: strip,
        };
      }),
    ]),
    ...(change === null
      ? []
      : [{ id: CHANGE_PART, label: changeLabel(lang), look: change.line.text, box: change.box }]),
    ...(asked === null
      ? []
      : [
          {
            id: ASKED_PART,
            label: asked.words.text,
            look: askedLook(answer, lang),
            box: asked.box,
          },
        ]),
    ...l.rows.flatMap(({ row, cards }) =>
      cards.map(({ id, n, on, box }) => ({
        id,
        label: splitLabel(row, n, lang),
        look: on ? standsLook(lang) : "",
        box,
      })),
    ),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The panel of a scene of a ratio, as the drawing of a mode plays it. */
export const ratioPanel: ModePanel<RatioScene, RatioState, RatioMove, RatioLayout> = {
  layout: ratioLayout,
  reported: ratioReported,
  targets: ratioTargets,
  figures: ratioFigures,
  tapped: (move) =>
    "split" in move ? [splitPart(move.split.row, move.split.into)] : [optionPart(move.choose)],
  // A cut says what it made of its row.
  echoed: ({ id, move }) => (move !== null && "split" in move ? move.split.row : id),
  buttons: (scene) => ratioParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: ratioSaid,
  // The cards are only the cuts a row may take, and the one that stands needs no words.
  refusals: () => [],
  refusal: ratioRefusal,
};
