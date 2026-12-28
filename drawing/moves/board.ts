// Which number stands at which place of a board, worked out with no DOM. A state counts the numbers
// alone, from the least; on the panel each has a place, so that those not wiped stay where they are.
// A move leaves the place of the first of the two empty and writes what they become at the second's,
// where the finger is; the panel remembers the places its own taps took, since two numbers may be
// alike, and a move of another hand takes the first such number from the left.
import {
  becomes,
  inOrder,
  type Left,
  type Sum,
  sumOf,
  type Wiped,
} from "../../kinds/moves/board.js";
import { laidOf, leftOf, type Move } from "../../kinds/moves/kind.js";
import { tilePart, wayPart } from "../../kinds/moves/parts.js";
import type { BoardScene } from "../../kinds/moves/scene.js";
import { boardSaid } from "./boardText.js";
import type { LaidLog } from "./logLayout.js";
import type { Moment } from "./motion.js";
import { inSight, type Seen } from "./rows.js";
import type { Showing } from "./showings.js";
import { type Picks, sideMoves } from "./sides.js";
import type { Language } from "./text.js";

/** The places a move takes: the one it leaves empty and the one it writes at. */
export type Two = readonly [number, number];

/** The board after a move, or at first: the number at each place, null where it was wiped. */
export interface Tiles {
  readonly at: readonly (number | null)[];
  /** The two wiped to come here and their places; null at first. */
  readonly wiped: { readonly two: Wiped; readonly places: Two } | null;
}

type View = Pick<Seen, "state" | "trail">;

/** The numbers left on a board, from the least. */
export const leftAt = ({ at }: Tiles): Left => inOrder(at.filter((n) => n !== null));

/** The board of a state no move led to: as the scene writes it, or the numbers left from the left. */
function tilesAt(scene: BoardScene, view: Seen["state"]): Tiles {
  const left = leftOf(scene, view);
  const { numbers } = scene;
  if (inOrder(numbers).join() === left.join()) return { at: numbers, wiped: null };
  return { at: numbers.map((_, i) => left[i] ?? null), wiped: null };
}

/**
 * The places of the two a move wipes: those picked for it where they hold its numbers, else the
 * first place of each number, any of `held` before the others.
 */
export function placesOf(
  { at }: Tiles,
  two: Wiped,
  picked?: readonly number[],
  held: readonly number[] = [],
): Two {
  const [from, to] = picked ?? [];
  if (from !== undefined && to !== undefined && from !== to) {
    if (at[from] === two[0] && at[to] === two[1]) return [from, to];
  }
  const order = [...held, ...at.keys()];
  const find = (n: number, but: number) => order.find((i) => at[i] === n && i !== but) as number;
  const first = find(two[0], -1);
  return [first, find(two[1], first)];
}

/** The boards some moves leave, the one before them first. */
export function wipeAlong(
  from: Tiles,
  moves: readonly Move[],
  sum: Sum,
  picks: Picks = [],
): readonly Tiles[] {
  const boards = [from];
  moves.forEach((move, i) => {
    if (!("wipe" in move)) return;
    const before = boards.at(-1) as Tiles;
    const places = placesOf(before, move.wipe, picks[i]);
    const at = before.at.map((n, place) => {
      if (place === places[1]) return becomes(move.wipe, sum);
      return place === places[0] ? null : n;
    });
    boards.push({ at, wiped: { two: move.wipe, places } });
  });
  return boards;
}

/** The boards of the learner's own moves, the one they start from first. */
const madeTiles = (scene: BoardScene, view: View, picks: Picks): readonly Tiles[] =>
  wipeAlong(tilesAt(scene, view.trail?.from ?? view.state), sideMoves(view), scene.sum, picks);

/** The boards of a way told, from the scene's numbers. */
function wayTiles(scene: BoardScene, way: string): readonly Tiles[] {
  const told = scene.ways?.find(({ id }) => id === way)?.moves ?? [];
  return wipeAlong(
    { at: scene.numbers, wiped: null },
    told.map((two) => ({ wipe: two })),
    scene.sum,
  );
}

/** The boards the picture stands at the end of: the last way laid, or the learner's own moves. */
export function tilesNow(scene: BoardScene, view: View, picks: Picks = []): readonly Tiles[] {
  if (scene.ways === null) return madeTiles(scene, view, picks);
  const way = laidOf(scene, view.state).at(-1);
  return way === undefined ? [{ at: scene.numbers, wiped: null }] : wayTiles(scene, way);
}

/** A line of a board's log. */
export interface BoardRow {
  /** Its number: how many moves the board has had. */
  readonly n: number;
  readonly two: Wiped | null;
  readonly left: Left;
  readonly sum: number;
  readonly answer: boolean;
}

/** The lines of a scene's log from the boards, each numbered by the numbers it has lost. */
const rowsFrom = (scene: BoardScene, boards: readonly Tiles[], answer: boolean): BoardRow[] =>
  boards.map((tiles) => {
    const left = leftAt(tiles);
    const n = scene.numbers.length - left.length;
    return { n, two: tiles.wiped?.two ?? null, left, sum: sumOf(left), answer };
  });

/** The lines a laid log shows, each in its slot from the top. */
export function boardRows(
  scene: BoardScene,
  view: View,
  log: Pick<LaidLog, "way" | "rows">,
  over: {
    readonly picks?: Picks | undefined;
    readonly moment?: Moment | undefined;
    readonly showing?: Showing | undefined;
  } = {},
): readonly BoardRow[] {
  const back = over.moment?.way === log.way ? (over.moment?.back ?? 0) : 0;
  if (log.way !== null) {
    const rows = rowsFrom(scene, wayTiles(scene, log.way), false);
    const laid = laidOf(scene, view.state).includes(log.way);
    return rows.slice(0, laid ? rows.length - back : 1);
  }
  const boards = madeTiles(scene, view, over.picks ?? []);
  const path = over.showing?.answer?.path ?? [];
  const still = wipeAlong(
    boards.at(-1) as Tiles,
    path.map(({ move }) => move),
    scene.sum,
  );
  const rows = [...rowsFrom(scene, boards, false), ...rowsFrom(scene, still.slice(1), true)];
  return inSight(rows.slice(0, rows.length - back), log.rows.length);
}

/** The parts of a board's places, from the left. */
export const tileParts = (scene: BoardScene): readonly string[] =>
  scene.numbers.map((_, i) => tilePart(i + 1));

/** The places of the parts chosen. */
export const chosenPlaces = (
  scene: BoardScene,
  chosen: readonly string[] = [],
): readonly number[] => chosen.map((id) => tileParts(scene).indexOf(id)).filter((i) => i >= 0);

/** The parts the taps of a move land on, the one left empty first, any chosen already kept. */
export function boardMoved(
  scene: BoardScene,
  view: View,
  move: Move,
  over: { readonly picks?: Picks | undefined; readonly chosen?: readonly string[] | undefined },
): readonly string[] {
  if ("lay" in move) return [wayPart(move.lay)];
  if (!("wipe" in move)) return [];
  const now = tilesNow(scene, view, over.picks).at(-1) as Tiles;
  const held = chosenPlaces(scene, over.chosen);
  return placesOf(now, move.wipe, undefined, held).map((i) => tilePart(i + 1));
}

/** What a tap on a board does: makes a move, with the places it takes; or chooses a number. */
export type BoardAct =
  | { readonly move: Move; readonly took: readonly number[] }
  | { readonly choose: readonly string[]; readonly says: string };

/**
 * What a tap on a part does: the first number is chosen until the second, and the same again lets
 * it go; the second wipes both at once. On two ways a tap on a log lays its way.
 */
export function boardAct(
  scene: BoardScene,
  view: View,
  part: string,
  over: { readonly picks?: Picks | undefined; readonly chosen?: readonly string[] | undefined },
  lang: Language,
): BoardAct {
  const way = scene.ways?.find(({ id }) => wayPart(id) === part);
  if (way !== undefined) return { move: { lay: way.id }, took: [] };
  const [first] = over.chosen ?? [];
  if (first === undefined) return { choose: [part], says: boardSaid(scene, lang).second };
  if (first === part) return { choose: [], says: "" };
  const { at } = tilesNow(scene, view, over.picks).at(-1) as Tiles;
  const took = chosenPlaces(scene, [first, part]);
  const [a, b] = took.map((place) => at[place] as number) as [number, number];
  return { move: { wipe: [a, b] }, took };
}
