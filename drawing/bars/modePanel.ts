// What the panels of the modes of bars that ask a number draw and tell alike, worked out with no
// DOM: what such a mode gives the drawing — its layout, its parts, its targets, its figures and its
// words —, a line of text in a room, the numbers of a row as cards, the options, the answer the
// tutor shows, and the marks. A mode written as such a panel is drawn by modeDrawing.ts whole.
import type { Json } from "../../cores/kind.js";
import { optionPart } from "../../kinds/bars/parts.js";
import type { Option } from "../../kinds/bars/scene.js";
import type { Lesson } from "../../shell/widget.js";
import { reckon } from "../cards/picture.js";
import type { Box, Size } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import { type Aimed, chosenRing, type LaidPill, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";

/** The answer the tutor shows: the number, in the place of the "?" unless it is hidden; what is ringed. */
export interface ModeShowing {
  readonly number: number | null;
  readonly framed: readonly string[];
}

/** What a panel is laid for beside its scene, its state and its width. */
export interface ModeLook {
  readonly lang: Language;
  /** The parts a lesson's step hides, by their IDs. */
  readonly hidden?: readonly string[];
  /** Whether the host takes every touch of a child's task: no button that makes a move is laid. */
  readonly hosted?: boolean;
}

/** A target: what a tap on it plays, or null for the button that takes a move back. */
export interface ModeTarget<Move> extends Aimed {
  readonly move: Move | null;
}

/** A panel of a mode: all the drawing asks of it. */
export interface ModePanel<Scene, State, Move, Layout extends Size> {
  layout(scene: Scene, state: State, width: number, look: ModeLook): Layout;
  /** Every part the panel shows, in the kind's order, with its label and its look. */
  reported(
    l: Layout,
    scene: Scene,
    showing: ModeShowing | undefined,
    lang: Language,
  ): readonly StagePart[];
  targets(l: Layout): readonly ModeTarget<Move>[];
  /** The box a mark is drawn round, for a part drawn smaller than the box it takes a tap by. */
  ringed?(l: Layout): ReadonlyMap<string, Box>;
  /** The figures back to front, a text in a room of its own beside the room. */
  figures(l: Layout, showing: ModeShowing | undefined): readonly Figure[];
  /** The parts a move's tap lands on, on the panel as it is laid; none, for a move no tap makes. */
  tapped(move: Move, l?: Layout): readonly string[];
  /** The part whose look says what a tap did. */
  echoed(target: ModeTarget<Move>, l: Layout): string;
  /** The buttons that make a move, by their parts. */
  buttons(scene: Scene): readonly string[];
  said(lang: Language): { readonly panel: string; readonly keys: string };
  /** Every refusal a tap on a scene may bring, for the room their line keeps; none, no line. */
  refusals(scene: Scene, lang: Language): readonly string[];
  /** Why the rules refused a tap; empty where the tap asked for what stands already. */
  refusal(reason: string, lang: Language, scene?: Scene): string;
}

/** A figure, and the room a text of the scene's or the interface's words keeps to. */
export interface Figure {
  readonly drawn: Drawn;
  readonly room?: number;
}

export const plain = (drawn: Drawn): Figure => ({ drawn });

/** A line of text at its middle height, from its left end, or to its right one. */
export interface Line {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly room: number;
}

/**
 * How much of the width a text is reckoned at, by the widest face, its type is chosen by: a wider
 * face is squeezed into the room, by a sixth at most, and every other keeps a type a child reads.
 */
export const LOOSE = 0.85;

/** A line of text no wider than its room, its type smaller where the panel's would pass it. */
export const lineIn = (text: string, x: number, y: number, room: number, size: number): Line => ({
  text,
  x,
  y,
  size: Math.min(size, room / (LOOSE * reckon(text))),
  room,
});

/** A line in no more room than its words mostly take, so that what follows stands beside them. */
export const lineBeside = (
  text: string,
  x: number,
  y: number,
  room: number,
  size: number,
): Line => {
  const line = lineIn(text, x, y, room, size);
  return { ...line, room: Math.min(room, LOOSE * reckon(text) * line.size) };
};

/** The width a line is reckoned to take. */
export const lineWidth = ({ text, size, room }: Line): number =>
  Math.min(room, reckon(text) * size);

/** A line drawn, by a look that anchors it at its left end or its right. */
export const lineFigure = (look: string, { text, x, y, size, room }: Line): Figure => ({
  drawn: words(look, x, y, size, text),
  room,
});

export const boxed = (look: string, { x, y, width, height }: Box, r = 0): Drawn =>
  rect(look, x, y, width, height, r);

/** Words in the middle of a box. */
export const inBoxed = (look: string, box: Box, size: number, text: string): Drawn =>
  words(look, box.x + box.width / 2, box.y + box.height / 2, size, text);

/** How wide a number is reckoned, in its type's size, in the widest of the faces. */
export const FIGURE = 0.66;

/** A place of a number the panel asks or tells: the number's middle, and the widest it gets. */
export interface NumberPlace {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly room: number;
}

/** What a place of a number shows: the answer the tutor shows, or what it says itself. */
export const placeFigure = ({ x, y, size, room }: NumberPlace, look: string, text: string): Drawn =>
  words(`brace-number ${look}`, x, y, Math.min(size, room / (FIGURE * text.length)), text);

/** A number a tap takes, as a card: into how many a strip or a part is cut, or one to lay. */
export interface LaidCard {
  readonly id: string;
  readonly n: number;
  /** How the number is written, where not as it is. */
  readonly text?: string;
  readonly box: Box;
  /** Whether what the card lays stands. */
  readonly on: boolean;
}

/** A card with its number, filled where what it lays stands. */
export const cardFigures = ({ n, text, box, on }: LaidCard, size: number): Drawn[] => [
  boxed(on ? "number-card written" : "number-card", box, 8),
  inBoxed("option-face number-face", box, size, text ?? String(n)),
];

/** The options as pills, the one chosen ringed. */
export const pillFigures = (pills: readonly LaidPill<Option>[], chosen: string | null): Drawn[] => [
  ...pills.flatMap(({ option, box, size }) => [
    boxed("option", box, box.height / 2),
    inBoxed("option-face", box, size, option.label),
  ]),
  ...pills
    .filter(({ option }) => option.id === chosen)
    .map(({ box }) => chosenRing(box, box.height / 2)),
];

/** The options as the parts a panel reports, by the words of what each shows. */
export const pillParts = (
  pills: readonly LaidPill<Option>[],
  chosen: string | null,
  showing: ModeShowing | undefined,
  look: { readonly chosen: string; readonly answers: string },
): StagePart[] =>
  pills.map(({ option, box }) => {
    const id = optionPart(option.id);
    const looks = [
      ...(option.id === chosen ? [look.chosen] : []),
      ...(showing?.framed.includes(id) === true ? [look.answers] : []),
    ];
    return { id, label: option.label, look: looks.join(", "), box };
  });

export const pillTargets = (
  pills: readonly LaidPill<Option>[],
): ModeTarget<{ readonly choose: string }>[] =>
  pills.map(({ option, box }) => ({
    id: optionPart(option.id),
    box,
    move: { choose: option.id },
  }));

/**
 * The answer of a scene's goal as the panel shows it, on the option and in the place of the "?" that
 * are among the panel's parts, or on both before it has any; refused with no goal, `no-goal`, and
 * where a step hides the two, `no-answer`.
 */
export function modeAnswer(
  scene: {
    readonly goal: unknown;
    readonly answer: number | null;
    readonly answering: string | null;
  },
  asked: string,
  shown: readonly string[],
): ModeShowing | string {
  const { goal, answer, answering } = scene;
  if (goal === null) return "no-goal";
  const lays = (id: string) => shown.length === 0 || shown.includes(id);
  const option = answering === null ? null : optionPart(answering);
  const framed = option !== null && lays(option) ? [option] : [];
  const number = lays(asked) ? answer : null;
  return number === null && framed.length === 0 ? "no-answer" : { number, framed };
}

/** Every mark on a panel, the last over the others: the answer's, then as every kind lays them. */
export const modeMarks = <State extends Json, Move extends Json>(
  tapped: (move: Move) => readonly string[],
  showing: ModeShowing | undefined,
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] => [
  ...(showing?.framed ?? []).map((id): Mark => ({ id, kind: "answer" })),
  ...allMarks<State, Move>(({ move }) => tapped(move), lesson, undefined, highlights, cursor),
];

/** A sentence with its places filled, each by its name. */
export const filled = (
  sentence: string,
  places: Readonly<Record<string, string | number>>,
): string => sentence.replace(/\{(\w+)\}/g, (whole, name: string) => String(places[name] ?? whole));

/** What a part shows, its words joined, the empty ones left out. */
export const looked = (...looks: readonly (string | false)[]): string =>
  looks.filter((one) => one !== false && one !== "").join(", ");
