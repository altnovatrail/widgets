// What the panel of cards shows beside the cards themselves, worked out with no DOM: what is
// chosen, every part with its label and what it shows of the state, the marks on parts — a
// lesson's, its next tap where the step shows the best path, the tutor's highlights and the keys'
// cursor — each round its part at a distance of its own, so that all show at once, and the
// solver's lines a lesson's step asks.
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import { type Part, parts } from "../../kinds/cards/parts.js";
import type { Answers, Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { allMarks, barLines, type Mark } from "../solver.js";
import { type Layout, partBoxes, type Text } from "./layout.js";
import { type Device, describe, reckon } from "./picture.js";
import { type Language, text } from "./text.js";

/** What a state holds chosen of what a tap chooses, each once. */
export function chosenOf(scene: Scene, state: State): ReadonlySet<string> {
  const held = Array.isArray(state.chosen) ? state.chosen : [];
  return new Set(scene.choosable.filter((id) => held.includes(id)));
}

/** A part as the panel reports it, in the widget's stage pixels. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly look: string;
  readonly box: Box;
}

/**
 * Every part of the scene in its order, with its label and its box: a card and an option show
 * whether it is chosen, every other part nothing of the state.
 */
export function panelParts(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
): readonly PanelPart[] {
  const said = text(lang);
  const boxes = partBoxes(l);
  const chosen = chosenOf(scene, state);
  const look = (id: string) => (chosen.has(id) ? said.chosen : "");
  const cards = new Map(scene.groups.flatMap((g) => g.cards.map((c) => [c.id, c] as const)));
  const columns = new Map((scene.table?.columns ?? []).map((c) => [c.id, c.label] as const));
  const label = (part: Part): string => {
    switch (part.of) {
      case "group":
        return scene.groups.find((g) => g.id === part.group)?.label ?? part.id;
      case "card": {
        const card = cards.get(part.card);
        return card === undefined ? part.id : describe(scene, card);
      }
      case "option":
        return scene.options.find((o) => o.id === part.id)?.label ?? part.id;
      case "row":
        return said.row(part.card);
      case "column":
        return columns.get(part.column) ?? part.column;
      case "cell":
        return said.cell(part.card, columns.get(part.column) ?? part.column);
    }
  };
  return parts(scene).flatMap((part) => {
    const box = boxes.get(part.id);
    return box === undefined ? [] : [{ id: part.id, label: label(part), look: look(part.id), box }];
  });
}

/** The parts a tap acts on: the card or the option it chooses. */
export function tapped(stage: { readonly move: Move }): readonly string[] {
  const id: unknown = stage.move?.choose;
  return typeof id === "string" ? [id] : [];
}

/**
 * Every mark on the panel, in the order it lays them: the lesson's parts, its next tap where the
 * step shows the best path, the tutor's highlights and the keys' cursor.
 */
export function panelMarks(
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return allMarks(tapped, lesson, undefined, highlights, cursor);
}

/** The tag of the card chosen: a pill centred on the card's top edge, its words in it. */
export function chosenTag(
  card: Box,
  words: string,
  on: Device,
): { readonly box: Box; readonly text: Text } {
  const size = on === "phone" ? 10 : 11.5;
  const height = on === "phone" ? 18 : 20;
  const width = reckon(words) * size + 16;
  const x = card.x + card.width / 2;
  return {
    box: { x: x - width / 2, y: card.y - height / 2, width, height },
    text: { look: "tag", text: words, x, y: card.y, size, anchor: "middle" },
  };
}

/** How far out from its part each kind of mark is drawn, so that every one shows at once. */
const OUT: Readonly<Record<string, number>> = { cursor: 3, highlight: 6, lesson: 9, hint: 12 };

/** The rectangle a mark is drawn on, round its part's box, with its corners' radius. */
export function markBox(box: Box, kind: string): Box & { readonly r: number } {
  const out = OUT[kind] ?? 6;
  return {
    x: box.x - out,
    y: box.y - out,
    width: box.width + 2 * out,
    height: box.height + 2 * out,
    r: 14 + out,
  };
}

/**
 * What the panel says of the solver where a lesson's step asks: the taps left to the answer and
 * the choices by taps. A scene only for the pen says nothing, since no tap leads to its answer.
 */
export function panelLines(
  scene: Scene,
  lesson: Lesson<State, Move> | undefined,
  here: (layers: Answers<State, Move>["layers"]) => number,
  lang: Language,
): readonly string[] {
  const solver = scene.choosable.length > 0 ? lesson?.solver : undefined;
  return barLines(text(lang), solver, undefined, here);
}
