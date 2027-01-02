// What the panel of logic shows of the state beside what the scene lays, worked out with no DOM:
// the member a fill put in a slot; a fork's supposition — the pairs supposed and those the core of
// constraints derives from them, faded, each in its slot and as a tick in its cell of the table,
// in place of what a fill put there —; the bar's line where the supposition leaves a name with
// nothing; the learner's own supposition — the name supposed and those put after it, on a
// tint of their own, the name crossed under each place it was taken back from, and the button that
// supposes it or takes that back —; every part with its label and what it shows of the state; and the marks the state lays
// — the places or the cells of the first clue a supposition breaks, or the rule, the sentence or the pair
// of sentences a case of the tellers breaks, ringed, and the item of the row of
// options chosen —, with the marks on parts beside them — the slot chosen, a lesson's parts and its
// next tap, the tutor's highlights and the keys' cursor —, each on its part's frame, within it or
// just round it, by what it says, so that it cuts through nothing beside the part. The layout reads
// no state, so all of it lies over the panel and no part moves. What the solver's showings lay
// beside it is told.ts.
import { isObject } from "../../cores/json.js";
import { cellId, rowId } from "../../kinds/cards/parts.js";
import { caseIn, type Tried, tryCase } from "../../kinds/logic/cases.js";
import {
  type Assuming,
  assumingIn,
  chosenOf,
  type Move,
  pairsIn,
  type Scene,
  type State,
} from "../../kinds/logic/kind.js";
import { headPart, saysPart, tellerPart } from "../../kinds/logic/parts.js";
import { boxPart, listsOf } from "../../kinds/logic/scene.js";
import { type Pair, type Supposition, supposedOf, supposition } from "../../kinds/logic/suppose.js";
import { sentencesOf } from "../../kinds/logic/truth.js";
import type { Lesson } from "../../shell/widget.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect } from "../line/shapes.js";
import { nameSize, wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { aloneMoveParts } from "./alone.js";
import {
  ASSUME_PART,
  type Bar,
  heldBy,
  inSlot,
  type LaidSlot,
  type Layout,
  panelParts,
  SLOT_CORNER,
  slotPart,
  type Written,
} from "./layout.js";
import { tick } from "./picture.js";
import { breakPart, supposedShown, truthLaid } from "./tellersShown.js";
import {
  assumedName,
  assumeWords,
  type Language,
  memberWords,
  said,
  strandedSaid,
  triedSaid,
} from "./text.js";

/**
 * What a state shows on the panel: the pairs fill made, the item chosen, a supposition, and what
 * the learner supposes.
 */
export interface Held {
  /** The pairs fill made, by the name's ID to the thing's or the place's. */
  readonly filled: ReadonlyMap<string, string>;
  readonly chosen: string | null;
  /** What the pairs supposed give, or null where the state supposes none. */
  readonly supposed: Supposition | null;
  /** What the case of the tellers supposed gives, or null where the state supposes none. */
  readonly tried: Tried | null;
  /** The names that stand on the learner's own supposition, or null, and the places crossed for it. */
  readonly assuming: Assuming;
}

/** What a state of a scene holds. */
export function heldOf(scene: Scene, state: State): Held {
  const pairs = supposedOf(scene, state);
  const tried = caseIn(scene, state);
  return {
    filled: pairsIn(scene, state),
    chosen: chosenOf(scene, state),
    supposed: pairs === null ? null : supposition(scene, pairs),
    tried: tried === null || scene.truth === null ? null : tryCase(scene.truth, tried),
    assuming: assumingIn(scene, state),
  };
}

/** How a member comes to stand in a slot or a cell. */
export type How = "given" | "supposed" | "derived" | "filled" | "assumed" | "after";

/** The class of the look of a member laid each way: a supposition's faded, what follows from it too. */
const LOOKS: Readonly<Record<How, string>> = {
  given: "given",
  supposed: "supposed",
  derived: "supposed derived",
  filled: "filled",
  assumed: "assumed",
  after: "assumed after",
};

/**
 * The pairs of a name with a member each way, the first that holds a slot showing there. A fill's
 * pair stays beside a supposition, which a later fill does not end, but for one the supposition
 * speaks against: a name it places or leaves with nothing stands where it says alone, and a member
 * it gives a name is that name's alone.
 */
function pairsBy(scene: Scene, held: Held): readonly (readonly [How, readonly Pair[]])[] {
  const supposed = held.supposed?.laid ?? [];
  const derived = held.supposed?.derived ?? [];
  const names = new Set([...supposed, ...derived].map(([name]) => name));
  const stranded = held.supposed?.breaks?.stranded ?? null;
  if (stranded !== null) names.add(stranded);
  const members = new Set([...supposed, ...derived].map(([, member]) => member));
  const filled = [...held.filled].filter(
    ([name, member]) => !names.has(name) && !members.has(member),
  );
  const standing = new Set(held.assuming.names ?? []);
  const how = (name: string): How => {
    if (!standing.has(name)) return "filled";
    return name === scene.assume ? "assumed" : "after";
  };
  const made = (by: How): readonly Pair[] => filled.filter(([name]) => how(name) === by);
  return [
    ["given", [...scene.given]],
    ["supposed", supposed],
    ["derived", derived],
    ["assumed", made("assumed")],
    ["after", made("after")],
    ["filled", made("filled")],
  ];
}

/**
 * What a slot shows: the member the scene gives it, else the one a supposition lays there or that
 * follows from it, else the one a fill put there; undefined where it is empty.
 */
export function slotHolds(
  scene: Scene,
  held: Held,
  slot: Pick<LaidSlot, "of" | "group">,
): { readonly member: string; readonly how: How } | undefined {
  for (const [how, pairs] of pairsBy(scene, held)) {
    const member = heldBy(slot.group, slot.of, pairs);
    if (member !== undefined) return { member, how };
  }
  return undefined;
}

/** What a state lays over the panel, back to front. */
export interface StateLaid {
  readonly figures: readonly Drawn[];
  readonly stamps: readonly Stamp[];
  readonly written: readonly Written[];
}

/**
 * What a state lays: in each slot the member a fill put there, or a supposition's, faded; in the
 * table a faded tick in the cell of each pair supposed or derived; and the bar's line, in the
 * text language, where the supposition leaves a name with nothing; or a case of the tellers
 * supposed, faded, and what the bar says of it. A name that stands on the learner's own supposition
 * lies on a tint, a place it was taken back from has it crossed under its slot, and the button has
 * the words of what a tap on it does. A pair the scene gives is the layout's. A slot the tutor's showing writes in, by its member, is left to the showing.
 */
export function stateLaid(
  scene: Scene,
  held: Held,
  l: Layout,
  lang: Language,
  covered: ReadonlySet<string> = new Set(),
): StateLaid {
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const written: Written[] = [];
  if (scene.truth !== null && held.tried !== null) {
    const laid = truthLaid(scene.truth, l, supposedShown(held.tried), "supposed");
    const text = triedSaid(scene.truth, held.tried, lang);
    const look = held.tried.breaks === null ? "bar-held" : "bar-said";
    return { ...laid, written: l.bar === null ? [] : [{ look, ...l.bar, text }] };
  }
  for (const slot of l.slots) {
    const holds = slotHolds(scene, held, slot);
    if (holds === undefined || holds.how === "given" || covered.has(slot.of)) continue;
    if (holds.how === "assumed" || holds.how === "after") {
      const { x, y, width, height } = slot.box;
      figures.push(rect(`slot ${LOOKS[holds.how]}`, x, y, width, height, SLOT_CORNER));
    }
    const laid = inSlot(scene, l.device, slot.box, holds.member, LOOKS[holds.how]);
    stamps.push(...laid.stamps);
    written.push(...laid.written);
  }
  for (const how of ["supposed", "derived"] as const) {
    const pairs = (how === "supposed" ? held.supposed?.laid : held.supposed?.derived) ?? [];
    for (const [name, thing] of pairs) {
      const cell = l.table?.cells.find((c) => c.name === name && c.thing === thing);
      if (cell !== undefined) figures.push(tick(`tick ${LOOKS[how]}`, cell.box));
    }
  }
  const breaks = held.supposed?.breaks ?? null;
  if (breaks !== null && breaks.stranded !== null && l.bar !== null) {
    const text = strandedSaid(scene, memberWords(scene, breaks.stranded, lang), lang);
    const bar = scene.second.length === 0 ? l.bar : underTable(scene, l, l.bar, text, breaks);
    written.push({ look: "bar-said", ...bar, text });
  }
  const assuming = assumingLaid(scene, held, l, lang);
  figures.push(...assuming.figures);
  written.push(...assuming.written);
  return { figures, stamps, written };
}

/** The least room each side of the button's words. */
const BUTTON_SIDE = 6;

/** The names crossed under the slots, each struck through, and the button of the supposition. */
function assumingLaid(
  scene: Scene,
  held: Held,
  l: Layout,
  lang: Language,
): Pick<StateLaid, "figures" | "written"> {
  const figures: Drawn[] = [];
  const written: Written[] = [];
  const name = assumedName(scene);
  const { names, crossed } = held.assuming;
  for (const { id, box } of l.crossed) {
    if (!crossed.includes(id)) continue;
    const size = nameSize(name, box.width, box.height - 5);
    const wide = Math.min(box.width, wordsWidth(name, size) + 4);
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 + 1 };
    written.push({ look: "crossed-name", at, size, text: name, room: box.width });
    const [left, right] = [at.x - wide / 2, at.x + wide / 2].map((x) => Math.round(x * 10) / 10);
    figures.push(path("crossed-line", `M${left} ${at.y} L${right} ${at.y}`));
  }
  if (l.button !== null) {
    const { x, y, width, height } = l.button.box;
    figures.push(rect("button", x, y, width, height, height / 2));
    const text = assumeWords(scene, names !== null, lang);
    const room = width - 2 * BUTTON_SIDE;
    const at = { x: x + width / 2, y: y + height / 2 };
    written.push({ look: "button-face", at, size: l.button.size, text, room });
  }
  return { figures, written };
}

/**
 * Where the bar's line stands on several lists: in the middle of the table in which the name has
 * nothing, as near as the panel's sides let the words stand, with the room it has there.
 */
function underTable(
  scene: Scene,
  l: Layout,
  bar: Bar,
  text: string,
  breaks: NonNullable<Supposition["breaks"]>,
): Bar {
  const list = listsOf(scene).find((things) => things.some((t) => t.id === breaks.rings[0]?.[1]));
  const columns = (l.table?.columns ?? []).filter((c) => list?.some((t) => t.id === c.id));
  const [first, last] = [columns[0]?.box, columns.at(-1)?.box];
  if (first === undefined || last === undefined) return bar;
  const half = Math.min(bar.room, wordsWidth(text, bar.size)) / 2;
  const side = (l.width - bar.room) / 2;
  const middle = (first.x + last.x + last.width) / 2;
  const x = Math.min(l.width - side - half, Math.max(side + half, middle));
  return { ...bar, at: { x, y: bar.at.y }, room: 2 * Math.min(x - side, l.width - side - x) };
}

/**
 * The parts a ring round a pair of a name with a member of what lies on: the place on a row, the
 * cell in a table, and the pair's slot where the panel lays neither.
 */
export function pairParts(
  scene: Scene,
  l: Layout,
  [name, member]: readonly [name: string, member: string],
): readonly string[] {
  if (scene.row !== null || l.table !== null) {
    return [
      ...(scene.row === null ? [] : [member]),
      ...(l.table === null ? [] : [cellId(name, member)]),
    ];
  }
  const of = scene.fill === "what" ? member : name;
  return l.slots.some((slot) => slot.of === of) ? [slotPart(of)] : [];
}

/** The parts the first clue a supposition breaks rings, each once, or what a case of the tellers breaks. */
export function ringed(scene: Scene, held: Held, l: Layout): readonly string[] {
  const breaks = held.tried?.breaks ?? null;
  if (breaks !== null) return [breakPart(breaks)].filter((part) => part !== null);
  const rings = held.supposed?.breaks?.rings ?? [];
  return [...new Set(rings.flatMap((pair) => pairParts(scene, l, pair)))];
}

/**
 * The marks a state lays on the panel, the last over the others: each part the supposition's
 * broken clue rings, and the item among the options chosen.
 */
export function stateMarks(scene: Scene, held: Held, l: Layout): readonly Mark[] {
  return [
    ...ringed(scene, held, l).map((id) => ({ id, kind: "break" })),
    ...(held.chosen === null ? [] : [{ id: boxPart(held.chosen), kind: "chosen" }]),
  ];
}

/**
 * Every part in its layout's order, with its label and what it shows of the state: a slot, and on
 * a row its place, the member it holds and how — given, supposed, following from the supposition
 * —, put there on the learner's own or as it, or that it is empty, and the name crossed under it; the
 * button of that supposition in the words of what a tap on it does; a cell of the table the pair it holds; a part the supposition's broken
 * clue rings that it breaks it; an item of the box that it is chosen; every other part nothing.
 */
export function shownParts(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
): readonly StagePart[] {
  const held = heldOf(scene, state);
  const w = said(lang);
  const hows: Readonly<Record<How, string>> = {
    given: w.given,
    supposed: w.supposed,
    derived: w.follows,
    filled: "",
    assumed: w.supposed,
    after: w.after,
  };
  const looks = new Map<string, string>();
  for (const slot of l.slots) {
    const holds = slotHolds(scene, held, slot);
    const look =
      holds === undefined
        ? w.empty
        : [memberWords(scene, holds.member, lang), hows[holds.how]].filter(Boolean).join(", ");
    const gone = held.assuming.crossed.includes(slot.of) ? [w.crossed(assumedName(scene))] : [];
    const shown = [look, ...gone].join(", ");
    if (l.fills) looks.set(slotPart(slot.of), shown);
    if (scene.row !== null) looks.set(slot.of, shown);
  }
  for (const [how, pairs] of pairsBy(scene, held)) {
    if (how === "filled" || how === "assumed" || how === "after") continue;
    for (const [name, thing] of pairs) looks.set(cellId(name, thing), hows[how]);
  }
  if (held.tried !== null) {
    const { case: tried, truths } = held.tried;
    if (tried.is === "in") looks.set(tellerPart(tried.teller), `${w.prize}, ${w.supposed}`);
    looks.set(headPart(tried.id), w.supposed);
    const sentences = scene.truth === null ? [] : sentencesOf(scene.truth);
    sentences.forEach(({ key }, i) => {
      const is = truths[i];
      if (typeof is !== "boolean") return;
      const look = `${is ? w.true : w.false}, ${w.supposed}`;
      looks.set(saysPart(key), look);
      looks.set(cellId(tried.id, key), look);
    });
  }
  for (const part of ringed(scene, held, l)) {
    looks.set(part, [looks.get(part), w.breaks].filter(Boolean).join(", "));
  }
  if (held.chosen !== null) looks.set(boxPart(held.chosen), w.chosen);
  const stands = held.assuming.names !== null;
  return panelParts(scene, l, lang).map((p) => ({
    ...p,
    label: p.id === ASSUME_PART ? assumeWords(scene, stands, lang) : p.label,
    look: looks.get(p.id) ?? "",
  }));
}

/**
 * The parts a move acts on, as a tap makes it: the slot it fills and the item of the box put
 * there, the item it chooses, the button of the learner's own supposition with the slot the name is
 * supposed in, or that button alone where it is taken back; of a picture of its own, the part its module
 * names. Any other supposition is a fork's option, no tap's, and marks no part.
 */
export function tapped(stage: { readonly move: Move }): readonly string[] {
  const move: unknown = stage.move;
  if (!isObject(move)) return [];
  const picture = aloneMoveParts(stage.move);
  if (picture.length > 0) return picture;
  const { fill, choose, assume, drop } = move;
  if (isObject(assume) && typeof assume.at === "string") return [ASSUME_PART, slotPart(assume.at)];
  if (drop !== undefined) return [ASSUME_PART];
  if (isObject(fill) && typeof fill.at === "string" && typeof fill.thing === "string") {
    return [slotPart(fill.at), boxPart(fill.thing)];
  }
  return typeof choose === "string" ? [boxPart(choose)] : [];
}

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the state's — the
 * parts a supposition's broken clue rings, the item chosen —, the slot chosen, by its member, or the button, by its part; a
 * lesson's parts, its next tap where the step shows the best path, the tutor's highlights and the
 * keys' cursor.
 */
export function panelMarks(
  scene: Scene,
  held: Held,
  l: Layout,
  slot: string | null,
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return [
    ...stateMarks(scene, held, l),
    ...(slot === null
      ? []
      : [{ id: slot === ASSUME_PART ? slot : slotPart(slot), kind: "picked" }]),
    ...allMarks(tapped, lesson, undefined, highlights, cursor),
  ];
}

/**
 * How far out of its part's box a mark is drawn, by what it says: what the part holds of the state,
 * of the learner's choice or of the solver's answer — the item chosen, the slot chosen, a
 * supposition's ring, the answer's item framed, a pair of the other match ringed —, the keys'
 * cursor, and what points at the part — a lesson's mark, its next tap, the tutor's highlight.
 */
interface Distances {
  readonly held: number;
  readonly cursor: number;
  readonly pointed: number;
}

/**
 * No part has room round it — a slot stands 2 CSS px under its tag and 8 from the next slot of a
 * row, an item among the options and a part of the table share their edges —, so no mark lies more than
 * 2 out: what points at a part runs just round it, what it holds lies on a slot's frame, or the button's, and within
 * any other part, two neighbours ringed apart, and the cursor lies between the two, a stroke clear
 * of each. The marks that point share their line and are told apart by their dashes.
 */
const SLOT: Distances = { held: 0, cursor: -3, pointed: 2 };
const ITEM: Distances = { held: -3, cursor: 0, pointed: 2 };
const OTHER: Distances = { held: -2, cursor: 0, pointed: 2 };

const HELD: ReadonlySet<string> = new Set(["chosen", "picked", "break", "answer", "other"]);

function distance(id: string, kind: string): number {
  const slot = id === ASSUME_PART || id.startsWith(slotPart(""));
  const of = slot ? SLOT : id.startsWith(boxPart("")) ? ITEM : OTHER;
  if (HELD.has(kind)) return of.held;
  return kind === "cursor" ? of.cursor : of.pointed;
}

/** The stretches of each row that runs through tables in bands, by its part: a mark rings each. */
export const rowPieces = (l: Layout): ReadonlyMap<string, readonly Box[]> =>
  new Map((l.table?.rows ?? []).flatMap((r) => (r.pieces ? [[rowId(r.id), r.pieces]] : [])));

/** The rectangle a mark is drawn on, round its part's box or within it, with its corners' radius. */
export function markBox(id: string, box: Box, kind: string): Box & { readonly r: number } {
  const out = distance(id, kind);
  return {
    x: box.x - out,
    y: box.y - out,
    width: box.width + 2 * out,
    height: box.height + 2 * out,
    r: id === ASSUME_PART ? box.height / 2 + out : Math.max(2, 6 + out),
  };
}
