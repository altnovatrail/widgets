// The domino tiles of the kind cards, read off the scene with no search: the joints of a chain and
// of a ring, the halves either side of a gap, a tile laid or tried in a gap, and the goals of tiles —
// the tiles with the most or the fewest dots, the tile whose total no other shares, the dots of a
// hidden half by the half it touches, the tiles that fill the gap, the dots under a cloud. A
// ring's tiles go round it in the scene's order, each tile's first half the one met first, so the
// last tile's second half touches the first tile's first.
import { divideWithRemainder } from "../../cores/arith.js";
import type { Json } from "../../cores/kind.js";
import { extremes, numberOption, type Tally } from "./counts.js";
import {
  type Card,
  type Domino,
  type Group,
  gapsOf,
  type Half,
  isHidden,
  isKnown,
  maxDots,
  type Scene,
} from "./scene.js";

/** The part of a tile's half: 1 its left or top half, 2 its right or bottom one. */
export const halfId = (card: string, n: 1 | 2): string => `half:${card}:${n}`;
/** The part of the joint where two neighbours of a chain or a ring touch, in their order. */
export const joinId = (a: string, b: string): string => `join:${a}:${b}`;

/** A tile of the box laid in a gap, and whether it is turned round, its halves swapped. */
export type Lying = { readonly card: string; readonly turned: boolean };

/** The pairs of neighbours of a chain or a ring, each a joint; a ring closes from its last to its first. */
export function joints(group: Group): (readonly [Card, Card])[] {
  if (group.layout !== "chain" && group.layout !== "ring") return [];
  const { cards } = group;
  const pairs = cards.slice(1).map((card, i) => [cards[i] as Card, card] as const);
  if (group.layout === "ring") pairs.push([cards.at(-1) as Card, cards[0] as Card]);
  return pairs;
}

/** The chain or the ring a card lies in, and its place there; none for a card of a row or no tile. */
function lineOf(scene: Scene, id: string): { readonly group: Group; readonly at: number } | null {
  for (const group of scene.groups) {
    if (group.layout !== "chain" && group.layout !== "ring") continue;
    const at = group.cards.findIndex((card) => card.id === id);
    if (at >= 0) return { group, at };
  }
  return null;
}

/** The card before or after one of a chain or a ring, round a ring; none past a chain's end. */
function neighbour(group: Group, at: number, step: -1 | 1): Card | null {
  const next = at + step;
  if (group.layout === "chain") return group.cards[next] ?? null;
  return group.cards[divideWithRemainder(next, group.cards.length).remainder] ?? null;
}

/** A card's tile, the halves a state shows of it: a tile laid in a gap shows the box tile's halves. */
export type Shows = (card: Card) => readonly [Half, Half];

/** The tile a card is, as the scene gives it. */
export const given: Shows = (card) => card.tile ?? ["?", "?"];

/**
 * The halves that touch a tile of a chain or a ring from either side, as a state shows them: the
 * second half of the tile before it and the first half of the tile after it, none past a chain's end.
 */
export function sides(
  scene: Scene,
  card: Card,
  shows: Shows,
): { readonly left: Half | null; readonly right: Half | null } {
  const line = lineOf(scene, card.id);
  if (line === null) return { left: null, right: null };
  const before = neighbour(line.group, line.at, -1);
  const after = neighbour(line.group, line.at, 1);
  return {
    left: before === null ? null : shows(before)[1],
    right: after === null ? null : shows(after)[0],
  };
}

/** A tile's halves, turned round where it is: its second half first. */
export const turn = (tile: readonly [Half, Half], turned: boolean): readonly [Half, Half] =>
  turned ? [tile[1], tile[0]] : tile;

/** Whether a half meets the half it touches: either is hidden, there is none, or their dots agree. */
const meets = (half: Half, side: Half | null): boolean =>
  side === null || isHidden(side) || isHidden(half) || half === side;

/** Whether a tile fills a gap the way round given, between the halves either side of it. */
export function fills(
  tile: readonly [Half, Half],
  turned: boolean,
  left: Half | null,
  right: Half | null,
): boolean {
  const [first, second] = turn(tile, turned);
  return meets(first, left) && meets(second, right);
}

/**
 * The way a tile is tried in a gap: turned where its first half as it lies does not meet the half
 * on the gap's left and its second does; else as it lies.
 */
export function triedWay(tile: readonly [Half, Half], left: Half | null): boolean {
  if (left === null || isHidden(left)) return false;
  return tile[0] !== left && tile[1] === left;
}

/**
 * The joints of a chain or a ring whose halves both show their dots and differ, as a state shows
 * them: those a tile tried rings.
 */
export function broken(group: Group, shows: Shows): string[] {
  return joints(group)
    .filter(([a, b]) => {
      const x = shows(a)[1];
      const y = shows(b)[0];
      return !isHidden(x) && !isHidden(y) && x !== y;
    })
    .map(([a, b]) => joinId(a.id, b.id));
}

/** The chain or the ring that holds a gap. */
export function groupOf(scene: Scene, card: string): Group | null {
  return lineOf(scene, card)?.group ?? null;
}

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** A tile's dots, both halves; only of a tile that shows them. */
const dots = (card: Card): number => {
  const [a, b] = card.tile as readonly [number, number];
  return a + b;
};

const refused = (message: string): Tally => ({ refused: message });

/** A whole number answer, with the option that names it where options name numbers. */
function valued(scene: Scene, value: number, witness: { [member: string]: Json }): Tally {
  const found = numberOption(scene, value);
  if ("refused" in found) return found;
  return {
    parts: [],
    value,
    option: found.option,
    witness: found.option === null ? witness : { ...witness, option: found.option },
  };
}

/** The tiles a goal of tiles chooses among, by their IDs, sorted, with its witness. */
const chosen = (ids: readonly string[], witness: { [member: string]: Json }): Tally => ({
  parts: [...ids].sort(byCodeUnits),
  value: null,
  option: null,
  witness,
});

/**
 * The answer of a goal of tiles over the groups among names, or the message why the scene cannot
 * answer it: a range that is no tiles showing their dots, no gap or two, no hidden half or two, a
 * hidden half that touches none, clouds whose dots no whole number makes.
 */
export function dominoes(scene: Scene, domino: Domino, among: readonly string[]): Tally {
  const cards = scene.groups.filter((g) => among.includes(g.id)).flatMap((g) => g.cards);
  const known = cards.every(isKnown);
  const totals = (): Json[] => cards.map((card) => ({ card: card.id, dots: dots(card) }));

  if (domino.form === "cloud") return clouded(scene, cards, domino);
  if (domino.form === "most" || domino.form === "fewest" || domino.form === "odd-total") {
    if (!known) return refused("a range of tiles that show their dots");
    const counted = cards.map((card) => [card.id, dots(card)] as const);
    const ids =
      domino.form === "odd-total"
        ? counted
            .filter(([id, n]) => !counted.some(([o, m]) => o !== id && m === n))
            .map(([id]) => id)
        : extremes(counted, domino.form === "most");
    return chosen(ids, { totals: totals() });
  }

  if (domino.form === "fits") {
    if (!known) return refused("a range of tiles that show their dots");
    const gaps = gapsOf(scene.groups);
    if (gaps.length !== 1) return refused("one gap in a chain or a ring");
    // A range that shows its dots holds no gap.
    const gap = gaps[0] as Card;
    const { left, right } = sides(scene, gap, given);
    const rows = cards.map((card): Json => {
      const tile = card.tile as readonly [Half, Half];
      const lies = fills(tile, false, left, right);
      const turned = !lies && fills(tile, true, left, right);
      return turned ? { card: card.id, fits: true, turned } : { card: card.id, fits: lies };
    });
    const ids = cards
      .filter((card) => {
        const tile = card.tile as readonly [Half, Half];
        return fills(tile, false, left, right) || fills(tile, true, left, right);
      })
      .map((card) => card.id);
    const shown = (half: Half | null): Json => (half === null || isHidden(half) ? null : half);
    return chosen(ids, { gap: gap.id, left: shown(left), right: shown(right), rows });
  }

  // The dots of the one hidden half, by the half it touches.
  if (cards.some((card) => card.tile === null)) return refused("a range of tiles");
  const hiddenHalves = cards.flatMap((card) =>
    ([1, 2] as const)
      .filter((n) => card.tile !== null && isHidden(card.tile[n - 1] as Half))
      .map((n) => ({ card, n })),
  );
  const one = hiddenHalves[0];
  if (hiddenHalves.length !== 1 || one === undefined) {
    return refused('one hidden half in the range, a "?" or a cloud');
  }
  const line = lineOf(scene, one.card.id);
  const other = line === null ? null : neighbour(line.group, line.at, one.n === 1 ? -1 : 1);
  const touches = other?.tile?.[one.n === 1 ? 1 : 0];
  if (other === null || touches === undefined || isHidden(touches)) {
    return refused("a hidden half that touches a half that shows its dots");
  }
  return valued(scene, touches, {
    half: halfId(one.card.id, one.n),
    touches: halfId(other.id, one.n === 1 ? 2 : 1),
    dots: touches,
  });
}

/** The dots under one cloud: the total less the dots in sight, shared among the clouds. */
function clouded(
  scene: Scene,
  cards: readonly Card[],
  domino: { readonly total: number; readonly same: boolean },
): Tally {
  if (cards.some((card) => card.tile === null)) return refused("a range of tiles");
  const halves = cards.flatMap((card) =>
    ([1, 2] as const).map((n) => ({ id: halfId(card.id, n), half: (card.tile ?? [])[n - 1] })),
  );
  if (halves.some(({ half }) => half === "?")) return refused('no "?" beside the clouds');
  const clouds = halves.filter(({ half }) => half === "cloud").map(({ id }) => id);
  if (clouds.length === 0) return refused("a cloud in the range");
  if (clouds.length > 1 && !domino.same) {
    return refused("the same dots under every cloud, where more than one hides them");
  }
  const seen = halves.reduce((sum, { half }) => sum + (typeof half === "number" ? half : 0), 0);
  const rest = domino.total - seen;
  const share = rest < 0 ? null : divideWithRemainder(rest, clouds.length);
  if (share === null || share.remainder !== 0 || share.quotient > maxDots) {
    return refused(`a total the clouds make up, 0 to ${maxDots} dots under each`);
  }
  return valued(scene, share.quotient, {
    seen,
    total: domino.total,
    clouds,
    dots: share.quotient,
  });
}
