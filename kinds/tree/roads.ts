// The roads of a map, the mode of ways for routes: the places, things of the scene, the roads
// between them — both ways, or one way where the statement's arrow says so —, the place a walk
// starts at, the one it ends at, and a place it must pass. A node grows the places a road leads on
// to that its branch has not passed; a branch ends at the end, or where no road leads on: the tree
// of every walk that never passes a place twice. A leaf short of the end, or past no place it must
// pass, is laid as any leaf, and counts as no way.
import { array, isObject, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";

/** The longest ID of a place: a branch of maxRoute places stays within a part's 64 characters. */
export const maxPlaceId = 4;

/** The most places one branch passes, its start and its end among them. */
export const maxRoute = 8;

/** The most roads a map gives. */
export const maxRoads = 16;

/** A road from a place to another, or between them both ways. */
export interface Road {
  readonly from: string;
  readonly to: string;
  readonly oneWay: boolean;
}

/** The map: its roads in the scene's order, the start, the end and the place a walk must pass. */
export interface Roads {
  readonly roads: readonly Road[];
  readonly start: string;
  readonly end: string;
  readonly via: string | null;
}

/** What a leaf's branch misses: the end, where it stops short of it, or the place it must pass. */
export type Missed = "end" | "via";

/**
 * The places a branch grows, in the order of the roads that lead there: the root the start alone;
 * a branch at the end none; else each place a road leads on to that the branch has not passed.
 */
export function placesAfter(roads: Roads, branch: readonly string[]): string[] {
  const last = branch.at(-1);
  if (last === undefined) return [roads.start];
  if (last === roads.end) return [];
  const next: string[] = [];
  for (const road of roads.roads) {
    let to: string | undefined;
    if (road.from === last) to = road.to;
    else if (!road.oneWay && road.to === last) to = road.from;
    if (to !== undefined && !branch.includes(to)) next.push(to);
  }
  return next;
}

/** What a leaf misses, or null where it is a way: it ends at the end, past the place to pass. */
export function missedBy(roads: Roads, branch: readonly string[]): Missed | null {
  if (branch.at(-1) !== roads.end) return "end";
  return roads.via !== null && !branch.includes(roads.via) ? "via" : null;
}

/**
 * The leaves of the tree grown whole and the most places a branch passes, counted until the leaves
 * pass the bound, so that a map of many roads is not walked through.
 */
export function sizeOf(roads: Roads, bound: number): { leaves: number; route: number } {
  let leaves = 0;
  let route = 0;
  const walk = (branch: readonly string[]): void => {
    if (leaves > bound) return;
    route = Math.max(route, branch.length);
    const next = placesAfter(roads, branch);
    if (next.length === 0) leaves += 1;
    for (const place of next) walk([...branch, place]);
  };
  walk([]);
  return { leaves, route };
}

function readPlace(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
): string | undefined {
  if (typeof value !== "string" || (things !== undefined && !things.has(value))) {
    errors.push({ path, message: "a place, a thing of the scene" });
    return undefined;
  }
  return value;
}

/** A road: two places between which it goes both ways, or the place it goes from and the one to. */
function readRoad(
  item: unknown,
  at: string,
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
): Road | undefined {
  const before = errors.length;
  let ends: (string | undefined)[];
  let oneWay: boolean;
  if (isObject(item) && Object.hasOwn(item, "between")) {
    const members = object(item, at, errors, ["between"]);
    const path = pointer(at, "between");
    const list = members === undefined ? undefined : array(members.between, path, errors, 2, 2);
    ends = (list ?? []).map((id, i) => readPlace(id, pointer(path, i), errors, things));
    oneWay = false;
  } else {
    const members = object(item, at, errors, ["from", "to"]);
    if (members === undefined) return undefined;
    ends = ["from", "to"].map((name) =>
      readPlace(members[name], pointer(at, name), errors, things),
    );
    oneWay = true;
  }
  const [from, to] = ends;
  if (errors.length > before || from === undefined || to === undefined) return undefined;
  if (from === to) {
    errors.push({ path: at, message: "a road between two places" });
    return undefined;
  }
  return { from, to, oneWay };
}

/**
 * The roads, 1 to maxRoads, no two between the same two places, every thing of the scene a place a
 * road reaches by an ID of at most maxPlaceId characters; the start and the end, two places; the
 * place to pass, where given, a third.
 */
export function readRoads(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, unknown> | undefined,
): Roads | undefined {
  const before = errors.length;
  const items = array(root.roads, "/roads", errors, 1, maxRoads);
  const roads: Road[] = [];
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer("/roads", i);
    const road = readRoad(item, at, errors, things);
    if (road === undefined) continue;
    const pair = (r: Road) => [r.from, r.to].sort((a, b) => Number(a > b) - Number(a < b)).join();
    if (roads.some((other) => pair(other) === pair(road))) {
      errors.push({ path: at, message: "a road no other gives between the same two places" });
    } else {
      roads.push(road);
    }
  }
  for (const id of things?.keys() ?? []) {
    const at = pointer("/things", id);
    if (id.length > maxPlaceId) {
      errors.push({ path: at, message: `a place's ID of at most ${maxPlaceId} characters` });
    } else if (
      items !== undefined &&
      errors.length === before &&
      !roads.some((r) => r.from === id || r.to === id)
    ) {
      errors.push({ path: at, message: "a place a road reaches" });
    }
  }
  const start = readPlace(root.start, "/start", errors, things);
  const end = readPlace(root.end, "/end", errors, things);
  if (end !== undefined && end === start) {
    errors.push({ path: "/end", message: "a place other than the start" });
  }
  const via = root.via === undefined ? null : readPlace(root.via, "/via", errors, things);
  if (via != null && (via === start || via === end)) {
    errors.push({ path: "/via", message: "a place other than the start and the end" });
  }
  if (errors.length > before || start === undefined || end === undefined || via === undefined) {
    return undefined;
  }
  return { roads, start, end, via };
}
