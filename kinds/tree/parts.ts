// The parts of a scene of tree at a state, each with its ID, which the widget's parts carry and a
// handle, a mark and a lesson's step name. In the mode of ways: each group of the choices,
// "level-1" or "group", and its things, "level-1.bus"; the root; each node laid — the root, and the
// children of each node grown, in the tree of the state's order —, top to bottom, by its branch,
// "bus.kite", a leaf followed by its tick cell, "tick:bus.kite", where the scene asks tick cells
// and the leaf repeats no way; and each option, "option-6". In the mode of coins: each good and its
// tag, "good-kite" and "tag-kite"; each holder, "holder-purse", and its coins, "purse.3"; each kind
// of the strip, "strip-5"; the tray and its slots, "tray.1"; the button that keeps its payment,
// "keep", and the table of ways, "ways", and its lines, "way-1", laid from the start; and each
// option. A node not laid has no part, so the parts of ways follow the state as well as the scene;
// never the layout, so a part keeps its ID on an iPad and on a phone. A lesson's step may hide an
// option, by its ID, and every option once each is named; nothing else of the kind hides.
import { hiddenSection } from "../hidden.js";
import {
  type Coins,
  coinPart,
  goodPart,
  holderPart,
  kindPart,
  slotPart,
  TRAY,
  tagPart,
} from "./coins.js";
import { grownOf, orderOf, type Scene, type State } from "./kind.js";
import { choicePart, choicesOf, optionPart, ROOT, tickPart, waysOf } from "./scene.js";
import { KEEP, TABLE, wayPart } from "./table.js";

export type Part = {
  readonly id: string;
  readonly of:
    | "group"
    | "choice"
    | "root"
    | "node"
    | "tick"
    | "good"
    | "tag"
    | "holder"
    | "coin"
    | "strip"
    | "tray"
    | "slot"
    | "keep"
    | "table"
    | "way"
    | "option";
};

/**
 * The parts of ways: the groups of the choices and their things, the root, each node laid at the
 * state top to bottom with a leaf's tick cell after it, where the scene asks one and the leaf
 * repeats no way.
 */
function waysParts(scene: Scene, state: State): Part[] {
  const nodes = scene.trees[orderOf(scene, state)];
  const grown = grownOf(scene, state);
  const { joined } = waysOf(scene);
  const out: Part[] = [];
  for (const group of choicesOf(scene)) {
    out.push({ id: group.id, of: "group" });
    for (const thing of group.things) out.push({ id: choicePart(group.id, thing), of: "choice" });
  }
  for (const node of nodes.values()) {
    if (node.parent !== null && !grown.has(node.parent)) continue;
    if (node.id === ROOT) {
      out.push({ id: ROOT, of: "root" });
      continue;
    }
    out.push({ id: node.id, of: "node" });
    if (scene.ticks && node.children.length === 0 && !joined.has(node.id))
      out.push({ id: tickPart(node.id), of: "tick" });
  }
  return out;
}

/**
 * The parts of coins: the goods and their tags, the holders and their coins, the strip, the tray,
 * the button that keeps its payment and the table of ways.
 */
function coinsParts(coins: Coins, keep: boolean): Part[] {
  const out: Part[] = [];
  for (const good of coins.goods) {
    out.push({ id: goodPart(good.id), of: "good" }, { id: tagPart(good.id), of: "tag" });
  }
  for (const holder of coins.holders) {
    out.push({ id: holderPart(holder.id), of: "holder" });
    for (let place = 1; place <= holder.coins.length; place++)
      out.push({ id: coinPart(holder.id, place), of: "coin" });
  }
  for (const value of coins.strip ?? []) out.push({ id: kindPart(value), of: "strip" });
  if (coins.tray !== null) {
    out.push({ id: TRAY, of: "tray" });
    for (let place = 1; place <= coins.tray; place++) out.push({ id: slotPart(place), of: "slot" });
  }
  if (keep) out.push({ id: KEEP, of: "keep" });
  if (coins.table !== null) {
    out.push({ id: TABLE, of: "table" });
    for (let n = 1; n <= coins.table; n++) out.push({ id: wayPart(n), of: "way" });
  }
  return out;
}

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

/**
 * Every part of the scene at a state, the scene's start where none is given, in the order the panel
 * reports them: of ways the groups and their things, the root, the nodes laid and their tick cells;
 * of coins the goods, the holders, the strip, the tray and the table; then the options but those
 * the step's hidden parts hide. Any other ID hides nothing. A module's gate passes the state a
 * step's view lays: without it the parts are the start's, which lack the nodes the view grows.
 */
export function parts(scene: Scene, hidden: readonly string[] = [], state: State = {}): Part[] {
  const gone = hiddenOptions(scene, hidden);
  return [
    ...(scene.coins === null ? waysParts(scene, state) : coinsParts(scene.coins, scene.keep)),
    ...(scene.options ?? []).flatMap((option): Part[] => {
      const id = optionPart(option.id);
      return gone.has(id) ? [] : [{ id, of: "option" }];
    }),
  ];
}

/**
 * The options in words, that a task's own buttons say already, by their parts; where one shows its
 * way by the things' pictures, which only the panel shows, all of them stay.
 */
export const offered = (scene: Pick<Scene, "options">): readonly string[] =>
  scene.options?.every((option) => option.things === undefined) === true
    ? scene.options.map((option) => optionPart(option.id))
    : [];
