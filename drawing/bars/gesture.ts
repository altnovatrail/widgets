// What the learner's touch and keys mean on the panel of bars, with no DOM: a touch that starts and
// ends on the same target is a tap there. A button «+» under a group puts one thing of its kind
// there, `add`; «+2» under a fence grows one of its heads, and a tap on a head that has grown, any
// of them, takes the last one's legs back, `grow`; an option chooses it, and the
// one chosen again lets it go, `choose`. In rows a thing moves by two taps: a tap on a thing of a
// row things may leave chooses it — no move —, a tap on another thing of its row chooses that one
// and on itself lets it go; while it is chosen, a tap anywhere on a row a way leads to from its own
// moves one thing of its kind there, `move`; on a row no way leads to, the panel says so and lets
// the thing go. Where the rows pair, a tap on a thing of either row
// chooses it the same way, and a tap on a thing of the other row joins the two, or parts them where
// they are a pair, `pair`. Where nothing moves, a tap on a thing added — of a row, in the added
// tint, or past what the scene gives its group in the mode of parts — takes the last added of its
// kind back, `take`. Where the rows are ages, «+1» passes a year and «−1» goes one back, `year`, a
// thing more or fewer in every row. Where a box is packed, the button beside takes the last box
// back, as the learner's undo; where the scene deals or packs, its options take no tap. A group's
// holder, a plain head, a cell, a gap and the bar take no tap: they are the pen's, and so are the things
// none leaves, pairs or takes back. The arrows move a cursor along the targets — the things or the
// rows top down, the buttons, then the options —, and Enter or Space taps there. What the panel
// says after a tap is what the groups it changed now hold and how far the bar is filled, the two
// things it joined or parted, or the thing or the option as it stands, or, where the rules refuse
// the move, why.

import { yearsRange } from "../../kinds/bars/counts.js";
import { choosing, type Move } from "../../kinds/bars/kind.js";
import { DEAL_PART, PACK_PART, YEAR_BACK_PART, YEAR_PART } from "../../kinds/bars/parts.js";
import { headsGroup, maxYears, packOf, type Scene, showsCards } from "../../kinds/bars/scene.js";
import type { Box } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import {
  addPart,
  type ButtonMove,
  goesBack,
  growPart,
  type LaidThing,
  type Layout,
  optionPart,
} from "./layout.js";
import {
  groupName,
  heldSaid,
  type Language,
  mostSaid,
  mostYearsSaid,
  packedSaid,
  pairSaid,
  refusal,
  shortSaid,
  timeSaid,
} from "./text.js";

/**
 * What a tap lands on: its part, its box, and the move it plays — or, a thing of a row things may
 * leave, the thing it chooses to move, or lets go where it is the one chosen, which is no move.
 */
export interface Target {
  readonly id: string;
  readonly box: Box;
  readonly move?: Move;
  readonly pick?: string;
  /** Whether it takes the learner's last box back, which is an undo and no move. */
  readonly undo?: true;
  /** More boxes a tap on it lands in: a row's lines past its first, in bands. */
  readonly more?: readonly Box[];
}

/** Whether things may leave a group's row: a way of move leads from it. */
const leaves = (scene: Scene, group: string): boolean =>
  scene.ways.some((way) => way.from === group);

/**
 * A thing of a row as a target where the rows pair: while a thing of the other row is chosen, a tap
 * on it joins the two, or parts them; else it chooses it.
 */
function pairTarget(t: LaidThing, chosen: LaidThing | undefined): Target {
  const part = t.standing.part;
  if (chosen === undefined || chosen.standing.group === t.standing.group) {
    return { id: part, box: t.box, pick: part };
  }
  return { id: part, box: t.box, move: { pair: { things: [chosen.standing.part, part] } } };
}

/**
 * The targets of the rows, or of the groups in the mode of parts, top down: where the rows pair,
 * every thing of both, but those a fence hides; where things are added and none moves, each thing
 * added, a tap taking the last added of its kind back; where heads grow, each head grown, a tap
 * taking the last one's legs back; while a thing is chosen to move, each row a
 * other row as a whole, a tap there moving one thing of its kind where a way leads to it, and
 * refused where none does; and the things of its own row, or of every row things may leave while
 * none is chosen, but those a fence hides, a tap choosing one.
 */
function rowTargets(l: Layout, scene: Scene, picked: string | null): Target[] {
  const chosen = l.things.find((t) => t.standing.part === picked);
  const from = chosen?.standing.group;
  return l.groups.flatMap((g): Target[] => {
    const id = g.group.id;
    const own = l.things.filter((t) => t.standing.group === id && !t.standing.hidden);
    if (scene.pair) return own.map((t) => pairTarget(t, chosen));
    if (g.group.heads !== null) {
      return own
        .filter((t) => goesBack(l, t) !== null)
        .map((t) => ({ id: t.standing.part, box: t.box, move: { grow: { in: id, count: -1 } } }));
    }
    if (scene.ways.length === 0) {
      return own
        .filter(
          (t) =>
            t.came === "added" &&
            scene.adds.some((add) => add.to === id && add.thing === t.standing.thing),
        )
        .map((t) => ({
          id: t.standing.part,
          box: t.box,
          move: { take: { from: id, thing: t.standing.thing, count: 1 } },
        }));
    }
    if (chosen !== undefined && from !== id) {
      const thing = chosen.standing.thing;
      // A pack of ten chosen moves its ten at a tap.
      const count = chosen.standing.ten ? packOf : 1;
      const move = { move: { from: from as string, to: id, count, thing } };
      return [{ id, box: g.box, move, more: g.lines }];
    }
    if (!leaves(scene, id)) return [];
    return own.map((t) => ({ id: t.standing.part, box: t.box, pick: t.standing.part }));
  });
}

/** Whether a tap was refused because no way leads to its row from the thing's chosen. */
export const noWay = (target: Target, refused: string | undefined): boolean =>
  refused === "not-in-scene" && target.move !== undefined && "move" in target.move;

/** The move a tap on a button plays: one thing, one head, one round, one box or one year. */
function buttonMove(move: Exclude<ButtonMove, { readonly undo: true }>): Move {
  if ("add" in move) return { add: { to: move.add.to, thing: move.add.thing, count: 1 } };
  if ("grow" in move) return { grow: { in: move.grow.in, count: 1 } };
  if ("year" in move) return move;
  return "deal" in move ? { deal: { count: 1 } } : { pack: { count: 1 } };
}

/**
 * What a tap may land on, in the keys' order: in rows by group where the scene moves things, the
 * things and the rows the thing chosen may go to, top down; each button the scene plays, group by
 * group; then the options, where a tap chooses one. One thing or one head at a tap.
 */
export function targets(l: Layout, scene: Scene, picked: string | null = null): readonly Target[] {
  return [
    ...rowTargets(l, scene, picked),
    ...l.groups.flatMap((g) =>
      g.buttons.map(
        (b): Target => ({
          id: b.id,
          box: b.box,
          ...("undo" in b.move ? { undo: true } : { move: buttonMove(b.move) }),
        }),
      ),
    ),
    ...(choosing(scene) ? l.options : []).map(
      (o): Target => ({
        id: optionPart(o.option.id),
        box: o.box,
        move: { choose: o.option.id },
      }),
    ),
  ];
}

/**
 * The parts a move's taps land on, by their IDs, which a lesson's next tap marks: the button that
 * adds the thing, grows the heads, deals, packs, passes a year or goes one back, the option chosen,
 * the two rows a thing moves between, the two things paired, or the group a thing added is taken
 * back from or a head goes back in, whose last thing is no part the move names.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("choose" in move) return [optionPart(move.choose)];
  if ("add" in move) return [addPart(move.add.to, move.add.thing)];
  if ("grow" in move) {
    return [move.grow.count > 0 ? growPart(move.grow.in) : move.grow.in];
  }
  if ("take" in move) return [move.take.from];
  if ("pair" in move) return [...move.pair.things];
  if ("deal" in move) return [DEAL_PART];
  if ("pack" in move) return [PACK_PART];
  if ("year" in move) return [move.year.count > 0 ? YEAR_PART : YEAR_BACK_PART];
  return [move.move.from, move.move.to];
}

/** The refusal of a head's move, by its short code, in the words of cards where the heads are cards. */
function ofCards(scene: Scene, reason: string): string {
  const group = headsGroup(scene.groups);
  if (group === undefined || !showsCards(group)) return reason;
  if (reason === "no-heads") return "no-cards";
  return reason === "none-grown" ? "no-cards-grown" : reason;
}

/** What a group holds, its things or its heads grown, but those a fence hides. */
function heldIn(
  l: Layout,
  group: Scene["groups"][number],
  grown: boolean,
  lang: Language,
  bar: { readonly filled: number; readonly whole: number } | null,
): string {
  // What a fence hides is the statement's unknown: it is not counted aloud.
  const things = l.things.filter((t) => t.standing.group === group.id && !t.standing.hidden);
  const count = grown
    ? things.filter((t) => t.standing.thing === group.heads?.grown).length
    : things.reduce((n, t) => n + (t.standing.ten ? packOf : 1), 0);
  return heldSaid(groupName(group, lang), { grown, count }, bar, lang);
}

/**
 * Why no box is packed: the things left are fewer than a box holds, in their number, or none is.
 */
function unpackedSaid(scene: Scene, l: Layout, refused: string, lang: Language): string | null {
  const { pack } = scene;
  if (pack === null || refused !== "short") return null;
  const things = l.things.filter((t) => t.standing.group === pack.group).length;
  return shortSaid(things - (l.boxes.at(-1)?.sum ?? 0), pack.size, lang);
}

/**
 * The most things an add's pair puts where the group already holds as many added past what the
 * scene gives it, so that its refusal is that most and not the panel's limit; else null.
 */
function mostOf(
  scene: Scene,
  l: Layout,
  add: { readonly to: string; readonly thing: string },
): number | null {
  const most = scene.adds.find((one) => one.to === add.to && one.thing === add.thing)?.most ?? null;
  const added = l.things.filter(
    (t) => t.standing.group === add.to && t.standing.thing === add.thing && t.came === "added",
  ).length;
  return most !== null && added >= most ? most : null;
}

/**
 * What the panel says after a tap, on the layout of the state it played to: why, where the rules
 * refused its move — a button that has put the most its scene lets it, or passed the most years,
 * saying that most, a row no way leads to saying so —; after a
 * choice, or a thing chosen to move or let go, the part as it stands; after a thing added or taken
 * back or a head grown, what the group holds — its things, or its heads grown — and how far the bar
 * is filled where the scene fills it; after a thing moved, what the row it left and the row it
 * joined hold; after a round dealt, what each holder holds; after a year, the time it is and what
 * every row holds; after a box packed or taken back, the boxes packed and the things in them; after
 * a pair, the two things it joined or parted.
 */
export function tapSaid(
  target: Target,
  scene: Scene,
  l: Layout,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
): string {
  const { move } = target;
  if (refused !== undefined) {
    if (noWay(target, refused)) return refusal("no-way", lang);
    const most =
      refused === "too-many" && move !== undefined && "add" in move
        ? mostOf(scene, l, move.add)
        : null;
    // A year past the most the button goes to, not past what the rows hold.
    if (refused === "too-many" && move !== undefined && "year" in move) {
      if (move.year.count < 0) return mostYearsSaid(-maxYears, lang);
      const years = scene.year?.most ?? maxYears;
      if (yearsRange(scene).on === years) return mostYearsSaid(years, lang);
    }
    if (most !== null) return mostSaid(most, lang);
    return unpackedSaid(scene, l, refused, lang) ?? refusal(ofCards(scene, refused), lang);
  }
  if (target.undo === true || (move !== undefined && "pack" in move)) {
    return packedSaid(l.boxes.length, l.boxes.at(-1)?.sum ?? 0, lang);
  }
  if (move === undefined || "choose" in move) {
    return cursorSaid(parts.find((part) => part.id === target.id));
  }
  if ("pair" in move) {
    const [x, y] = move.pair.things;
    const [a, b] = [x, y].map((id) => l.things.find((t) => t.standing.part === id));
    const joined = l.pairs.some((p) => p.includes(x) && p.includes(y));
    return a === undefined || b === undefined ? "" : pairSaid(a, b, joined, lang);
  }
  if ("year" in move) {
    const time = timeSaid(l.time?.years ?? 0, lang);
    const held = scene.groups.map((g) => heldIn(l, g, false, lang, null));
    return [`${time.charAt(0).toUpperCase()}${time.slice(1)}.`, ...held].join(" ");
  }
  const ids =
    "move" in move
      ? [move.move.from, move.move.to]
      : "deal" in move
        ? (scene.deal?.to ?? [])
        : ["add" in move ? move.add.to : "take" in move ? move.take.from : move.grow.in];
  const groups = scene.groups.filter((g) => ids.includes(g.id));
  if (groups.length === 0) return "";
  const bar =
    scene.fill && l.bar !== null
      ? {
          filled: Math.max(0, ...l.things.map((t) => t.standing.cells?.[1] ?? 0)),
          whole: l.bar.whole,
        }
      : null;
  return groups.map((g) => heldIn(l, g, "grow" in move, lang, bar)).join(" ");
}

/**
 * The words a refused tap on a scene may bring to the line under the panel, by what the scene plays,
 * whatever the state: a number in them the largest it may be.
 */
export function refusalWords(scene: Scene, lang: Language): readonly string[] {
  const { adds, pack, year } = scene;
  const most = Math.max(0, ...adds.map((add) => add.most ?? 0));
  const reasons = [
    ...(adds.length > 0 ? ["too-many", "none-added"] : []),
    ...(scene.grow ? ["no-heads", "none-grown"] : []),
    ...(scene.pair ? ["same-row", "crossing", "place"] : []),
    ...(scene.ways.length > 0 ? ["no-way", "too-many", "none-left"] : []),
    ...(scene.deal !== null ? ["none-left"] : []),
    ...(pack !== null ? ["none-left", "empty", "no-undo"] : []),
    ...(year !== null ? ["too-many", "not-born"] : []),
  ];
  if (reasons.length === 0) return [];
  return [
    ...[...new Set(reasons), "not-a-move"].map((reason) => refusal(ofCards(scene, reason), lang)),
    ...(most > 0 ? [mostSaid(most, lang)] : []),
    ...(pack !== null ? [shortSaid(pack.size - 1, pack.size, lang)] : []),
    ...(year !== null
      ? [mostYearsSaid(year.most ?? maxYears, lang), mostYearsSaid(-maxYears, lang)]
      : []),
  ];
}
