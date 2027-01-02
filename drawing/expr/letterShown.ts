// What a state of a scene with a letter lays on the panel, worked out with no DOM over its layout:
// the line that says what to do next or what has come out; each box with the number it comes to and
// the ones and letters it holds, in the solver's green where a showing lays them; the told number
// beside another that came out, in red; the sign between two machines' ends; every part with what it
// shows; and what a tap acts on and does. A box that holds the letter stands on a tint of its own,
// so that letters are told from ones at a glance.
import { cardPart } from "../../kinds/expr/chain.js";
import type { State } from "../../kinds/expr/kind.js";
import { landing, sameExpr, worth } from "../../kinds/expr/letter.js";
import {
  type LetterMove,
  type LetterState,
  nameable,
  nextBuilds,
  type Writing,
  writingOf,
} from "../../kinds/expr/letterKind.js";
import { type LetterScene, saidTwice } from "../../kinds/expr/letterScene.js";
import type { Box } from "../frame.js";
import { type Drawn, words } from "../line/shapes.js";
import type { Aimed } from "../panel.js";
import { frame, type LaidCell, LETTER, type LetterLayout } from "./letterLayout.js";
import type { LetterShowing } from "./letterShowings.js";
import {
  cellLabel,
  exprText,
  type Line,
  lettersText,
  letterWords,
  lineText,
  opLabel,
} from "./letterText.js";
import type { ShownPart } from "./showing.js";
import { type Language, opWritten, said } from "./text.js";

/** A view of the scene: its state, and whether the moves are the learner's now. */
export interface LetterSeen {
  readonly scene: LetterScene;
  readonly state: State;
}

/** What lies over a view: its language, the box chosen, a showing, whose the moves are, a refusal. */
export interface LetterOver {
  readonly lang: Language;
  readonly chosen: string | undefined;
  readonly showing: LetterShowing | null;
  readonly moves: boolean;
  /** Why the last tap was refused, in words, or none. */
  readonly refusal: string;
}

/** A text kept to a room, as the panel squeezes it. */
export interface Roomed {
  readonly roomed: Drawn;
  readonly room: number;
}
export type LetterItem = Drawn | Roomed;

const writing = ({ scene, state }: LetterSeen): Writing => writingOf(scene, state as LetterState);

/** The boxes that hold something and that another of them can be added to. */
function addable(scene: LetterScene, { held }: Writing): readonly string[] {
  const ids = [...held.keys()];
  return ids.filter((a) =>
    ids.some((b) => a !== b && landing(scene.form, scene.cells, held, a, b) !== undefined),
  );
}

/** What the learner does next, or nothing where every box holds something. */
function toDo(seen: LetterSeen, now: Writing, { chosen }: LetterOver): Line | undefined {
  const { scene } = seen;
  if (scene.name !== null && now.named === null) return { says: "name" };
  const expr = chosen === undefined ? undefined : now.held.get(chosen);
  if (expr !== undefined) return { says: "other", expr: exprText(expr, scene) };
  if (now.held.size === scene.cells.size) return undefined;
  if (scene.form === "machines") return { says: "build" };
  if (addable(scene, now).length > 0) return { says: "add" };
  // Beside a wrong box named, one may stay empty for good: what came out is said, or the way back.
  return saidTwice(scene).some(({ id }) => now.held.has(id)) ? undefined : { says: "stuck" };
}

/** What the picture has come to: the amount said two ways, and what a number makes of them. */
function outcome({ scene }: LetterSeen, { held, put }: Writing): Line | undefined {
  const [one, other] = saidTwice(scene).map(({ id, told }) => ({ expr: held.get(id), told }));
  const a = one?.expr;
  const standing: Line | undefined = put === null ? undefined : { says: "stands", put };
  if (a === undefined) return standing;
  if (one !== undefined && one.told !== null) {
    return put === null
      ? { says: "told", expr: exprText(a, scene), told: one.told }
      : { says: "comes", put, to: worth(a, put), told: one.told };
  }
  const b = other?.expr;
  if (b === undefined) return standing;
  return put === null
    ? { says: "both", exprs: [exprText(a, scene), exprText(b, scene)] }
    : { says: "ends", put, ends: [worth(a, put), worth(b, put)] };
}

/**
 * The line over the picture: what a tap does next while the moves are the learner's and some box is
 * to be made, but for a number that stands; else what has come out. Empty where there is neither.
 */
export function lineOf(seen: LetterSeen, over: LetterOver): string {
  const { scene } = seen;
  const now = writing(seen);
  const next = over.moves ? toDo(seen, now, over) : undefined;
  const out = outcome(seen, now);
  const line = next === undefined || (now.put !== null && next.says !== "other") ? out : next;
  return line === undefined ? "" : lineText(line, scene.letter, scene.form, over.lang);
}

/** A text in a room, no larger than keeps its characters in it. */
function fitted(look: string, box: Box, size: number, text: string): Roomed {
  const room = Math.max(0, box.width - 6);
  const fit = Math.min(size, room / (text.length * 0.6));
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  return { roomed: words(look, at.x, at.y, fit, text), room };
}

/** What a box comes to, on its number: told, given, or by the number in the letter's place. */
function numberItems(
  { scene }: LetterSeen,
  { cell, number, expr: at, box }: LaidCell,
  l: LetterLayout,
  now: Writing,
  showing: LetterShowing | null,
): LetterItem[] {
  const { type } = LETTER[l.device];
  const expr = now.held.get(cell.id);
  const shown = showing?.numbers.get(cell.id);
  if (shown !== undefined) return [fitted("shown", number, type.number, String(shown))];
  const comes = expr === undefined || now.put === null ? undefined : worth(expr, now.put);
  const { told } = cell;
  if (told !== null) {
    if (comes === undefined) return [fitted("given", number, type.number, String(told))];
    if (comes === told) return [fitted("same", number, type.number, String(told))];
    return unlike(number, scene.form === "wall", comes, told, type.number);
  }
  if (cell.given !== null && cell.given.letters === 0) {
    // A brick of a number holds nothing more, so the number stands at its middle.
    return [fitted("given", "line" in at ? box : number, type.number, String(cell.given.ones))];
  }
  if (comes === undefined) return [];
  const ends = saidTwice(scene).some(({ id }) => id === cell.id);
  return [
    fitted(ends ? `filled ${endsLook(scene, now)}` : "filled", number, type.number, String(comes)),
  ];
}

/** The number that came out beside the one told: on one line of a brick, on two of a narrow box. */
function unlike(box: Box, wide: boolean, comes: number, told: number, size: number): LetterItem[] {
  if (wide) return [fitted("unlike", box, size, `${comes} ≠ ${told}`)];
  const half = { ...box, height: box.height / 2 };
  return [
    fitted("unlike", { ...half, y: half.y + 1 }, size * 0.82, String(comes)),
    fitted("unlike", { ...half, y: half.y + half.height - 1 }, size * 0.82, `≠ ${told}`),
  ];
}

/** Whether two machines' ends are known to agree under the number put, as a look; none while not. */
function endsLook(scene: LetterScene, { held, put }: Writing): "" | "same" | "unlike" {
  if (scene.form !== "machines" || put === null) return "";
  const ends = saidTwice(scene).map(({ id }) => held.get(id));
  const [a, b] = ends;
  if (a === undefined || b === undefined) return "";
  return worth(a, put) === worth(b, put) ? "same" : "unlike";
}

/**
 * The ones and the letters a box holds: one over the other, a plus on the seam where it has both —
 * letters over ones in a machine, which starts with the letter —, or on a brick's one line.
 */
function exprItems(
  { scene }: LetterSeen,
  { cell, expr: at }: LaidCell,
  l: LetterLayout,
  now: Writing,
  showing: LetterShowing | null,
): LetterItem[] {
  const { type } = LETTER[l.device];
  const own = now.held.get(cell.id);
  const told = showing?.exprs.get(cell.id);
  const laid = told === undefined || (own !== undefined && sameExpr(told, own)) ? own : told;
  if (laid === undefined) return [];
  const look = laid === own ? "held" : "shown";
  if ("line" in at) {
    // A brick of a number alone says it once, on its number's line.
    const number = cell.given !== null && cell.given.letters === 0;
    return number ? [] : [fitted(look, at.line, type.expr, exprText(laid, scene))];
  }
  const { ones, letters } = laid;
  const [upper, lower] = [at.ones, at.letters];
  const [onesAt, lettersAt] = scene.form === "machines" ? [lower, upper] : [upper, lower];
  const items: LetterItem[] = [];
  if (ones > 0 || letters === 0) items.push(fitted(look, onesAt, type.expr, String(ones)));
  if (letters > 0) {
    const text = lettersText(letters, scene.letter);
    items.push(fitted(`${look} letters`, lettersAt, type.expr, text));
  }
  if (items.length > 1) {
    items.push(words("seam", lower.x + lower.width / 2, lower.y, type.expr * 0.75, "+"));
  }
  return items;
}

/** The frames of a box: its number's, and the card of what it holds, its letters on their tint. */
function frames({ scene }: LetterSeen, laid: LaidCell, l: LetterLayout, now: Writing): Drawn[] {
  const { cell, number, expr: at, box } = laid;
  const held = now.held.get(cell.id);
  const open = held === undefined ? " place" : "";
  const tinted = held !== undefined && held.letters > 0;
  if ("line" in at) {
    return [frame(`tile${open}`, box), ...(tinted ? [frame("tint", inset(at.line, 3), 4)] : [])];
  }
  const card = { ...at.ones, height: at.ones.height + at.letters.height };
  const lettersAt = scene.form === "machines" ? at.ones : at.letters;
  const gap = LETTER[l.device].slot / 9;
  const given = cell.given !== null && cell.given.letters === 0;
  const says = cell.told !== null || given || (held !== undefined && now.put !== null);
  return [
    frame(says ? "number" : "number none", {
      ...number,
      height: number.height - gap,
    }),
    frame(`tile${open}`, card),
    ...(tinted ? [frame("tint", inset(lettersAt, 3), 4)] : []),
  ];
}

const inset = ({ x, y, width, height }: Box, by: number): Box => ({
  x: x + by,
  y: y + by,
  width: width - 2 * by,
  height: height - 2 * by,
});

/** The sign between the last tiles of two machines: one amount, or not with the number put. */
function signItems(seen: LetterSeen, l: LetterLayout, now: Writing): LetterItem[] {
  if (l.sign === null) return [];
  const look = endsLook(seen.scene, now);
  const { x, y, width, height } = l.sign;
  const text = look === "unlike" ? "≠" : "=";
  const { sign } = LETTER[l.device].type;
  return [words(`sign ${look}`.trim(), x + width / 2, y + height / 2, sign, text)];
}

/** Everything a view lays under the marks, back to front, beside what no state changes. */
export function letterItems(seen: LetterSeen, l: LetterLayout, over: LetterOver): LetterItem[] {
  const now = writing(seen);
  const { lang, showing } = over;
  const line = l.line === null ? "" : over.refusal || lineOf(seen, over);
  const { type, line: own } = LETTER[l.device];
  return [
    ...(l.line === null || line === ""
      ? []
      : [
          {
            roomed: words(
              "line",
              l.line.x + l.line.width / 2,
              l.line.y + l.line.height / 2,
              own.size,
              line,
            ),
            room: l.line.width,
          },
        ]),
    ...l.figures,
    ...l.cells.flatMap((cell) => [
      ...frames(seen, cell, l, now),
      ...numberItems(seen, cell, l, now, showing),
      ...exprItems(seen, cell, l, now, showing),
    ]),
    ...l.ops.flatMap(({ line: machine, place, box }): LetterItem[] => {
      const op = seen.scene.ops[machine - 1]?.[place - 1];
      return op === undefined
        ? []
        : [frame("op", box), fitted("given", box, type.number, opWritten(op, lang))];
    }),
    ...signItems(seen, l, now),
  ];
}

/** Every part the panel reports at a view, in the kind's order, with what it shows. */
export function letterPartsOf(seen: LetterSeen, l: LetterLayout, over: LetterOver): ShownPart[] {
  const { scene } = seen;
  const { lang, chosen, showing } = over;
  const now = writing(seen);
  const w = letterWords(lang);
  const ru = lang === "ru";
  const look = ({ id, given, told }: LaidCell["cell"]): string => {
    const expr = now.held.get(id);
    const number = given !== null && given.letters === 0;
    const comes = expr === undefined || now.put === null || number ? null : worth(expr, now.put);
    const [shownExpr, shownNumber] = [showing?.exprs.get(id), showing?.numbers.get(id)];
    const out = told === null || comes === null || comes === told ? "" : w.wrong;
    return [
      expr === undefined ? w.empty : exprText(expr, scene),
      told === null ? "" : `${w.told} ${told}`,
      comes === null ? "" : `${ru ? "выходит" : "comes to"} ${comes}`,
      out,
      id === chosen ? w.chosen : "",
      shownExpr === undefined ? "" : `${w.shown} ${exprText(shownExpr, scene)}`,
      shownNumber === undefined ? "" : `${w.shown} ${shownNumber}`,
    ]
      .filter((text) => text !== "")
      .join(", ");
  };
  const ops = new Map(l.ops.map((op) => [op.id, op] as const));
  const opPart = (line: number, place: number): ShownPart[] => {
    const at = [...ops.values()].find((op) => op.line === line && op.place === place);
    const op = scene.ops[line - 1]?.[place - 1];
    return at === undefined || op === undefined
      ? []
      : [{ id: at.id, label: opLabel(line, op, lang), look: "", box: at.box }];
  };
  const put = now.put === null ? null : cardPart(now.put);
  return [
    ...l.cells.flatMap(({ id, cell, box }): ShownPart[] => [
      { id, label: cellLabel(cell, scene.form, lang), look: look(cell), box },
      ...opPart(cell.line, cell.place),
    ]),
    ...(l.box === null ? [] : [{ id: "box", label: said(lang).options, look: "", box: l.box.box }]),
    ...l.cards.map(({ id, card, box }) => ({
      id,
      label: String(card),
      look: id === put ? w.put : "",
      box,
    })),
  ];
}

/**
 * What a tap may land on, in the keys' order: while the letter has no box, each that may take it;
 * then each box that can be added to another, or the next of a machine; then the cards.
 */
export function letterTargets(seen: LetterSeen, l: LetterLayout): readonly Aimed[] {
  const { scene, state } = seen;
  const now = writing(seen);
  const boxes =
    scene.name !== null && now.named === null
      ? l.cells.filter(({ id }) => nameable(scene, id)).map(({ id }) => id)
      : scene.form === "machines"
        ? nextBuilds(scene, state as LetterState).flatMap((move) =>
            "build" in move ? [move.build] : [],
          )
        : addable(scene, now);
  return [
    ...l.cells.filter(({ id }) => boxes.includes(id)).map(({ id, box }) => ({ id, box })),
    ...l.cards.map(({ id, box }) => ({ id, box })),
  ];
}

/**
 * Where the keys' cursor stands once a tap has changed the targets: on the part tapped while it is
 * one, else on the same machine's next box, else on the first.
 */
export function letterAimed(seen: LetterSeen, l: LetterLayout, id: string): string | undefined {
  const all = letterTargets(seen, l);
  const { cells } = seen.scene;
  const line = cells.get(id)?.line;
  const next =
    all.find((target) => target.id === id) ??
    all.find((target) => line !== undefined && cells.get(target.id)?.line === line) ??
    all[0];
  return next?.id;
}

/** What a tap does: a move, or a box chosen for the next tap to add to, null where it is let go. */
export type LetterAct = { readonly move: LetterMove } | { readonly choose: string | null };

export function letterAct(
  seen: LetterSeen,
  l: LetterLayout,
  id: string,
  chosen: string | undefined,
): LetterAct {
  const { scene } = seen;
  const now = writing(seen);
  const card = l.cards.find((each) => each.id === id);
  if (card !== undefined) return { move: { put: { number: card.card as number } } };
  if (scene.name !== null && now.named === null) return { move: { name: id } };
  if (scene.form === "machines") return { move: { build: id } };
  if (chosen === undefined) return { choose: id };
  if (chosen === id) return { choose: null };
  // Two bricks that do not touch rest under no brick: the tap begins anew with the one tapped.
  return landing(scene.form, scene.cells, now.held, chosen, id) === undefined
    ? { choose: id }
    : { move: { add: [chosen, id] } };
}

/** The parts a move acts on, as a tap makes it, for a lesson's next tap. */
export function letterMoved(move: LetterMove): readonly string[] {
  if ("name" in move) return [move.name];
  if ("add" in move) return move.add;
  return "build" in move ? [move.build] : [cardPart(move.put.number)];
}

/** The card a showing says answers, while a tap on it puts the answer in, or null. */
export const answerCard = (seen: LetterSeen, showing: LetterShowing | null): string | null => {
  const { named } = writing(seen);
  const known = seen.scene.name === null || named !== null;
  return known && showing?.card !== putCard(seen) ? (showing?.card ?? null) : null;
};

/** The card whose number stands in place of the letter, by its part, or null. */
export const putCard = (seen: LetterSeen): string | null => {
  const { put } = writing(seen);
  return put === null ? null : cardPart(put);
};
