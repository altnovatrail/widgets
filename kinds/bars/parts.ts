// The parts of a scene of bars, each with its ID, which the widget's parts carry and a handle, a
// mark and a lesson's step name. In the mode of parts: each group, "yard"; each thing of a group by
// its place from 1, "yard-1", up to the most the group may hold in the scene, an add's most
// counted; the bar of the whole, "whole", its cells, "3", and the gaps between neighbouring cells,
// "4-5"; each button the scene plays, "add-fence-duck" or "grow-fence"; and each option,
// "option-5". In the mode of rows: each row, a group's by its ID, or in rows by kind a kind's by
// its ID beside each group; the things by place, counting what the scene's ways of move may bring a
// group; the buttons; the options. They follow the scene alone, never the layout, so a part keeps
// its ID on an iPad and on a phone. The cells past the bar's end, the places things have left and
// the lines of pairs come with the state and are the panel's alone. A lesson's step may hide an
// option, by its ID, and every option once each is named; nothing else of the kind hides.
import { hiddenSection } from "../hidden.js";
import type { Scene } from "./kind.js";
import { type Group, maxItems, thingPart } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "group"; readonly group: string }
  | { readonly id: string; readonly of: "row"; readonly group: string }
  | { readonly id: string; readonly of: "row"; readonly thing: string }
  | { readonly id: string; readonly of: "thing"; readonly group: string; readonly place: number }
  | { readonly id: string; readonly of: "bar" }
  | { readonly id: string; readonly of: "cell"; readonly n: number }
  | { readonly id: string; readonly of: "gap"; readonly cells: readonly [number, number] }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of the button that puts a thing into a group, and of the one that grows its heads. */
export const addPart = (to: string, thing: string): string => `add-${to}-${thing}`;
export const growPart = (group: string): string => `grow-${group}`;
/** The part of an option, of a cell of the bar by its number, and of the gap after a cell. */
export const optionPart = (id: string): string => `option-${id}`;
export const cellPart = (n: number): string => String(n);
export const gapPart = (from: number): string => `${from}-${from + 1}`;
/** The part of the bar of the whole. */
export const WHOLE_PART = "whole";

/** The options a lesson's step hides, by their parts: each one named, every one where all are. */
export const hiddenOptions = (
  scene: Pick<Scene, "options">,
  hidden: readonly string[],
): ReadonlySet<string> =>
  hiddenSection(
    null,
    (scene.options ?? []).map((o) => optionPart(o.id)),
    hidden,
  ).members;

/** How many things a group is given, heads included. */
const givenIn = (group: Group): number =>
  group.items.reduce((n, [, count]) => n + count, group.heads?.count ?? 0);

/**
 * The most things a group may hold in the scene: what it is given or its room, whichever is more;
 * where add or move may bring it more, what it is given and what the groups a way leads from to it
 * are given, with what add may put into any of them within maxItems things in all, never more than
 * the things the groups that send none to it leave of maxItems, nor, where each pair of add into it
 * names its most, than what it is given and those mosts.
 */
export function mostIn(scene: Scene, group: Group): number {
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
  return Math.max(group.room, givenIn(group), Math.min(fed, kept, capped));
}

/** Each thing of a group by its place, from 1 to the most it may hold. */
const thingsOf = (scene: Scene, group: Group): Part[] =>
  Array.from({ length: mostIn(scene, group) }, (_, i) => ({
    id: thingPart(group.id, i + 1),
    of: "thing",
    group: group.id,
    place: i + 1,
  }));

/** The buttons the scene plays, group by group: each thing it lets join, and the heads' growing. */
function buttonsOf(scene: Scene): Part[] {
  return scene.groups.flatMap((group): Part[] => [
    ...scene.adds
      .filter((add) => add.to === group.id)
      .map((add): Part => ({ id: addPart(add.to, add.thing), of: "button" })),
    ...(scene.grow && group.heads !== null
      ? [{ id: growPart(group.id), of: "button" } as const]
      : []),
  ]);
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
 * things, the buttons and the options but those the step's hidden parts hide. Any other ID hides
 * nothing.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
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
  if (scene.whole !== null) {
    out.push({ id: WHOLE_PART, of: "bar" });
    for (let n = 1; n <= scene.whole; n++) out.push({ id: cellPart(n), of: "cell", n });
    for (let n = 1; n < scene.whole; n++) {
      out.push({ id: gapPart(n), of: "gap", cells: [n, n + 1] });
    }
  }
  out.push(...buttonsOf(scene));
  const gone = hiddenOptions(scene, hidden);
  for (const option of scene.options ?? []) {
    const id = optionPart(option.id);
    if (!gone.has(id)) out.push({ id, of: "option", option: option.id });
  }
  return out;
}
