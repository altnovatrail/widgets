// What the panel of percents of bars draws and says at a state, worked out with no DOM: the figures
// of the strips back to front — the parts of a cut with their percents, those moved under slanted
// strokes, the end a change put on under the same strokes, what it took off dashed past the end —,
// the numbers, a number supposed and what it breaks ringed, the cards, the buttons and the options;
// every part it reports with its label and its look; and the panel the drawing plays.
import { optionPart } from "../../kinds/bars/parts.js";
import type { PercentMove, PercentScene, PercentState } from "../../kinds/bars/percent.js";
import {
  countPart,
  dividePart,
  percentParts,
  SHIFT_PART,
  turnPart,
  wholePart,
  wholePiece,
} from "../../kinds/bars/percentParts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Box } from "../frame.js";
import { type Drawn, path, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { backArrow } from "./layout.js";
import {
  boxed,
  cardFigures,
  type Figure,
  inBoxed,
  lineFigure,
  lineWidth,
  looked,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  placeFigure,
  plain,
} from "./modePanel.js";
import {
  type LaidButton,
  type LaidNumber,
  type LaidWhole,
  PERCENT_SIZES,
  type PercentLayout,
  percentLayout,
  percentTargets,
} from "./percent.js";
import {
  answerLook,
  intoLabel,
  type Language,
  lookOf,
  numberLabel,
  optionLooks,
  percentRefusal,
  percentRefusals,
  percentSaid,
  pieceLabel,
  stripLabel,
  tryingLook,
  turnLabel,
  undoLabel,
  wholeLook,
} from "./percentText.js";
import { hatch } from "./ratioShown.js";

/** The part where the goal's number stands: that of a strip, or the place under one. */
export const askedPart = ({ goal }: Pick<PercentScene, "goal">): string =>
  goal?.of === "strip" ? countPart(goal.at) : ASKED_PART;

/** The least length of an arrow beside the words of the whole. */
const ARROW = 14;

/** The percent of a whole strip, an arrow from its words to each end where there is room for one. */
function allFigures({ x, size, text, half }: NonNullable<LaidWhole["all"]>, box: Box): Drawn[] {
  const y = box.y + box.height / 2;
  const length = box.width / 2 - half - 4;
  const arrows = [-1, 1].map((way) => {
    const end = x + way * (box.width / 2 - 4);
    const head = `M${end - way * 5} ${y - 4} L${end} ${y} L${end - way * 5} ${y + 4}`;
    return path("strip-span", `M${x + way * half} ${y} H${end} ${head}`);
  });
  return [...(length < ARROW ? [] : arrows), words("strip-number", x, y, size, text)];
}

/** A strip: its ground, its parts with their percents, what came at its end or went past it. */
function wholeFigures(whole: LaidWhole): Drawn[] {
  const { box, parts, came, gone, all, trying } = whole;
  return [
    boxed(trying ? "strip-whole trying" : "strip-whole", box),
    ...parts.flatMap((part) => [
      boxed("strip-part", part.box),
      ...(part.moved ? [hatch(part.box)] : []),
      ...(part.text === null ? [] : [inBoxed("strip-number", part.box, part.size, part.text)]),
    ]),
    ...(came !== null && parts.length === 0 ? [boxed("strip-came", came), hatch(came)] : []),
    ...(gone === null ? [] : [boxed("strip-gone", gone)]),
    ...(all === null ? [] : allFigures(all, box)),
    boxed("strip-edge", box),
  ];
}

/** A number, or the answer in its place where it is the one asked. */
const numberFigure = ({ place, text, is }: LaidNumber, answer: number | null): Drawn =>
  answer !== null && is !== "told"
    ? placeFigure(place, "answer", String(answer))
    : placeFigure(place, is, text);

/** A ring in red round what a number supposed breaks. */
const ringed = ({ x, y, width, height }: Box): Drawn =>
  boxed("strip-broken", { x: x - 1, y: y + 1, width: width + 2, height: height - 2 }, 6);

function buttonFigures({ box, face, spent }: LaidButton, size: number): Drawn[] {
  const sign =
    face === null
      ? backArrow(box.x + box.width / 2, box.y + box.height / 2)
      : inBoxed("button-face mover", box, size, face);
  const figures = [boxed("button mover", box, 8), sign];
  return spent ? figures.map((one) => ({ ...one, look: `${one.look} spent` })) : figures;
}

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function percentFigures(l: PercentLayout, showing: ModeShowing | undefined): Figure[] {
  const { card } = PERCENT_SIZES[l.device];
  const answer = showing?.number ?? null;
  const { tried, asked } = l;
  const broken = l.slots.flatMap(({ at, number, whole }) => {
    if (tried?.strip !== at) return [];
    const box = tried.why === "told" ? number?.box : whole?.box;
    return box === undefined ? [] : [ringed(box)];
  });
  return [
    ...l.slots.flatMap(({ title, number, whole }) => [
      lineFigure("row-words", title),
      ...(number === null ? [] : [plain(numberFigure(number, answer))]),
      ...(whole === null ? [] : wholeFigures(whole).map(plain)),
    ]),
    ...(asked === null
      ? []
      : [lineFigure("row-words end", asked.words), plain(numberFigure(asked.number, answer))]),
    ...broken.map(plain),
    ...(l.cutWords === null ? [] : [lineFigure("row-words quiet mover", l.cutWords)]),
    ...l.cards.flatMap((one) => cardFigures(one, card.face)).map(plain),
    ...l.buttons.flatMap((one) => buttonFigures(one, card.face)).map(plain),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function percentReported(
  l: PercentLayout,
  _scene: PercentScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { tried, asked } = l;
  const answer = showing?.number ?? null;
  const numberLook = ({ text, is }: LaidNumber, broken = false): string =>
    looked(
      is === "asked" ? lookOf("asked", lang) : is === "trying" ? tryingLook(text, lang) : text,
      broken && lookOf("broken", lang),
      answer !== null && is !== "told" && answerLook(answer, lang),
    );
  return [
    ...l.slots.flatMap(({ at, title, whole }): StagePart[] =>
      whole === null
        ? []
        : [
            {
              id: wholePart(at),
              label: stripLabel(at, title.text, lang),
              look: looked(
                wholeLook(whole.parts.length, lang),
                tried?.strip === at && tried.why === "other-whole" && lookOf("other", lang),
              ),
              box: whole.box,
            },
            ...whole.parts.map((part, i) => ({
              id: wholePiece(at, i + 1),
              label: pieceLabel(at, i + 1, lang),
              look: part.moved ? lookOf("moved", lang) : "",
              box: part.box,
            })),
          ],
    ),
    ...l.slots.slice(1).map(({ at, title, titleBox }) => ({
      id: turnPart(at - 1),
      label: turnLabel(at - 1, lang),
      look: title.text,
      box: titleBox,
    })),
    ...l.slots.flatMap(({ at, number }) =>
      number === null
        ? []
        : [
            {
              id: countPart(at),
              label: numberLabel(at, lang),
              look: numberLook(number, tried?.strip === at && tried.why === "told"),
              box: number.box,
            },
          ],
    ),
    ...(asked === null
      ? []
      : [
          {
            id: ASKED_PART,
            label: asked.words.text,
            look: numberLook(asked.number),
            box: {
              ...asked.number.box,
              x: asked.words.x - lineWidth(asked.words),
              width:
                asked.number.box.x +
                asked.number.box.width -
                asked.words.x +
                lineWidth(asked.words),
            },
          },
        ]),
    ...l.cards.map(({ id, n, on, box }) => ({
      id,
      label: intoLabel(n, lang),
      look: on ? lookOf("stands", lang) : "",
      box,
    })),
    ...l.buttons.map(({ id, face, box }) => ({
      id,
      label: face ?? undoLabel(lang),
      look: "",
      box,
    })),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The parts a move's tap lands on; none, for a number supposed, which no tap makes. */
function tapped(move: PercentMove): readonly string[] {
  if ("divide" in move) return [dividePart(move.divide)];
  if ("shift" in move) return [SHIFT_PART];
  return "choose" in move ? [optionPart(move.choose)] : [];
}

/** The panel of a scene of percents, as the drawing of a mode plays it. */
export const percentPanel: ModePanel<PercentScene, PercentState, PercentMove, PercentLayout> = {
  layout: percentLayout,
  reported: percentReported,
  targets: percentTargets,
  figures: percentFigures,
  tapped,
  // A part moved says what the strip it lays is.
  echoed: ({ id }, { slots }) =>
    id === SHIFT_PART ? wholePart(slots.filter(({ whole }) => whole !== null).length) : id,
  buttons: (scene) =>
    percentParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: percentSaid,
  refusals: (scene, lang) => (scene.divides ? percentRefusals(lang) : []),
  refusal: percentRefusal,
};
