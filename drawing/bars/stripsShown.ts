// What the panel of bars over strips draws and says at a state, worked out with no DOM: the figures
// of the strips, their parts, the braces, the buttons, the numbers and the options, back to front;
// every part it reports with its label and its look; what the tutor's showing of the answer lays,
// the number at the "?" and the ring round the option; and the marks.

import { optionPart } from "../../kinds/bars/parts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { askedAt, type StripColor } from "../../kinds/bars/strips.js";
import type { StripsMove, StripsScene, StripsState } from "../../kinds/bars/stripsKind.js";
import { bracePart, numberPart, UNDO_CUT } from "../../kinds/bars/stripsParts.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { bar, type Drawn, path, rect, words } from "../line/shapes.js";
import { chosenRing, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { backArrow } from "./layout.js";
import {
  besideAt,
  ICON_ROOM,
  type LaidBrace,
  type LaidCut,
  type LaidPiece,
  type StripsLayout,
  stands,
} from "./strips.js";
import { movedParts } from "./stripsGesture.js";
import {
  answerLook,
  braceLabel,
  cutLabel,
  type Language,
  lookOf,
  pieceLabel,
  stripLook,
  stripName,
  tryingLook,
  undoLabel,
  writeLabel,
} from "./stripsText.js";

/** The answer the tutor shows: its number, written at the "?" the goal asks; the option ringed. */
export interface StripsShowing {
  readonly number: number | null;
  readonly framed: readonly string[];
}

/**
 * The answer of a scene's goal as the panel shows it, on the option and at the "?" that are among
 * the panel's parts, or on both before it has any; refused with no goal, `no-goal`, and where a step
 * hides the two, `no-answer`. A "?" over parts not cut yet is no part, and the answer brings it.
 */
export function stripsAnswer(
  scene: StripsScene,
  state: StripsState,
  shown: readonly string[],
): StripsShowing | string {
  const { goal, answer, answering } = scene;
  if (goal === null) return "no-goal";
  const lays = (id: string) => shown.length === 0 || shown.includes(id);
  const option = answering === null ? null : optionPart(answering);
  const framed = option !== null && lays(option) ? [option] : [];
  const at = askedAt(scene);
  const over = scene.braces[at]?.over;
  const hidden = over !== undefined && stands(scene, state, over) && !lays(bracePart(at));
  const number = goal.asks === "value" && !hidden ? answer : null;
  return number === null && framed.length === 0 ? "no-answer" : { number, framed };
}

const FILL: Readonly<Record<LaidPiece["is"], string>> = {
  unit: "strip-unit",
  more: "strip-more",
  part: "strip-part",
  taken: "strip-taken",
  piece: "strip-piece",
  rest: "strip-rest",
};

const inset = (box: Box, by: number): Box => ({
  x: box.x + by,
  y: box.y + by,
  width: box.width - 2 * by,
  height: box.height - 2 * by,
});

const boxed = (look: string, { x, y, width, height }: Box, r = 0): Drawn =>
  rect(look, x, y, width, height, r);

/** A part: its ground, a unit's in the colour its strip names, a stroke across it where it is taken, and its number. */
function pieceFigures(piece: LaidPiece, color: StripColor | null): Drawn[] {
  const { box, number } = piece;
  const cross = inset(box, Math.min(5, box.width / 4));
  return [
    boxed(piece.is === "unit" && color !== null ? `strip-unit ${color}` : FILL[piece.is], box),
    ...(piece.is === "taken"
      ? [bar("strip-cross", cross.x, cross.y + cross.height, cross.x + cross.width, cross.y, 2.5)]
      : []),
    ...(number === null
      ? []
      : [
          words(
            piece.trying ? "strip-number trying" : "strip-number",
            box.x + box.width / 2,
            box.y + box.height / 2,
            piece.size,
            number,
          ),
        ]),
  ];
}

/** A curly brace from one end to the other, its point halfway on the far side. */
function curl(brace: LaidBrace): string {
  const { x, y, width, height } = brace.curve;
  // Drawn along an axis, and across it from the strip's side to the point's.
  const beside = brace.side === "beside";
  const [length, deep] = beside ? [height, width] : [width, height];
  const half = deep / 2;
  const r = Math.min(half, length / 4);
  const at = (along: number, across: number): string => {
    if (beside) return `${x + across} ${y + along}`;
    return `${x + along} ${brace.side === "under" ? y + across : y + height - across}`;
  };
  const middle = length / 2;
  return [
    `M${at(0.75, 0)}`,
    `Q${at(0.75, half)} ${at(r, half)}`,
    `L${at(middle - r, half)}`,
    `Q${at(middle, half)} ${at(middle, deep)}`,
    `Q${at(middle, half)} ${at(middle + r, half)}`,
    `L${at(length - r, half)}`,
    `Q${at(length - 0.75, half)} ${at(length - 0.75, 0)}`,
  ].join(" ");
}

/** A brace with its number, or the answer in place of its "?"; ringed where a number breaks it. */
function braceFigures(brace: LaidBrace, answer: number | null): Drawn[] {
  const { number, text, trying, broken } = brace;
  const asks = brace.brace.number === null;
  const look = answer !== null ? "answer" : trying ? "trying" : asks ? "asked" : "told";
  const said = answer === null ? text : String(answer);
  const x = brace.side === "beside" ? besideAt(brace.curve, said, number.size) : number.x;
  const half = Math.max(number.size * 0.8, (said.length * number.size * 0.66) / 2 + 5);
  return [
    path(broken ? "strip-brace broken" : "strip-brace", curl(brace)),
    ...(broken
      ? [
          rect(
            "strip-broken",
            x - half,
            number.y - number.size * 0.68,
            2 * half,
            number.size * 1.36,
            number.size * 0.68,
          ),
        ]
      : []),
    words(`brace-number ${look}`, x, number.y, number.size, said),
  ];
}

/** A pair of scissors, open to the right, round a middle. */
const scissors = (x: number, y: number): Drawn[] => [
  path(
    "button-undo",
    `M${x - 4} ${y + 3} L${x + 9} ${y - 6} M${x - 4} ${y - 3} L${x + 9} ${y + 6}`,
  ),
  ...[-5, 5].map(
    (down): Drawn => ({ el: "circle", look: "button-undo", cx: x - 6.5, cy: y + down, r: 3 }),
  ),
];

/** A button: the scissors and what they cut into, or the arrow back; faint with nothing to cut. */
function buttonFigures(button: LaidCut, size: number): Drawn[] {
  const { x, y, width, height } = button.box;
  const middle = y + height / 2;
  if (button.strip === null) {
    return [boxed("button", button.box, 8), backArrow(x + width / 2, middle)];
  }
  const face = x + ICON_ROOM + (width - ICON_ROOM) / 2 - 4;
  const figures = [
    boxed("button", button.box, 8),
    ...scissors(x + 18, middle),
    words("button-face", face, middle, size, button.face),
  ];
  return button.done ? figures.map((one) => ({ ...one, look: `${one.look} spent` })) : figures;
}

/** The braces drawn: those that stand, and the one that asks wherever its answer is shown. */
const bracesOf = (l: StripsLayout, asked: number, answer: number | null): readonly LaidBrace[] =>
  l.braces.filter((brace) => brace.stands || (brace.at === asked && answer !== null));

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function stripsFigures(
  l: StripsLayout,
  scene: StripsScene,
  showing: StripsShowing | undefined,
): Drawn[] {
  const answer = showing?.number ?? null;
  const asked = askedAt(scene);
  const pill = (
    { option, box, size }: { option: { label: string }; box: Box; size: number },
    look = "option-face",
  ) => [words(look, box.x + box.width / 2, box.y + box.height / 2, size, option.label)];
  return [
    ...l.strips.flatMap(({ box, name, strip, pieces }): Drawn[] => [
      ...(name === null
        ? []
        : [words("strip-name", name.x, name.y, name.size, strip.label as string)]),
      boxed("strip-whole", box),
      ...pieces.flatMap((piece) =>
        pieceFigures(piece, strip.form === "units" ? strip.color : null),
      ),
      boxed("strip-edge", box),
    ]),
    ...bracesOf(l, asked, answer).flatMap((brace) =>
      braceFigures(brace, brace.at === asked ? answer : null),
    ),
    ...l.buttons.flatMap((button) => buttonFigures(button, l.device === "phone" ? 15 : 18)),
    ...l.numbers.flatMap((card) => [
      boxed(card.option.n === l.written ? "number-card written" : "number-card", card.box, 8),
      ...pill({ ...card, option: { label: String(card.option.n) } }, "option-face number-face"),
    ]),
    ...l.options.flatMap((option) => [
      boxed("option", option.box, option.box.height / 2),
      ...pill(option),
    ]),
    ...l.options
      .filter(({ option }) => option.id === l.chosen)
      .map(({ box }) => chosenRing(box, box.height / 2)),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function stripsReported(
  l: StripsLayout,
  scene: StripsScene,
  state: StripsState,
  showing: StripsShowing | undefined,
  lang: Language,
): StagePart[] {
  const asked = askedAt(scene);
  const said = (looks: readonly (string | false)[]) =>
    looks.filter((one) => one !== false).join(", ");
  const pieceLook = (piece: LaidPiece): string => {
    if (piece.is === "taken") return lookOf("taken", lang);
    if (piece.number === null) return "";
    return piece.trying ? tryingLook(piece.number, lang) : piece.number;
  };
  const pieceSaid = (strip: string, piece: LaidPiece): string => {
    const [k, n] = piece.id
      .slice(strip.length + 1)
      .split("-")
      .map(Number);
    const is = piece.is === "taken" ? "part" : piece.is;
    const at = n === undefined ? { n: k as number } : { k: k as number, n };
    return pieceLabel(scene, strip, is, at, lang);
  };
  const braceLook = (brace: LaidBrace): string => {
    const shown = brace.at === asked && showing != null ? showing.number : null;
    return said([
      brace.text === "?"
        ? lookOf("asked", lang)
        : brace.trying
          ? tryingLook(brace.text, lang)
          : brace.text,
      brace.broken && lookOf("broken", lang),
      shown !== null && answerLook(shown, lang),
    ]);
  };
  const buttonLabel = ({ id, strip: of }: LaidCut): string => {
    const strip = scene.strips.find((one) => one.id === of);
    if (id === UNDO_CUT || strip === undefined || strip.form === "units") return undoLabel(lang);
    return cutLabel(scene, state, strip, lang);
  };
  const optionLook = (option: Option): string =>
    said([
      option.id === l.chosen && lookOf("chosen", lang),
      showing?.framed.includes(optionPart(option.id)) === true && lookOf("answers", lang),
    ]);
  return [
    ...l.strips.flatMap(({ strip, box, pieces }): StagePart[] => [
      {
        id: strip.id,
        label: stripName(scene, strip.id, lang),
        look: stripLook(scene, state, strip, lang),
        box,
      },
      ...pieces.map((piece) => ({
        id: piece.id,
        label: pieceSaid(strip.id, piece),
        look: pieceLook(piece),
        box: piece.box,
      })),
    ]),
    ...bracesOf(l, asked, showing?.number ?? null).map((brace) => ({
      id: bracePart(brace.at),
      label: braceLabel(scene, brace.brace.over, lang),
      look: braceLook(brace),
      box: brace.box,
    })),
    ...[...l.buttons]
      .sort((a, b) => Number(a.strip === null) - Number(b.strip === null))
      .map((button) => ({ id: button.id, label: buttonLabel(button), look: "", box: button.box })),
    ...l.numbers.map(({ option: { n }, box }) => ({
      id: numberPart(n),
      label: writeLabel(n, lang),
      look: n === l.written ? lookOf("written", lang) : "",
      box,
    })),
    ...l.options.map(({ option, box }) => ({
      id: optionPart(option.id),
      label: option.label,
      look: optionLook(option),
      box,
    })),
  ];
}

/** Every mark on the panel, the last over the others: the answer's, then as every kind lays them. */
export function stripsMarks(
  showing: StripsShowing | undefined,
  lesson: Lesson<StripsState, StripsMove> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return [
    ...(showing?.framed ?? []).map((id): Mark => ({ id, kind: "answer" })),
    ...allMarks(movedParts, lesson, undefined, highlights, cursor),
  ];
}
