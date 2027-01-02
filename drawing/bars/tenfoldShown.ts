// What the panel of a point moved of bars draws and says at a state, worked out with no DOM: the
// figures back to front — the two strips with what is painted under strokes, the number of a share on
// each, a strip of ninety-nine more with its middle left out, the strips' names and numbers, the
// number told, and what the strips come to under a number supposed, ringed where it is not that —,
// the numbers to write, the number asked and the options; every part it reports with its label and
// its look; and the panel the drawing plays.
import { optionPart } from "../../kinds/bars/parts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import { numberPart } from "../../kinds/bars/stripsParts.js";
import {
  marksOf,
  type TenfoldMove,
  type TenfoldScene,
  type TenfoldState,
} from "../../kinds/bars/tenfold.js";
import {
  MARKED_PART,
  ONE_PART,
  TEN_PART,
  TOLD_PART,
  tenfoldParts,
  tenthPart,
} from "../../kinds/bars/tenfoldParts.js";
import { decimalText } from "../decimal.js";
import type { Box } from "../frame.js";
import { circle, words } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { askFigures, askPart } from "./counter.js";
import { faceIn, laidFigure, numberIn } from "./laidNumbers.js";
import {
  boxed,
  cardFigures,
  FIGURE,
  type Figure,
  lineFigure,
  looked,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  plain,
} from "./modePanel.js";
import { type LaidNumber, PERCENT_SIZES } from "./percent.js";
import { answerLook, lookOf, optionLooks, tryingLook } from "./percentText.js";
import { hatch } from "./ratioShown.js";
import { type LaidShare, type TenfoldLayout, tenfoldLayout, tenfoldTargets } from "./tenfold.js";
import {
  brokenLook,
  comesText,
  emptyLook,
  markedLabel,
  numberLabel,
  paintedLook,
  shareLabel,
  tenfoldRefusal,
  tenfoldSaid,
} from "./tenfoldText.js";

/** A piece of a strip: its look, its strokes once painted, and its number. */
function shareFigures({ box, shares, painted, text }: LaidShare, most: number): Figure[] {
  const own = [
    boxed(painted ? "strip-more" : "strip-unit", box),
    ...(painted ? [hatch(box)] : []),
  ].map(plain);
  if (text === null) return own;
  if (shares === 1) return [...own, ...numberIn("strip-number", box, text, most)];
  // What is left out of a strip too long to draw, at either side of its words.
  const middle = box.y + box.height / 2;
  const dots = (x: number) => [0, 1, 2].map((n) => plain(circle("run", x + 6 * n, middle, 1.75)));
  const within = { ...box, x: box.x + 24, width: box.width - 48 };
  return [
    ...own,
    ...dots(box.x + 8),
    ...numberIn("strip-number", within, text, most),
    ...dots(box.x + box.width - 20),
  ];
}

const around = (boxes: readonly Box[]): Box => {
  const [first, last] = [boxes[0] as Box, boxes.at(-1) as Box];
  return { ...first, width: last.x + last.width - first.x };
};

/** The numbers of a scene, as the widget writes them. */
const writesOf =
  ({ places, goal }: Pick<TenfoldScene, "places" | "goal">, lang: Language) =>
  (n: number): string =>
    goal === "shares" ? String(n) : decimalText(n, places, lang);

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function tenfoldFigures(
  l: TenfoldLayout,
  scene: TenfoldScene,
  showing: ModeShowing | undefined,
  lang: Language,
): Figure[] {
  const s = PERCENT_SIZES[l.device];
  const { told, marked, comes, asked } = l;
  const writes = writesOf(scene, lang);
  const ofStrip = scene.goal === "ten" ? 1 : scene.goal === "one" ? 0 : null;
  return [
    ...[l.short, ...l.long].flatMap((share) => shareFigures(share, s.face)),
    ...[l.short.box, around(l.long.map(({ box }) => box))]
      .map((box) => boxed("strip-edge", box))
      .map(plain),
    ...l.names.flatMap(({ name, number }, i) => [
      lineFigure("row-words", name),
      ...(number === null
        ? []
        : [plain(laidFigure(number, i === ofStrip ? showing : undefined, writes))]),
    ]),
    ...(told === null ? [] : [lineFigure("row-words", told.words), plain(laidFigure(told.number))]),
    ...(marked === null
      ? []
      : [
          lineFigure("row-words", marked.words),
          plain(
            words(
              "brace-number told",
              marked.words.x + marked.words.room + 6 + FIGURE * s.line.number,
              marked.words.y,
              s.line.number,
              String(marked.n),
            ),
          ),
        ]),
    ...(comes === null
      ? []
      : [
          lineFigure("row-words", comes.words),
          plain(laidFigure(comes.number)),
          ...(comes.fits ? [] : [plain(boxed("strip-broken", comes.number.box, 4))]),
        ]),
    ...(l.writeWords === null ? [] : [lineFigure("row-words quiet mover", l.writeWords)]),
    ...l.cards
      .flatMap((one) => cardFigures(one, faceIn(one.text ?? "", one.box, s.card.face)))
      .map(plain),
    ...(asked === null ? [] : askFigures(asked, showing)),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** The part of a strip's number where the goal asks it. */
function askedOf(
  name: string,
  number: LaidNumber,
  showing: ModeShowing | undefined,
  writes: (n: number) => string,
  lang: Language,
): StagePart {
  const answer = showing?.number ?? null;
  const own = { asked: lookOf("asked", lang), trying: tryingLook(number.text, lang) };
  return {
    id: ASKED_PART,
    label: name,
    look: looked(
      number.is === "told" ? number.text : own[number.is],
      answer !== null && answerLook(writes(answer), lang),
    ),
    box: number.box,
  };
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function tenfoldReported(
  l: TenfoldLayout,
  scene: TenfoldScene,
  showing: ModeShowing | undefined,
  lang: Language,
  hidden: readonly string[] = [],
): StagePart[] {
  const { told, marked, comes, asked } = l;
  const writes = writesOf(scene, lang);
  const look = ({ painted, text, shares }: LaidShare) =>
    looked(shares === 1 && (text ?? emptyLook(lang)), painted && paintedLook(lang));
  const [first, second] = l.names;
  const ofStrip = scene.goal === "one" ? first : scene.goal === "ten" ? second : null;
  const said = (number: LaidNumber | null) =>
    number === null || number.is === "asked" ? emptyLook(lang) : number.text;
  return [
    {
      id: ONE_PART,
      label: first.name.text,
      look: looked(said(first.number), l.short.painted && paintedLook(lang)),
      box: l.short.box,
    },
    {
      id: TEN_PART,
      label: second.name.text,
      look: said(second.number),
      box: around(l.long.map(({ box }) => box)),
    },
    ...l.long.map((share) => ({
      id: tenthPart(share.at),
      label: shareLabel(share.at, share.shares, lang),
      look: look(share),
      box: share.box,
    })),
    ...(told === null
      ? []
      : [
          {
            id: TOLD_PART,
            label: told.words.text,
            look: looked(
              told.number.text,
              comes !== null && `${comesText(lang)} ${comes.number.text}`,
              comes?.fits === false && brokenLook(lang),
            ),
            box: told.box,
          },
        ]),
    ...(marked === null
      ? []
      : [{ id: MARKED_PART, label: markedLabel(lang), look: String(marked.n), box: marked.box }]),
    ...(ofStrip === null || ofStrip.number === null || hidden.includes(ASKED_PART)
      ? []
      : [askedOf(ofStrip.name.text, ofStrip.number, showing, writes, lang)]),
    ...(asked === null ? [] : [askPart(ASKED_PART, asked, showing, lang)]),
    ...l.cards.map(({ id, text, on, box }) => ({
      id,
      label: numberLabel(text ?? "", lang),
      look: on ? lookOf("stands", lang) : "",
      box,
    })),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The part a tap that paints so many shares lands on. */
export function markPart(scene: TenfoldScene, mark: number): string {
  const at = marksOf(scene).indexOf(mark);
  if (scene.tells === "gap") return tenthPart(scene.bites.length - at);
  return at === 0 ? ONE_PART : tenthPart(at);
}

/** A layout with what its figures and its parts are read by: the scene, the language, what is hidden. */
interface Laid extends TenfoldLayout {
  readonly scene: TenfoldScene;
  readonly lang: Language;
  readonly hidden: readonly string[];
}

/** The panel of a scene of a point moved, as the drawing of a mode plays it. */
export const tenfoldPanel: ModePanel<TenfoldScene, TenfoldState, TenfoldMove, Laid> = {
  layout: (scene, state, width, look) => ({
    ...tenfoldLayout(scene, state, width, look),
    scene,
    lang: look.lang,
    hidden: look.hidden ?? [],
  }),
  reported: (l, scene, showing, lang) => tenfoldReported(l, scene, showing, lang, l.hidden),
  targets: tenfoldTargets,
  figures: (l, showing) => tenfoldFigures(l, l.scene, showing, l.lang),
  tapped: (move, l) => {
    if ("mark" in move) return l === undefined ? [] : [markPart(l.scene, move.mark)];
    if ("write" in move) return [numberPart(move.write)];
    return "choose" in move ? [optionPart(move.choose)] : [];
  },
  // A run of shares painted says how many there are; a number written, the strip it stands on.
  echoed: ({ id, move }, l) => {
    if (move !== null && "mark" in move) return l.marked === null ? id : MARKED_PART;
    return move !== null && "write" in move ? TEN_PART : id;
  },
  buttons: (scene) =>
    tenfoldParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: tenfoldSaid,
  // Every share and every number a tap offers is taken, so no line keeps room for a refusal.
  refusals: () => [],
  refusal: tenfoldRefusal,
};
