// What the panel of logic shows of the state beside what the scene lays, worked out with no DOM:
// the member a fill put in a slot; a fork's supposition — the pairs supposed and those the core of
// constraints derives from them, faded, each in its slot and as a tick in its cell of the table,
// in place of what a fill put there —; the bar's line where the supposition leaves a name with
// nothing; every part with its label and what it shows of the state; and the marks the state lays
// — the places or the cells of the first clue a supposition breaks, ringed, and the item of Pip's
// box chosen. The layout reads no state, so all of it lies over the panel and no part moves.
import { cellId } from "../../kinds/cards/parts.js";
import { chosenOf, pairsIn, type Scene, type State } from "../../kinds/logic/kind.js";
import { boxPart } from "../../kinds/logic/scene.js";
import { type Supposition, supposedOf, supposition } from "../../kinds/logic/suppose.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import {
  heldBy,
  inSlot,
  type LaidSlot,
  type Layout,
  panelParts,
  slotPart,
  type Written,
} from "./layout.js";
import { tick } from "./picture.js";
import { type Language, memberWords, said, strandedSaid } from "./text.js";

/** What a state shows on the panel: the pairs fill made, the item chosen, and a supposition. */
export interface Held {
  /** The pairs fill made, by the name's ID to the thing's or the place's. */
  readonly filled: ReadonlyMap<string, string>;
  readonly chosen: string | null;
  /** What the pairs supposed give, or null where the state supposes none. */
  readonly supposed: Supposition | null;
}

/** What a state of a scene holds. */
export function heldOf(scene: Scene, state: State): Held {
  const pairs = supposedOf(scene, state);
  return {
    filled: pairsIn(scene, state),
    chosen: chosenOf(scene, state),
    supposed: pairs === null ? null : supposition(scene, pairs),
  };
}

/** How a member comes to stand in a slot or a cell. */
export type How = "given" | "supposed" | "derived" | "filled";

/** The class of the look of a member laid each way: a supposition's faded, what follows from it too. */
const LOOKS: Readonly<Record<How, string>> = {
  given: "given",
  supposed: "supposed",
  derived: "supposed derived",
  filled: "filled",
};

/**
 * The pairs of a name with a member each way, the first that holds a slot showing there. A fill's
 * pair stays beside a supposition, which a later fill does not end, but for one the supposition
 * speaks against: a name it places or leaves with nothing stands where it says alone, and a member
 * it gives a name is that name's alone.
 */
function pairsBy(
  scene: Scene,
  held: Held,
): readonly (readonly [How, ReadonlyMap<string, string>])[] {
  const supposed = new Map(held.supposed?.laid ?? []);
  const derived = new Map(held.supposed?.derived ?? []);
  const names = new Set([...supposed.keys(), ...derived.keys()]);
  const stranded = held.supposed?.breaks?.stranded ?? null;
  if (stranded !== null) names.add(stranded);
  const members = new Set([...supposed.values(), ...derived.values()]);
  const filled = [...held.filled].filter(
    ([name, member]) => !names.has(name) && !members.has(member),
  );
  return [
    ["given", scene.given],
    ["supposed", supposed],
    ["derived", derived],
    ["filled", new Map(filled)],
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
 * interface language, where the supposition leaves a name with nothing. A pair the scene gives is
 * the layout's.
 */
export function stateLaid(scene: Scene, held: Held, l: Layout, lang: Language): StateLaid {
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const written: Written[] = [];
  for (const slot of l.slots) {
    const holds = slotHolds(scene, held, slot);
    if (holds === undefined || holds.how === "given") continue;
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
  const stranded = held.supposed?.breaks?.stranded ?? null;
  if (stranded !== null && l.bar !== null) {
    written.push({
      look: "bar-said",
      ...l.bar,
      text: strandedSaid(scene, memberWords(scene, stranded, lang), lang),
    });
  }
  return { figures, stamps, written };
}

/**
 * The parts the first clue a supposition breaks rings, each once: the place on a row, the cell in
 * a table, and the slot where the panel lays neither.
 */
export function ringed(scene: Scene, held: Held, l: Layout): readonly string[] {
  const parts = (held.supposed?.breaks?.rings ?? []).flatMap(([name, member]) => {
    if (scene.row !== null || l.table !== null) {
      return [
        ...(scene.row === null ? [] : [member]),
        ...(l.table === null ? [] : [cellId(name, member)]),
      ];
    }
    const of = scene.fill === "what" ? member : name;
    return l.slots.some((slot) => slot.of === of) ? [slotPart(of)] : [];
  });
  return [...new Set(parts)];
}

/**
 * The marks a state lays on the panel, the last over the others: each part the supposition's
 * broken clue rings, and the item of Pip's box chosen.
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
 * —, or that it is empty; a cell of the table the pair it holds; a part the supposition's broken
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
  };
  const looks = new Map<string, string>();
  for (const slot of l.slots) {
    const holds = slotHolds(scene, held, slot);
    const look =
      holds === undefined
        ? w.empty
        : [memberWords(scene, holds.member, lang), hows[holds.how]].filter(Boolean).join(", ");
    if (l.fills) looks.set(slotPart(slot.of), look);
    if (scene.row !== null) looks.set(slot.of, look);
  }
  for (const [how, pairs] of pairsBy(scene, held)) {
    if (how === "filled") continue;
    for (const [name, thing] of pairs) looks.set(cellId(name, thing), hows[how]);
  }
  for (const part of ringed(scene, held, l)) {
    looks.set(part, [looks.get(part), w.breaks].filter(Boolean).join(", "));
  }
  if (held.chosen !== null) looks.set(boxPart(held.chosen), w.chosen);
  return panelParts(scene, l, lang).map((p) => ({ ...p, look: looks.get(p.id) ?? "" }));
}
