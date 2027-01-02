// The parts of a scene of tree at a state, each with its ID, which the widget's parts carry and a
// handle, a mark and a lesson's step name. In the mode of ways: each group of the choices,
// "level-1" or "group", and its things, "level-1.bus"; the root; each node laid — the root, and the
// children of each node grown, in the tree of the state's order —, top to bottom, by its branch,
// "bus.kite", a leaf followed by its tick cell, "tick:bus.kite", where the scene asks tick cells
// and the leaf repeats no way; and each option, "option-6". In the mode of coins: each good and its
// tag, "good-kite" and "tag-kite"; each holder, "holder-purse", and its coins, "purse.3"; each kind
// of the strip, "strip-5"; the tray and its slots, "tray.1"; the button that keeps its payment,
// "keep", and the table of ways, "ways", and its lines, "way-1", laid from the start; and each
// option. In the mode of places: each place, "place-1", and once it stands open its choices,
// "place-1.red" or "place-1.3"; the one button that stands there, "open" until every place is open,
// or "same"; and the orders of one set, "set" and "order-1", while they are shown. In the mode of
// matches: each team, "team-bee", its cells, "bee.cat", its points and those told of it,
// "points-bee" and "told-bee"; the points of all, "total" and "told"; the draws told, "draws"; and
// each option. Of partners: each card, "ana.ben.cem" or "throw-3-5", and the button that joins
// every one, "all"; of cases by the middle one: each case, "case-5", and each number of choices a tap
// writes, "count-4"; of a table of throws: each cell, "cell-4-6". A node not laid has no part, so the parts of ways follow the state as well as the scene;
// never the layout, so a part keeps its ID on an iPad and on a phone. A lesson's step may hide an
// option, by its ID, and every option once each is named; nothing else of the kind hides.
import { hiddenSection } from "../hidden.js";
import { type CasesScene, inCases } from "./cases.js";
import { choiceOfPlace, mayFrame, OPEN, orderPart, placePart, SAME, SET } from "./choices.js";
import { allOpen, type ChoicesScene, claimOf, inPlaces, isFramed, openOf } from "./choicesPlay.js";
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
import {
  cellPart,
  DRAWS,
  type Matches,
  pointsPart,
  TOLD_TOTAL,
  TOTAL,
  teamPart,
  toldPart,
} from "./matches.js";
import { casePart, countPart, mostEnds } from "./middle.js";
import { ALL } from "./partners.js";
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
    | "place"
    | "open"
    | "same"
    | "set"
    | "order"
    | "team"
    | "match"
    | "points"
    | "told"
    | "card"
    | "all"
    | "case"
    | "count"
    | "cell"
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

/** Which button of the places stands at a state: one place for both, none where neither is played. */
export function buttonOf(scene: ChoicesScene, state: State): typeof OPEN | typeof SAME | null {
  if (scene.same && allOpen(scene, state)) return SAME;
  return scene.open ? OPEN : null;
}

/** Whether a state lays the orders of one set: framed, or each an end or all one way by a claim. */
export function ordersLaid(scene: ChoicesScene, state: State): boolean {
  const claim = claimOf(scene, state);
  return isFramed(scene, state) || (mayFrame(scene.choices) && claim !== null && claim !== "added");
}

/** The parts of places at a state: the places and the choices of those open, the button, the orders. */
function placesParts(scene: ChoicesScene, state: State): Part[] {
  const { places, orders } = scene.choices;
  const open = openOf(scene, state);
  const button = buttonOf(scene, state);
  return [
    ...places.flatMap((place, i): Part[] => [
      { id: placePart(i + 1), of: "place" },
      ...(i < open ? place.row : []).map(
        (choice): Part => ({ id: choiceOfPlace(i + 1, choice), of: "choice" }),
      ),
    ]),
    ...(button === null ? [] : [{ id: button, of: button }]),
    ...(ordersLaid(scene, state)
      ? [
          { id: SET, of: "set" as const },
          ...Array.from(
            { length: orders },
            (_, i): Part => ({ id: orderPart(i + 1), of: "order" }),
          ),
        ]
      : []),
  ];
}

/** The parts of matches, whatever the state: each team's row, the points of all and what is told. */
function matchesParts({ teams, told }: Matches): Part[] {
  return [
    ...teams.flatMap((team): Part[] => [
      { id: teamPart(team), of: "team" },
      ...teams
        .filter((other) => other !== team)
        .map((other): Part => ({ id: cellPart(team, other), of: "match" })),
      { id: pointsPart(team), of: "points" },
      ...(told.points.has(team) ? [{ id: toldPart(team), of: "told" as const }] : []),
    ]),
    { id: TOTAL, of: "points" },
    ...(told.total !== null ? [{ id: TOLD_TOTAL, of: "told" as const }] : []),
    ...(told.draws === null ? [] : [{ id: DRAWS, of: "told" as const }]),
  ];
}

/** The parts of equal cases, whatever the state: what a tap may reach stands from the start. */
function casesParts(scene: CasesScene): Part[] {
  if (scene.mode === "partners") {
    return [
      ...scene.cards.map(({ id }): Part => ({ id, of: "card" })),
      ...(scene.plays.has("all") ? [{ id: ALL, of: "all" as const }] : []),
    ];
  }
  if (scene.mode === "throws") return scene.cells.map(({ id }): Part => ({ id, of: "cell" }));
  const counts = scene.plays.has("ends") ? mostEnds(scene) + 1 : 0;
  return [
    ...scene.cases.map(({ name }): Part => ({ id: casePart(name), of: "case" })),
    ...Array.from({ length: counts }, (_, n): Part => ({ id: countPart(n), of: "count" })),
  ];
}

/** The parts of a scene but its options, in its mode. */
function ownParts(scene: Scene, state: State): Part[] {
  if (inCases(scene)) return casesParts(scene.cases);
  if (inPlaces(scene)) return placesParts(scene, state);
  if (scene.matches !== null) return matchesParts(scene.matches);
  return scene.coins === null ? waysParts(scene, state) : coinsParts(scene.coins, scene.keep);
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
 * of coins the goods, the holders, the strip, the tray and the table; of places the places, the
 * button and the orders of one set; of matches the teams' rows and the points of all; of equal cases
 * the cards, the cases or the cells, whatever the state; then the options but those
 * the step's hidden parts hide. Any other ID hides nothing. A module's gate passes the state a
 * step's view lays: without it the parts are the start's, which lack the nodes the view grows.
 */
export function parts(scene: Scene, hidden: readonly string[] = [], state: State = {}): Part[] {
  const gone = hiddenOptions(scene, hidden);
  return [
    ...ownParts(scene, state),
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
