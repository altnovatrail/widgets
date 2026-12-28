// What the panel of bars over points draws and says at a state, worked out with no DOM: the figures
// of the rows, back to front — a kind's triangle, up where a head brings and down where it takes
// away, its tray and its cards, each with its bare number and the kind's triangle —, the points now
// and the total, the options; every part it reports with its label and its look; what the tutor's
// showing of the answer lays, the number after the name of the kind asked and the ring round the
// option; and the marks.
import { optionPart } from "../../kinds/bars/parts.js";
import type { HeadKind, PointsMove, PointsScene, PointsState } from "../../kinds/bars/points.js";
import { kindSum, SUM_PART } from "../../kinds/bars/pointsParts.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import { chosenRing, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { type LaidKind, type LaidText, movedIn, type PointsLayout, SIGN } from "./points.js";
import {
  answerNumber,
  answersLook,
  cardsLook,
  chosenLook,
  headLabel,
  type Language,
  nowLabel,
} from "./pointsText.js";

/** The answer the tutor shows: how many heads are of the kind asked; the option ringed. */
export interface PointsShowing {
  readonly kind: string;
  readonly number: number;
  readonly framed: readonly string[];
}

/**
 * The answer of a scene's goal as the panel shows it, by the name of the kind, and on the option
 * where it is among the panel's parts, or before it has any; refused with no goal, `no-goal`.
 */
export function pointsAnswer(
  scene: PointsScene,
  shown: readonly string[],
): PointsShowing | "no-goal" {
  const { goal, answer, answering } = scene;
  if (goal === null || answer === null) return "no-goal";
  const option = answering === null ? null : optionPart(answering);
  const framed = option !== null && (shown.length === 0 || shown.includes(option)) ? [option] : [];
  return { kind: goal.of, number: answer, framed };
}

const boxed = (look: string, { x, y, width, height }: Box, r = 0): Drawn =>
  rect(look, x, y, width, height, r);

/** A triangle round a middle: up for points brought, down for points taken away; none for none. */
function sign({ worth }: HeadKind, look: string, x: number, y: number, half: number): Drawn[] {
  if (worth === 0) return [];
  const up = worth > 0 ? -1 : 1;
  const [tip, foot] = [y + up * half * 0.8, y - up * half * 0.8];
  return [path(look, `M${x} ${tip} L${x + half} ${foot} L${x - half} ${foot} Z`)];
}

/** A card with its kind's bare number, the triangle over it or under it; covered, a "?". */
function cardFigures({ at, kind }: LaidKind, card: Box, face: number): Drawn[] {
  const x = card.x + card.width / 2;
  const middle = card.y + card.height / 2;
  if (kind === null) {
    return [boxed("point-card covered", card, 5), words("point-number", x, middle, face, "?")];
  }
  const half = Math.min(5.5, card.width / 4);
  const away = card.height / 2 - half - 2;
  const towards = Math.sign(kind.worth);
  return [
    boxed(`point-card kind-${(at ?? 0) + 1}`, card, 5),
    ...sign(kind, "point-sign", x, middle - towards * away, half),
    words("point-number", x, middle + towards * half * 0.8, face, String(Math.abs(kind.worth))),
  ];
}

/** The figures of the scene's own words, each kept to its room. */
export const pointsWords = (l: PointsLayout): readonly { drawn: Drawn; room: number }[] => {
  const text = (look: string, { x, y, size, text: said, room }: LaidText) => ({
    drawn: words(look, x, y, size, said),
    room,
  });
  return [
    ...l.kinds.flatMap(({ name }) => (name === null ? [] : [text("point-name", name)])),
    ...l.numbers.flatMap(({ words: before }) => before.map((one) => text("point-said", one))),
  ];
};

/** The whole panel's figures but its words, back to front, with the answer the tutor shows. */
export function pointsFigures(l: PointsLayout, showing: PointsShowing | undefined): Drawn[] {
  const big = l.device === "phone" ? 18 : 24;
  return [
    ...l.kinds.flatMap((row): Drawn[] => [
      ...(row.kind === null || row.name === null
        ? []
        : sign(row.kind, "point-sign", row.box.x + SIGN / 2 - 1, row.name.y, 5)),
      ...(row.tray === null ? [] : [boxed("point-tray", row.tray, 6)]),
      ...row.heads.flatMap(({ card }) => cardFigures(row, card, l.face)),
      ...(showing !== undefined && showing.kind === row.kind?.id
        ? [words("brace-number answer", row.answer.x, row.answer.y, big, String(showing.number))]
        : []),
    ]),
    ...l.numbers.flatMap(({ id, frame, number, size }): Drawn[] => [
      ...(id.startsWith(SUM_PART) ? [boxed("cell", frame, 6)] : []),
      words(
        "point-number",
        frame.x + frame.width / 2,
        frame.y + frame.height / 2,
        size,
        `${number}`,
      ),
    ]),
    ...l.options.flatMap(({ option, box, size }) => [
      boxed("option", box, box.height / 2),
      words("option-face", box.x + box.width / 2, box.y + box.height / 2, size, option.label),
    ]),
    ...l.options
      .filter(({ option }) => option.id === l.chosen)
      .map(({ box }) => chosenRing(box, box.height / 2)),
  ];
}

/** The words of the points now of one kind, which stand beside its name with none of their own. */
function nowOf({ kinds }: PointsLayout, id: string, lang: Language): string {
  const of = kinds.find(({ kind }) => kind !== null && kindSum(kind.id) === id);
  return nowLabel(of?.kind?.label ?? "", lang);
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function pointsReported(
  l: PointsLayout,
  showing: PointsShowing | undefined,
  lang: Language,
): StagePart[] {
  return [
    ...l.kinds.flatMap(({ kind, name, tray, heads, box }): StagePart[] => [
      ...(kind === null || name === null
        ? []
        : [
            {
              id: kind.id,
              label: name.text,
              look: [
                ...(tray === null ? [] : [cardsLook(heads.length, lang)]),
                ...(showing?.kind === kind.id ? [answerNumber(showing.number, lang)] : []),
              ].join(", "),
              box,
            },
          ]),
      ...heads.map((head) => ({
        id: head.id,
        label: headLabel(kind?.label ?? null, head.n, lang),
        look: "",
        box: head.box,
      })),
    ]),
    ...l.numbers.map(({ id, words: before, number, box }) => ({
      id,
      label: before.length === 0 ? nowOf(l, id, lang) : before.map(({ text }) => text).join(" "),
      look: String(number),
      box,
    })),
    ...l.options.map(({ option, box }) => ({
      id: optionPart(option.id),
      label: option.label,
      look: [
        ...(option.id === l.chosen ? [chosenLook(lang)] : []),
        ...(showing?.framed.includes(optionPart(option.id)) === true ? [answersLook(lang)] : []),
      ].join(", "),
      box,
    })),
  ];
}

/** Every mark on the panel, the last over the others: the answer's, then as every kind lays them. */
export function pointsMarks(
  scene: PointsScene,
  showing: PointsShowing | undefined,
  lesson: Lesson<PointsState, PointsMove> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return [
    ...(showing?.framed ?? []).map((id): Mark => ({ id, kind: "answer" })),
    ...allMarks(movedIn(scene), lesson, undefined, highlights, cursor),
  ];
}
