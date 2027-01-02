// The rules of a boat on a river: riders of a few sorts, those of one sort alike, stand on two banks,
// and the boat takes some of them over from the bank it stands at, never more than it has seats for
// or can carry, and never with nobody aboard who rows, as a boat does not come back by itself. Where
// they stand is a count of each sort on the far bank and the boat's own bank, so that who of two
// alike went over makes no other state. Riders of two sorts may not be left together: nobody who
// rows stays with them on the bank the boat leaves, a rule of the bank and not of the boat. Where it
// is told how many minutes each needs to cross, a crossing takes as many as the slowest aboard does,
// and the minutes gone by are a part of where all stand.
import type { Picture } from "../line/things.js";

/** How the vessel looks and what it is called; a boat where a scene does not say. */
export const vessels = ["boat", "raft"] as const;
export type Vessel = (typeof vessels)[number];

/** The bank everybody stands on at first, drawn on the left, and the one across the river. */
export const banks = ["near", "far"] as const;
export type Bank = (typeof banks)[number];

/** Riders of one sort. */
export interface Rider {
  readonly id: string;
  /** How they look, one picture for all or some dealt to them in turn. */
  readonly pictures: readonly Picture[];
  readonly count: number;
  /** The seats each takes. */
  readonly takes: number;
  /** What each weighs, in kilograms; null where the boat's load is not told. */
  readonly weighs: number | null;
  readonly rows: boolean;
  /** How many minutes each takes to cross; null where no time is told. */
  readonly minutes: number | null;
}

export interface Boat {
  readonly seats: number;
  /** The most kilograms it carries; null where seats alone bound it. */
  readonly carries: number | null;
  readonly riders: readonly Rider[];
  /** The sorts that may not be left together, two and two by their places among the riders. */
  readonly apart: readonly Pair[];
  readonly look: Vessel;
}

/** Two sorts of riders, none of whom rows. */
export type Pair = readonly [number, number];

/** Where all stand: how many of each sort are on the far bank, in the boat's order, and the boat. */
export interface Standing {
  readonly far: readonly number[];
  readonly boat: Bank;
  /** The minutes gone by; only where the riders' are told. */
  readonly minutes?: number;
}

/** Who is aboard: how many of each sort by its ID, a sort that stays left out. */
export type Aboard = { readonly [rider: string]: number };

/** The most minutes a scene's crossings take in all. */
export const maxGone = 60;

/** Whether it is told how many minutes each rider needs. */
export const inMinutes = ({ riders }: Pick<Boat, "riders">): boolean =>
  riders.some(({ minutes }) => minutes !== null);

export const atStart = (boat: Boat): Standing => ({
  far: boat.riders.map(() => 0),
  boat: "near",
  ...(inMinutes(boat) ? { minutes: 0 } : {}),
});

/** Whether all are on the far bank. */
export const allOver = ({ riders }: Boat, { far }: Standing): boolean =>
  riders.every(({ count }, i) => far[i] === count);

export const across = (bank: Bank): Bank => (bank === "near" ? "far" : "near");

/** How many of each sort stand on the bank the boat is at. */
export const ashore = ({ riders }: Boat, { far, boat }: Standing): readonly number[] =>
  far.map((n, i) => (boat === "far" ? n : (riders[i] as Rider).count - n));

/** How many of each sort are aboard, in the boat's order. */
const seatedOf = ({ riders }: Boat, aboard: Aboard): readonly number[] =>
  riders.map(({ id }) => (Object.hasOwn(aboard, id) ? (aboard[id] as number) : 0));

const total = ({ riders }: Boat, seated: readonly number[], of: (rider: Rider) => number): number =>
  seated.reduce((sum, n, i) => sum + n * of(riders[i] as Rider), 0);

/** The seats those aboard take, and the kilograms they weigh. */
export const seatsTaken = (boat: Boat, aboard: Aboard): number =>
  total(boat, seatedOf(boat, aboard), ({ takes }) => takes);
export const loadOf = (boat: Boat, aboard: Aboard): number =>
  total(boat, seatedOf(boat, aboard), ({ weighs }) => weighs ?? 0);

/** How many minutes a crossing takes: the slowest's of those aboard; none with nobody aboard. */
export const crossingTakes = (boat: Boat, aboard: Aboard): number =>
  Math.max(
    0,
    ...seatedOf(boat, aboard).map((n, i) => (n > 0 ? (boat.riders[i]?.minutes ?? 0) : 0)),
  );

/**
 * Where all stand once the boat has crossed, or why it does not: no-rider, a sort the scene has
 * not; not-there, more of a sort than stand on the boat's bank; nobody, an empty boat; no-rower,
 * nobody aboard rows; too-many, more than the seats; too-heavy, more than it carries;
 * left-together, two on the bank it leaves who may not stay there with nobody who rows; too-long,
 * past the most minutes a scene counts.
 */
export function cross(boat: Boat, at: Standing, aboard: Aboard): Standing | string {
  if (Object.keys(aboard).some((id) => !boat.riders.some((rider) => rider.id === id))) {
    return "no-rider";
  }
  const seated = seatedOf(boat, aboard);
  const there = ashore(boat, at);
  if (seated.some((n, i) => n > (there[i] as number))) return "not-there";
  if (seated.every((n) => n === 0)) return "nobody";
  if (!boat.riders.some(({ rows }, i) => rows && (seated[i] as number) > 0)) return "no-rower";
  if (seatsTaken(boat, aboard) > boat.seats) return "too-many";
  if (boat.carries !== null && loadOf(boat, aboard) > boat.carries) return "too-heavy";
  if (leftTogether(boat, at, aboard) !== undefined) return "left-together";
  const next = over(boat, at, aboard);
  return (next.minutes ?? 0) > maxGone ? "too-long" : next;
}

/**
 * The first two sorts a crossing leaves together who may not be, on the bank the boat goes from;
 * undefined where it leaves none, or somebody who rows stays with them.
 */
export function leftTogether(boat: Boat, at: Standing, aboard: Aboard): Pair | undefined {
  const seated = seatedOf(boat, aboard);
  const stay = ashore(boat, at).map((n, i) => n - (seated[i] as number) > 0);
  if (boat.riders.some(({ rows }, i) => rows && stay[i])) return undefined;
  return boat.apart.find(([one, other]) => stay[one] && stay[other]);
}

/** Where all stand once those aboard are over, whatever the rules say of the crossing. */
export function over(boat: Boat, at: Standing, aboard: Aboard): Standing {
  const way = at.boat === "near" ? 1 : -1;
  const seated = seatedOf(boat, aboard);
  return {
    far: at.far.map((n, i) => n + way * (seated[i] as number)),
    boat: across(at.boat),
    ...(at.minutes === undefined ? {} : { minutes: at.minutes + crossingTakes(boat, aboard) }),
  };
}

/** Every crossing the rules take from where all stand, the fewest of the first sort first. */
export function crossings(boat: Boat, at: Standing): readonly Aboard[] {
  let all: readonly Aboard[] = [{}];
  ashore(boat, at).forEach((there, i) => {
    const { id } = boat.riders[i] as Rider;
    const some = Array.from({ length: Math.min(there, boat.seats) }, (_, n) => n + 1);
    all = all.flatMap((aboard) => [aboard, ...some.map((n) => ({ ...aboard, [id]: n }))]);
  });
  return all.filter((aboard) => typeof cross(boat, at, aboard) !== "string");
}

/** A way over the river: the crossings, and the minutes they take in all. */
export interface Plan {
  readonly minutes: number;
  readonly path: readonly Aboard[];
}

/** Who stands where, whatever the time is. */
const placed = ({ far, boat }: Standing): string => `${far.join(" ")} ${boat}`;

/**
 * The quickest plan to a place all may stand at, however long it takes, from where all stand at
 * first or from another place; of all plans or, `short`, of those of the fewest crossings; undefined
 * where the rules lead to none.
 */
export function quickestTo(
  boat: Boat,
  meets: (at: Standing) => boolean,
  { short = false, from: start = atStart(boat) }: { short?: boolean; from?: Standing } = {},
): Plan | undefined {
  type Found = Plan & { readonly at: Standing; readonly place: string };
  const less = (a: Found, b: Found): boolean =>
    short && a.path.length !== b.path.length
      ? a.path.length < b.path.length
      : a.minutes < b.minutes;
  const open = new Map<string, Found>([
    [placed(start), { at: start, place: placed(start), minutes: 0, path: [] }],
  ]);
  const closed = new Set<string>();
  while (open.size > 0) {
    let now: Found | undefined;
    for (const found of open.values()) if (now === undefined || less(found, now)) now = found;
    const from = now as Found;
    if (meets(from.at)) return { minutes: from.minutes, path: from.path };
    open.delete(from.place);
    closed.add(from.place);
    // The time of a place is kept apart from it, so the scene's bound on the minutes cuts no plan.
    for (const aboard of crossings(boat, { ...from.at, minutes: 0 })) {
      const at = over(boat, { ...from.at, minutes: 0 }, aboard);
      const place = placed(at);
      if (closed.has(place)) continue;
      const minutes = from.minutes + (at.minutes as number);
      const found = { at, place, minutes, path: [...from.path, aboard] };
      const held = open.get(place);
      if (held === undefined || less(found, held)) open.set(place, found);
    }
  }
  return undefined;
}
