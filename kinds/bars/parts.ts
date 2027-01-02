// The parts of a scene of bars, each with its ID, which the widget's parts carry and a handle, a
// mark and a lesson's step name. In the mode of parts: each group, "yard"; each thing of a group by
// its place from 1, "yard-1", up to the most the group may hold in the scene, an add's most
// counted; the bar of the whole, "whole", its cells, "3", and the gaps between neighbouring cells,
// "4-5"; each button the scene plays, "add-fence-duck" or "grow-fence"; and each option,
// "option-5". In the mode of rows: each row, a group's by its ID, or in rows by kind a kind's by
// its ID beside each group; the things by place, counting what the scene's ways of move, add, deal
// or year may bring a group — of a kind in packs of ten its packs, "basket-p1", then its ones —;
// the boxes pack fills, "packed-1"; the buttons, "deal", "pack" and "undo", "year" and "year-back"
// among them; the options. They follow the scene alone, never the layout, so a part keeps its ID on
// an iPad and on a phone. A place a thing has left keeps the thing's ID, "ann-14", so that a mark
// put on the thing stands on its place. The cells past the bar's end and the lines of pairs come
// with the state and are the panel's alone. A lesson's step may hide an option, by its ID, every
// option once each is named, the button of deal or of pack, "undo" with it, and the button that
// grows a fence's heads or passes a year, "year-back" with it; nothing else of the kind hides. The
// parts of a scene of strips are stripsParts.ts's, those of one of points pointsParts.ts's, of a
// ratio ratioParts.ts's, of percents percentParts.ts's, of two plans plansParts.ts's, of a job
// jobParts.ts's, of pieces that double doublingParts.ts's, of a point moved tenfoldParts.ts's, of the
// least there can be leastParts.ts's, of a store that is refilled storeParts.ts's.
import { hiddenSection } from "../hidden.js";
import { kindsOf, mostRounds, yearsRange } from "./counts.js";
import { type DoublingPart, doublingParts } from "./doublingParts.js";
import { type JobPart, jobParts } from "./jobParts.js";
import type { Scene } from "./kind.js";
import { type LeastPart, leastParts } from "./leastParts.js";
import {
  type AnyScene,
  isDoubling,
  isJob,
  isLeast,
  isPercent,
  isPlans,
  isPoints,
  isRatio,
  isStore,
  isStrips,
  isTenfold,
} from "./modes.js";
import { type PercentPart, percentParts } from "./percentParts.js";
import { type PlansPart, plansParts } from "./plansParts.js";
import { type PointsPart, pointsParts } from "./pointsParts.js";
import { type RatioPart, ratioParts } from "./ratioParts.js";
import { type Group, maxHeld, maxItems, packOf, packPart, thingPart } from "./scene.js";
import { type StorePart, storeParts } from "./storeParts.js";
import { type StripsPart, stripsParts } from "./stripsParts.js";
import { type TenfoldPart, tenfoldParts } from "./tenfoldParts.js";

export type Part =
  | { readonly id: string; readonly of: "group"; readonly group: string }
  | { readonly id: string; readonly of: "row"; readonly group: string }
  | { readonly id: string; readonly of: "row"; readonly thing: string }
  | { readonly id: string; readonly of: "thing"; readonly group: string; readonly place: number }
  | { readonly id: string; readonly of: "pack"; readonly group: string; readonly place: number }
  | { readonly id: string; readonly of: "box"; readonly n: number }
  | { readonly id: string; readonly of: "bar" }
  | { readonly id: string; readonly of: "cell"; readonly n: number }
  | { readonly id: string; readonly of: "gap"; readonly cells: readonly [number, number] }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** A part of a scene of any mode. */
export type AnyPart =
  | Part
  | StripsPart
  | PointsPart
  | RatioPart
  | PercentPart
  | PlansPart
  | JobPart
  | DoublingPart
  | TenfoldPart
  | LeastPart
  | StorePart;

/** The part of the button that puts a thing into a group, and of the one that grows its heads. */
export const addPart = (to: string, thing: string): string => `add-${to}-${thing}`;
export const growPart = (group: string): string => `grow-${group}`;
/** The part of an option, of a cell of the bar by its number, and of the gap after a cell. */
export const optionPart = (id: string): string => `option-${id}`;
export const cellPart = (n: number): string => String(n);
export const gapPart = (from: number): string => `${from}-${from + 1}`;
/** The part of the bar of the whole. */
export const WHOLE_PART = "whole";
/** The parts of the buttons of deal and of pack, and of the n-th box pack fills, from 1. */
export const DEAL_PART = "deal";
export const PACK_PART = "pack";
export const boxPart = (n: number): string => `packed-${n}`;
/** The part of the button beside pack's that takes the last box back. */
export const UNDO_PART = "undo";
/** The parts of the buttons a year passes by, and goes back by. */
export const YEAR_PART = "year";
export const YEAR_BACK_PART = "year-back";

/** The options a lesson's step hides, by their parts: each one named, every one where all are. */
export const hiddenOptions = (
  scene: Pick<AnyScene, "options">,
  hidden: readonly string[],
): ReadonlySet<string> =>
  hiddenSection(
    null,
    (scene.options ?? []).map((o) => optionPart(o.id)),
    hidden,
  ).members;

/** Whether a lesson's step hides the button that passes a year, the one that goes back with it. */
export const hidesYears = (scene: Pick<Scene, "year">, hidden: readonly string[]): boolean =>
  scene.year !== null && hidden.includes(YEAR_PART);

/** Whether a lesson's step hides the button of deal or of pack, the one that undoes with it. */
export const hidesRounds = (
  scene: Pick<Scene, "deal" | "pack">,
  hidden: readonly string[],
): boolean =>
  (scene.deal !== null && hidden.includes(DEAL_PART)) ||
  (scene.pack !== null && hidden.includes(PACK_PART));

/** Whether a lesson's step hides the button that grows the heads of a group. */
export const hidesGrow = (group: string, hidden: readonly string[]): boolean =>
  hidden.includes(growPart(group));

/** How many things a group is given, heads included. */
const givenIn = (group: Group): number =>
  group.items.reduce((n, [, count]) => n + count, group.heads?.count ?? 0);

/** Whether a group holds, or may be brought, a kind in packs of ten, which it then holds alone. */
const packed = (scene: Scene, group: Group): boolean =>
  kindsOf(scene, group).some((id) => scene.things.get(id)?.packs === true);

/**
 * The most things a group may hold in the scene: what it is given or its room, whichever is more;
 * a holder deal gives to, the most rounds it deals; an age, what it is given and the most years on;
 * where add or move may bring it more, what it is given and what the groups a way leads from to it
 * are given, with what add may put into any of them within maxItems things in all, never more than
 * the things the groups that send none to it leave of maxItems, nor, where each pair of add into it
 * names its most, than what it is given and those mosts, nor than maxHeld but for a kind in packs
 * of ten.
 */
export function mostIn(scene: Scene, group: Group): number {
  if (scene.deal?.to.includes(group.id) === true) return Math.max(group.room, mostRounds(scene));
  if (scene.year !== null) return Math.max(group.room, givenIn(group) + yearsRange(scene).on);
  const given = scene.groups.reduce((n, g) => n + givenIn(g), 0);
  const from = new Set(scene.ways.filter((way) => way.to === group.id).map((way) => way.from));
  const feeding = scene.groups.filter((g) => g.id === group.id || from.has(g.id));
  const adding = scene.adds.some((add) => feeding.some((g) => g.id === add.to));
  const fed = feeding.reduce((n, g) => n + givenIn(g), 0) + (adding ? maxItems - given : 0);
  const kept = maxItems - (given - feeding.reduce((n, g) => n + givenIn(g), 0));
  const into = scene.adds.filter((add) => add.to === group.id);
  const capped =
    into.length > 0 && into.every((add) => add.most !== null)
      ? into.reduce((n, add) => n + (add.most ?? 0), givenIn(group))
      : maxItems;
  const held = packed(scene, group) ? maxItems : maxHeld;
  return Math.max(group.room, givenIn(group), Math.min(fed, kept, capped, held));
}

/**
 * Each thing of a group by its place, from 1 to the most it may hold; of a kind in packs of ten,
 * each pack by its place, then the ones, nine at most.
 */
function thingsOf(scene: Scene, group: Group): Part[] {
  const most = mostIn(scene, group);
  const tens = packed(scene, group) ? Math.floor(most / packOf) : 0;
  const ones = tens > 0 ? Math.min(packOf - 1, most) : most;
  return [
    ...Array.from(
      { length: tens },
      (_, i): Part => ({
        id: packPart(group.id, i + 1),
        of: "pack",
        group: group.id,
        place: i + 1,
      }),
    ),
    ...Array.from(
      { length: ones },
      (_, i): Part => ({
        id: thingPart(group.id, i + 1),
        of: "thing",
        group: group.id,
        place: i + 1,
      }),
    ),
  ];
}

/**
 * The buttons the scene plays, group by group: each thing it lets join, and the heads' growing;
 * then deal's, pack's two or the two of year, but those of heads, deal, pack and year a step hides.
 */
function buttonsOf(scene: Scene, hidden: readonly string[]): Part[] {
  const shown = !hidesRounds(scene, hidden);
  const shares: Part[] = [
    ...(scene.deal === null || !shown ? [] : [{ id: DEAL_PART, of: "button" } as const]),
    ...(scene.pack === null || !shown
      ? []
      : [PACK_PART, UNDO_PART].map((id): Part => ({ id, of: "button" }))),
    ...(scene.year === null || hidesYears(scene, hidden)
      ? []
      : [YEAR_BACK_PART, YEAR_PART].map((id): Part => ({ id, of: "button" }))),
  ];
  return scene.groups
    .flatMap((group): Part[] => [
      ...scene.adds
        .filter((add) => add.to === group.id)
        .map((add): Part => ({ id: addPart(add.to, add.thing), of: "button" })),
      ...(scene.grow && group.heads !== null && !hidesGrow(group.id, hidden)
        ? [{ id: growPart(group.id), of: "button" } as const]
        : []),
    ])
    .concat(shares);
}

/** The kinds a row by kind is laid for: those the groups hold or may be given, by their IDs. */
function rowKinds(scene: Scene): string[] {
  const kinds = new Set([
    ...scene.groups.flatMap((group) => group.items.map(([id]) => id)),
    ...scene.adds.map((add) => add.thing),
  ]);
  return [...kinds].sort((a, b) => Number(a > b) - Number(a < b));
}

/**
 * Every part of the scene, in the order the panel reports them: in the mode of parts the groups,
 * their things, the bar, its cells and its gaps, the buttons and the options; in the mode of rows
 * the rows of kinds where the rows are by kind, the groups, which are the rows of groups, their
 * things, the boxes, the buttons and the options but those the step's hidden parts hide. Any other
 * ID hides nothing.
 */
export function parts(scene: Scene, hidden?: readonly string[]): Part[];
export function parts(scene: AnyScene, hidden?: readonly string[]): AnyPart[];
export function parts(scene: AnyScene, hidden: readonly string[] = []): AnyPart[] {
  if (isStrips(scene)) return stripsParts(scene, hidden);
  if (isRatio(scene)) return ratioParts(scene, hidden);
  if (isPercent(scene)) return percentParts(scene, hidden);
  if (isPlans(scene)) return plansParts(scene, hidden);
  if (isJob(scene)) return jobParts(scene, hidden);
  if (isDoubling(scene)) return doublingParts(scene, hidden);
  if (isTenfold(scene)) return tenfoldParts(scene, hidden);
  if (isLeast(scene)) return leastParts(scene, hidden);
  if (isStore(scene)) return storeParts(scene, hidden);
  return isPoints(scene) ? pointsParts(scene, hidden) : thingsParts(scene, hidden);
}

function thingsParts(scene: Scene, hidden: readonly string[]): Part[] {
  const rows = scene.rows !== null;
  const out: Part[] = [];
  if (rows && scene.by === "kind") {
    for (const thing of rowKinds(scene)) out.push({ id: thing, of: "row", thing });
  }
  for (const group of scene.groups) {
    out.push(
      rows && scene.by === "group"
        ? { id: group.id, of: "row", group: group.id }
        : { id: group.id, of: "group", group: group.id },
    );
  }
  for (const group of scene.groups) out.push(...thingsOf(scene, group));
  if (scene.pack !== null) {
    for (let n = 1; n <= mostRounds(scene); n++) out.push({ id: boxPart(n), of: "box", n });
  }
  if (scene.whole !== null) {
    out.push({ id: WHOLE_PART, of: "bar" });
    for (let n = 1; n <= scene.whole; n++) out.push({ id: cellPart(n), of: "cell", n });
    for (let n = 1; n < scene.whole; n++) {
      out.push({ id: gapPart(n), of: "gap", cells: [n, n + 1] });
    }
  }
  out.push(...buttonsOf(scene, hidden));
  const gone = hiddenOptions(scene, hidden);
  for (const option of scene.options ?? []) {
    const id = optionPart(option.id);
    if (!gone.has(id)) out.push({ id, of: "option", option: option.id });
  }
  return out;
}

/** The options in words, that a task's own buttons say already, by their parts. */
export const offered = (scene: Pick<AnyScene, "options">): readonly string[] =>
  (scene.options ?? []).map((option) => optionPart(option.id));
