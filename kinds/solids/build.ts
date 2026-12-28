// A building told by two or three of its views, which a learner builds: no building is laid, the
// floor is as long and as wide as the views tell, and a tap puts a cube on a place or takes one
// off. The most cubes the views allow stand where each place is as high as the lowest column over
// it; the fewest, where every column of a view has one tower as high as it and one tower serves a
// column of each view wherever two are alike. The fewest is worked out a height at a time: the
// columns of one height are served by places that no other height's are, so the least number of
// places for each height, and every way to choose them, make every building of the fewest cubes.
// A view from above says which places hold a cube, each then one at least.
import type { Members } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf, cubesOf } from "./count.js";
import { type Mode, refuse } from "./mode.js";
import type { Scene, View } from "./scene.js";
import { type From, type Rows, sideView, topView } from "./views.js";

/** The most rows and the most places of the floor, and the tallest tower the views tell. */
export const maxFloor = 4;
export const maxStands = 4;

/** The part of the building a learner builds, and of a place of its floor, seen from above. */
export const standsPart = "stands";
export const placePart = (place: number, row: number): string => `place-${place + 1}-${row + 1}`;
export const placePattern = new RegExp(`^place-[1-${maxFloor}]-[1-${maxFloor}]$`);

/** The part of the button that has a tap take a cube off, in place of putting one on. */
export const offPart = "take-off";

export interface Build {
  /** How many rows and places the floor has, and how high a tower may be built. */
  readonly rows: number;
  readonly places: number;
  readonly high: number;
  /** The building of the most cubes, and every one of the fewest, rows from the back. */
  readonly most: Rows;
  readonly fewest: readonly Rows[];
}

/** The fewest cubes the views allow; and, for a step, any building that gives them all. */
export type BuildGoal = { readonly fewest: true } | { readonly built: true };

/** A building supposed in place of the one that stands. */
export type StandsSupposed = { readonly stands: Rows };

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const total = (rows: Rows): number => cubesOf(rows);

/** The side or above a view given is seen from. */
const fromOf = (view: View): From | null => ("top" in view ? "top" : view.from);

/** Whether a building gives a view the scene tells. */
export function givesView(rows: Rows, view: View): boolean {
  const from = fromOf(view);
  if (from === null) return false;
  if (from === "top") return "top" in view && same(topView(rows), view.top);
  return "shows" in view && same(sideView(rows, from), view.shows);
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Whether a building gives every view of the scene. */
export const givesAll = (rows: Rows, views: readonly View[]): boolean =>
  views.every((view) => givesView(rows, view));

/** A place of the floor by its row and its place, from 0. */
interface Cell {
  readonly row: number;
  readonly place: number;
}

/**
 * Every least set of places that covers the rows and the places of one height. A place covers one
 * of each at most, so no set is smaller than the more of the two, and one more place is tried
 * until a set covers them all.
 */
function coversOf(
  cells: readonly Cell[],
  rows: readonly number[],
  places: readonly number[],
): (readonly Cell[])[] {
  const found = new Map<string, readonly Cell[]>();
  const cover = (
    rowsLeft: readonly number[],
    placesLeft: readonly number[],
    taken: readonly Cell[],
    more: number,
  ): void => {
    if (Math.max(rowsLeft.length, placesLeft.length) > more) return;
    const [row] = rowsLeft;
    const [place] = placesLeft;
    if (row === undefined && place === undefined) {
      const inOrder = [...taken].sort((a, b) => a.row - b.row || a.place - b.place);
      found.set(JSON.stringify(inOrder), inOrder);
      return;
    }
    for (const cell of cells) {
      if (row === undefined ? cell.place !== place : cell.row !== row) continue;
      cover(
        rowsLeft.filter((r) => r !== cell.row),
        placesLeft.filter((p) => p !== cell.place),
        [...taken, cell],
        more - 1,
      );
    }
  };
  for (let size = 0; found.size === 0 && size <= rows.length + places.length; size++) {
    cover(rows, places, [], size);
  }
  return [...found.values()];
}

/** Every building of the fewest cubes whose rows and places are as high as told, over a base. */
function fewestOf(rows: readonly number[], places: readonly number[], top: Rows | null): Rows[] {
  const cells = rows.flatMap((_, row) => places.map((_, place) => ({ row, place })));
  const open = cells.filter(({ row, place }) => top === null || top[row]?.[place] === 1);
  const base = rows.map((_, row) => places.map((_, place) => top?.[row]?.[place] ?? 0));
  let all: Rows[] = [base];
  // Under a view from above a tower of one cube is there already.
  for (let high = top === null ? 1 : 2; high <= maxStands; high++) {
    const of = (line: readonly number[]) => line.flatMap((n, i) => (n === high ? [i] : []));
    const own = open.filter(
      ({ row, place }) => Math.min(rows[row] as number, places[place] as number) === high,
    );
    const covers = coversOf(own, of(rows), of(places));
    all = all.flatMap((building) =>
      covers.map((cover) =>
        building.map((line, row) =>
          line.map((n, place) =>
            cover.some((c) => c.row === row && c.place === place) ? high : n,
          ),
        ),
      ),
    );
  }
  return all;
}

/**
 * The floor two or three views tell, one of its places and one of its rows with no more than one
 * from above, the most and the fewest cubes; or what the views lack.
 */
export function readBuild(views: readonly View[]): Build | SceneError {
  const path = "/views";
  const shown = (...names: readonly [From, From]) =>
    views.flatMap((v) =>
      "shows" in v && v.from !== null && names.includes(v.from)
        ? [v.from === names[0] ? v.shows : [...v.shows].reverse()]
        : [],
    )[0];
  const places = shown("front", "back");
  const rows = shown("left", "right");
  const top = views.flatMap((v) => ("top" in v ? [v.top] : []))[0] ?? null;
  const froms = new Set(views.map(fromOf));
  const few = views.length < 2 || views.length > 3 || froms.size < views.length;
  if (places === undefined || rows === undefined || few) {
    return {
      path,
      message:
        "two or three views of one building, one from the front or the back, one from the left or the right, no two from one side",
    };
  }
  if (places.length > maxFloor || rows.length > maxFloor) {
    return { path, message: `a floor of ${maxFloor} places by ${maxFloor} rows at most` };
  }
  const high = Math.max(...places);
  if (high > maxStands) return { path, message: `towers of ${maxStands} cubes at most` };
  const most = rows.map((row, r) =>
    places.map((place, p) => (top?.[r]?.[p] === 0 ? 0 : Math.min(row, place))),
  );
  if (high === 0 || !givesAll(most, views)) {
    return { path, message: "views that one building gives, all of them" };
  }
  return {
    rows: rows.length,
    places: places.length,
    high,
    most,
    fewest: fewestOf(rows, places, top),
  };
}

export interface Built {
  readonly thing: string;
  readonly value: number;
  readonly witness: { readonly fewest: Rows } | { readonly most: Rows };
}

/** The card of the fewest cubes, or of the most, with a building of so many. */
export function builtOf(
  goal: { readonly fewest: true } | { readonly most: true },
  build: Build,
  cards: readonly Card[],
): Built | SceneError {
  const few = "fewest" in goal;
  const rows = few ? (build.fewest[0] as Rows) : build.most;
  const card = cardOf(cards, total(rows), few ? "the fewest cubes" : "the most cubes");
  if ("path" in card) return card;
  return {
    thing: card.id,
    value: total(rows),
    witness: few ? { fewest: rows } : { most: rows },
  };
}

/** Whether a value is a building on the scene's floor, no tower higher than the views tell. */
export const isStands = (build: Build, value: unknown): value is Rows =>
  Array.isArray(value) &&
  value.length === build.rows &&
  value.every(
    (row) =>
      Array.isArray(row) &&
      row.length === build.places &&
      row.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= build.high),
  );

/** Whether a move's value supposes a building: {stands}, rows of whole numbers. */
export const isStandsSuppose = (value: Members): boolean =>
  Object.keys(value).length === 1 &&
  Array.isArray(value.stands) &&
  value.stands.every((row) => Array.isArray(row) && row.every((n) => Number.isSafeInteger(n)));

const ground = (build: Build): Rows =>
  range(build.rows).map(() => range(build.places).map(() => 0));

/** The building that stands on the scene's floor: the one supposed, where one is. */
export function standsOf(scene: Scene, state: Pick<State, "stands" | "supposed">): Rows {
  const { supposed = null } = state;
  if (supposed !== null && "stands" in supposed) return supposed.stands;
  return state.stands ?? (scene.build === null ? [] : ground(scene.build));
}

type State = Parameters<Mode["moves"]>[1];

/** A cube more or less on a place, by its part, or why there is none. */
function changed(scene: Scene, state: State, part: unknown, by: 1 | -1) {
  const { build } = scene;
  if (build === null) return refuse("op-not-in-scene");
  const [, place = 0, row = 0] = String(part).split("-").map(Number);
  const now = state.stands?.[row - 1]?.[place - 1];
  if (!placePattern.test(String(part)) || now === undefined) return refuse("no-place");
  if (by === 1 && now >= build.high) return refuse("too-high");
  if (by === -1 && now === 0) return refuse("empty");
  const stands = (state.stands as Rows).map((line, r) =>
    line.map((n, p) => (r === row - 1 && p === place - 1 ? n + by : n)),
  );
  return { ok: true as const, state: { ...state, stands } };
}

const isText = (value: unknown): boolean => typeof value === "string";

/** How many cubes are to be put on or taken off to make one building of another. */
function apart(a: Rows, b: Rows): number {
  let cubes = 0;
  for (const [row, line] of a.entries()) {
    for (const [place, n] of line.entries()) cubes += Math.abs(n - (b[row]?.[place] ?? 0));
  }
  return cubes;
}

/** The building a goal is met by nearest to the one that stands; none where the goal asks none. */
function towards({ goal, build }: Scene, stands: Rows): Rows | null {
  if (build === null || goal === null) return null;
  if ("most" in goal) return build.most;
  const [first, ...others] = build.fewest as readonly [Rows, ...Rows[]];
  return others.reduce(
    (best, one) => (apart(stands, one) < apart(stands, best) ? one : best),
    first,
  );
}

/** Whether the building that stands meets a goal of the building told by its views. */
export function standsMeets({ goal, build, views }: Scene, state: State): boolean {
  const { stands } = state;
  if (build === null || goal === null || stands === undefined || !givesAll(stands, views)) {
    return false;
  }
  if ("fewest" in goal) return total(stands) === total(build.fewest[0] as Rows);
  return "built" in goal || ("most" in goal && total(stands) === total(build.most));
}

/**
 * A cube put on a place of the floor or taken off it. The state graph holds one way to a building
 * the goal asks, a cube at a time, and a learner's other ways lie outside it: the heights of a
 * floor are too many to list, and what stands is checked against its views whatever way it came.
 */
export const building: Mode = {
  start: ({ build }) => (build === null ? {} : { stands: ground(build) }),
  holds: ({ build }, { stands }) => build === null || isStands(build, stands),
  acts: {
    put: { form: isText, play: (scene, state, value) => changed(scene, state, value, 1) },
    remove: { form: isText, play: (scene, state, value) => changed(scene, state, value, -1) },
  },
  moves(scene, state) {
    const stands = state.stands ?? [];
    const to = towards(scene, stands);
    for (const [row, line] of (to ?? []).entries()) {
      for (const [place, n] of line.entries()) {
        const now = stands[row]?.[place] ?? 0;
        if (now < n) return [{ put: placePart(place, row) }];
        if (now > n) return [{ remove: placePart(place, row) }];
      }
    }
    return [];
  },
  meets: (scene, state) =>
    scene.goal !== null && "built" in scene.goal ? standsMeets(scene, state) : null,
};
