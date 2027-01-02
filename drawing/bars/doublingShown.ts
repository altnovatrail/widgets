// What the panel of pieces that double of bars draws and says at a state, worked out with no DOM: the
// figures back to front — the helper's place, dashed until one stands there, the pieces, the helper's
// end of those closed under strokes, what a sum supposed leaves that does not fit ringed —, the
// buttons that close, the helpers, the number asked and the options; every part it reports with its
// label and its look; and the panel the drawing plays.
import {
  type DoublingMove,
  type DoublingScene,
  type DoublingState,
  numberText,
} from "../../kinds/bars/doubling.js";
import {
  closePart,
  doublePart,
  doublingParts,
  HELPER_PART,
  helpPart,
} from "../../kinds/bars/doublingParts.js";
import { optionPart } from "../../kinds/bars/parts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Box } from "../frame.js";
import { circle } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { askFigures, askPart } from "./counter.js";
import { type DoublingLayout, doublingLayout, doublingTargets } from "./doubling.js";
import {
  closeLabel,
  doublingRefusal,
  doublingRefusals,
  doublingSaid,
  helperLabel,
  helpLabel,
  joinedLabel,
  noneLook,
  pieceLabel,
  triedLook,
} from "./doublingText.js";
import { faceIn, numberIn } from "./laidNumbers.js";
import {
  boxed,
  cardFigures,
  type Figure,
  inBoxed,
  lineFigure,
  looked,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  plain,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { lookOf, optionLooks } from "./percentText.js";
import { hatch } from "./ratioShown.js";

/** The helper in front, or its place, dashed, before one stands there. */
function helperFigures(box: Box, text: string | null, face: number): Figure[] {
  if (text === null) return [plain(boxed("strip-gone", box))];
  return [
    ...[boxed("strip-came", box), hatch(box), boxed("strip-edge", box)].map(plain),
    ...numberIn("strip-number", box, text, face),
  ];
}

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function doublingFigures(
  l: DoublingLayout,
  scene: DoublingScene,
  showing: ModeShowing | undefined,
): Figure[] {
  const s = PERCENT_SIZES[l.device];
  const { title, helper, asked, broken } = l;
  const number = (text: string) => (text === "?" ? "brace-number asked" : "strip-number");
  return [
    ...(title === null ? [] : [lineFigure("row-words", title)]),
    lineFigure("row-words quiet end", l.note),
    ...(helper === null ? [] : helperFigures(helper.box, helper.text, s.face)),
    ...l.pieces.flatMap(({ box, text, helper: end }) => [
      plain(boxed("strip-unit", box)),
      ...(end === null
        ? []
        : [boxed("strip-came", end), hatch(end), boxed("strip-edge", box)].map(plain)),
      ...numberIn(number(text), box, text, s.face),
    ]),
    ...(broken === null ? [] : [plain(boxed("strip-broken", broken.box))]),
    ...l.joints
      .flatMap(({ box }) => {
        const [x, y, r] = [box.x + box.width / 2, box.y + box.height / 2, box.width / 2 - 1.5];
        return [
          circle("button mover", x, y, r),
          inBoxed("button-face mover", box, s.card.face, "+"),
        ];
      })
      .map(plain),
    ...(l.putWords === null ? [] : [lineFigure("row-words quiet mover", l.putWords)]),
    ...l.cards
      .flatMap((one) => cardFigures(one, faceIn(one.text ?? "", one.box, s.card.face)))
      .map(plain),
    ...(asked === null ? [] : askFigures(asked, showing, (n) => numberText(scene, n))),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function doublingReported(
  l: DoublingLayout,
  scene: DoublingScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { helper, asked, broken } = l;
  const says = broken === null ? "" : triedLook(broken.is, lang);
  const reached = (at: number) =>
    broken !== null && (broken.is === "past" || (at === 1 && broken.is === "apart"));
  return [
    ...(helper === null
      ? []
      : [
          {
            id: HELPER_PART,
            label: helperLabel(lang),
            look: looked(helper.text ?? noneLook(lang), broken?.is === "apart" && says),
            box: helper.box,
          },
        ]),
    ...l.pieces.map(({ at, box, text, helper: end }) => ({
      id: doublePart(at),
      label: end === null ? pieceLabel(at, lang) : joinedLabel(at, lang),
      look: looked(
        text === "?" ? lookOf("asked", lang) : text,
        (reached(at) || (end !== null && broken !== null)) && says,
      ),
      box,
    })),
    ...l.joints.map(({ id, at, box }) => ({ id, label: closeLabel(at, lang), look: "", box })),
    ...(asked === null
      ? []
      : [askPart(ASKED_PART, asked, showing, lang, (n) => numberText(scene, n))]),
    ...l.cards.map(({ id, text, on, box }) => ({
      id,
      label: helpLabel(text ?? "", lang),
      look: on ? lookOf("stands", lang) : "",
      box,
    })),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The parts a move's tap lands on; none, for a sum supposed, which no tap makes. */
function tapped(move: DoublingMove): readonly string[] {
  if ("help" in move) return [helpPart(move.help)];
  if ("close" in move) return [closePart(move.close)];
  return "choose" in move ? [optionPart(move.choose)] : [];
}

/** The panel of a scene of pieces that double, as the drawing of a mode plays it. */
export const doublingPanel: ModePanel<
  DoublingScene,
  DoublingState,
  DoublingMove,
  DoublingLayout & { readonly scene: DoublingScene }
> = {
  layout: (scene, ...rest) => ({ ...doublingLayout(scene, ...rest), scene }),
  reported: doublingReported,
  targets: doublingTargets,
  figures: (l, showing) => doublingFigures(l, l.scene, showing),
  tapped,
  // A helper says it stands in front, a tap between two what they came to.
  echoed: ({ id, move }) => {
    if (move !== null && "close" in move) return doublePart(move.close);
    return move !== null && "help" in move ? HELPER_PART : id;
  },
  buttons: (scene) =>
    doublingParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: doublingSaid,
  refusals: doublingRefusals,
  refusal: doublingRefusal,
};
