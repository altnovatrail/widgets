// The mode of cards laid in heaps: number cards, one or two of which go and the rest fall into two or
// three heaps, all of one product, or of sums in the shares told, one so many times the other. Under
// a card stands what settles it: the primes of its number, for a product, or what is left of it over
// the number of all shares, for a sum. A tap does one thing in a scene: it writes what stands under a
// card, write, or lays a card in a heap or back, put, or chooses the card that goes, choose; aside
// supposes which card goes, as a fork's option plays it, no tap. The goal, heaps_value, asks the card
// that goes or what a heap makes. Which cards go is settled by the rule before any laying is tried:
// every prime of the cards that stay lies so many times that the heaps share it evenly, or their sum
// falls into the shares with nothing left; only then are the cards laid, each way the same heaps.
import {
  array,
  integer,
  isObject,
  type Members,
  object,
  pointer,
  string,
} from "../../cores/json.js";
import type { Ask, Json, Played, Read, SceneError } from "../../cores/kind.js";
import {
  isWhole,
  maxRight,
  readAs,
  readAsks,
  readPlays,
  rightStates,
  soleMove,
} from "../bars/asking.js";
import { maxName } from "./modeForms.js";

/** The fewest cards and the most: on a phone ten stand in two lines. */
export const minHeapCards = 4;
export const maxHeapCards = 10;
/** The largest number of a card, by what the heaps make: under it stand its primes, six at most. */
export const maxHeapNumber = { product: 100, sum: 999 } as const;
/** The most heaps, the most shares of one, and the most cards that go. */
export const maxHeaps = 3;
export const maxShare = 9;
export const maxLeave = 2;
/** The largest product a heap writes. */
export const maxProduct = 10_000;

export const heapsBy = ["product", "sum"] as const;
export type HeapsBy = (typeof heapsBy)[number];

/** What the goal asks: what goes, the numbers of both where two do, or what a heap makes. */
export const heapsAsks = ["left", "heap"] as const;
export type HeapsAsk = (typeof heapsAsks)[number];

/** The heaps as they lie: of each heap, from the first, its cards in the scene's order. */
export type Laying = readonly (readonly number[])[];

/**
 * A scene of heaps as the kind reads it: the numbers of its cards, each once; what a heap makes, and
 * in which shares; how many cards go; the names of the heaps; `writes` the cards a tap writes under,
 * every other showing what stands there from the start where `under` shows any. `right` is every
 * laying that is right, no more than a proof lists, and `many` whether there are more.
 */
export interface HeapsScene {
  readonly mode: "heaps";
  readonly numbers: readonly number[];
  readonly by: HeapsBy;
  readonly shares: readonly number[];
  readonly leave: number;
  readonly names: readonly string[] | null;
  readonly under: boolean;
  readonly writes: readonly number[] | null;
  readonly puts: boolean;
  readonly chooses: boolean;
  readonly asides: boolean;
  readonly goal: { readonly of: HeapsAsk; readonly heap: number } | null;
  readonly right: readonly Laying[];
  readonly many: boolean;
  readonly answer: number | null;
}

/** The card chosen, by its part; the cards written under; the heaps; the card supposed to go, 0 none. */
export type HeapsState = {
  readonly chosen: readonly string[];
  readonly written?: readonly number[];
  readonly heaps?: Laying;
  readonly aside?: number;
};

/** What stands under a card written; a card laid in a heap, or back at 0; the card that goes. */
export type HeapsMove =
  | { readonly write: number }
  | { readonly put: { readonly card: number; readonly to: number } }
  | { readonly choose: string }
  | { readonly aside: number };

const refuse = (reason: string): Played<HeapsState> => ({ ok: false, reason });

const sumOf = (numbers: readonly number[]): number => numbers.reduce((sum, n) => sum + n, 0);

/** The part of a card where it stands at the start. */
export const heapCard = (n: number): string => `card-${n}`;

/** The primes of a number from the least, each as often as it stands in it; none of 1. */
export function primesOf(n: number): number[] {
  const primes: number[] = [];
  for (let [rest, prime] = [n, 2]; rest > 1; ) {
    if (rest % prime === 0) {
      primes.push(prime);
      rest /= prime;
    } else prime++;
  }
  return primes;
}

/** How many equal shares all the heaps are. */
export const allShares = ({ shares }: Pick<HeapsScene, "shares">): number => sumOf(shares);

/** What is left of a card's number over the number of all shares. */
export const restOf = (scene: Pick<HeapsScene, "shares">, n: number): number =>
  n % allShares(scene);

/** What the cards of a heap make, or null for a product too large to write; of no card nothing. */
export function madeOf(by: HeapsBy, cards: readonly number[]): number | null {
  if (by === "sum") return sumOf(cards);
  let product = 1;
  for (const n of cards) {
    product *= n;
    if (product > maxProduct) return null;
  }
  return product;
}

/** How often each prime stands in some cards, from the least prime. */
export function primeCounts(cards: readonly number[]): readonly (readonly [number, number])[] {
  const counts = new Map<number, number>();
  for (const prime of cards.flatMap(primesOf)) counts.set(prime, (counts.get(prime) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => a - b);
}

type Dealt = Pick<HeapsScene, "numbers" | "by" | "shares">;

/** What each heap is to make of the cards that stay, or null where the rule forbids any laying. */
function aimsOf({ by, shares }: Dealt, stay: readonly number[]): readonly number[] | null {
  if (by === "sum") {
    const all = sumOf(shares);
    const total = sumOf(stay);
    return total % all === 0 ? shares.map((share) => (total / all) * share) : null;
  }
  const each: number[] = [];
  for (const [prime, count] of primeCounts(stay)) {
    if (count % shares.length !== 0) return null;
    each.push(...Array.from({ length: count / shares.length }, () => prime));
  }
  const aim = madeOf(by, each);
  return aim === null ? null : shares.map(() => aim);
}

/** Every way to lay the cards that stay in heaps that make their aims, as far as `most` of them. */
function layings(scene: Dealt, stay: readonly number[], most: number): Laying[] {
  const aims = aimsOf(scene, stay);
  if (aims === null) return [];
  const found: Laying[] = [];
  const heaps: number[][] = aims.map(() => []);
  const fits = (i: number, n: number): boolean => {
    const made = madeOf(scene.by, [...(heaps[i] as number[]), n]);
    const aim = aims[i] as number;
    if (made === null) return false;
    return scene.by === "sum" ? made <= aim : aim % made === 0;
  };
  const lay = (at: number): void => {
    if (found.length >= most) return;
    const n = stay[at];
    if (n === undefined) {
      const done = heaps.every((heap, i) => heap.length > 0 && madeOf(scene.by, heap) === aims[i]);
      if (done) found.push(heaps.map((heap) => [...heap]));
      return;
    }
    heaps.forEach((heap, i) => {
      if (!fits(i, n)) return;
      heap.push(n);
      lay(at + 1);
      heap.pop();
    });
  };
  lay(0);
  return found;
}

/** Every choice of so many of the cards, in the scene's order. */
function choices(numbers: readonly number[], count: number): readonly (readonly number[])[] {
  if (count === 0) return [[]];
  return numbers.flatMap((n, i) =>
    choices(numbers.slice(i + 1), count - 1).map((rest) => [n, ...rest]),
  );
}

/** Every right laying with so many cards gone, as far as one more than a proof lists. */
function rightOf(scene: Dealt, leave: number): Laying[] {
  const found: Laying[] = [];
  for (const gone of choices(scene.numbers, leave)) {
    const stay = scene.numbers.filter((n) => !gone.includes(n));
    found.push(...layings(scene, stay, maxRight + 1 - found.length));
    if (found.length > maxRight) break;
  }
  return found;
}

/** What is left where one card goes, or none at 0: the cards, and the first laying right of them. */
export function withAside(
  scene: HeapsScene,
  aside: number,
): { readonly stay: readonly number[]; readonly laying: Laying | null } {
  const stay = scene.numbers.filter((n) => n !== aside);
  return { stay, laying: layings(scene, stay, 1)[0] ?? null };
}

/** The cards in no heap of a laying. */
export const gone = ({ numbers }: Pick<HeapsScene, "numbers">, laying: Laying): number[] =>
  numbers.filter((n) => !laying.some((heap) => heap.includes(n)));

/** The heaps a state holds, each card once and in the scene's order, whatever a state from outside names. */
export function heapsOf(scene: HeapsScene, state: unknown): Laying {
  const held: unknown = isObject(state) && scene.puts ? state.heaps : undefined;
  const taken = new Set<number>();
  return scene.shares.map((_, i) => {
    const heap: unknown = Array.isArray(held) ? held[i] : undefined;
    const cards = scene.numbers.filter(
      (n) => Array.isArray(heap) && heap.includes(n) && !taken.has(n),
    );
    for (const n of cards) taken.add(n);
    return cards;
  });
}

/** The cards under which a state shows what stands there. */
export function writtenOf(scene: HeapsScene, state: unknown): readonly number[] {
  if (!scene.under) return [];
  const held: unknown = isObject(state) ? state.written : undefined;
  return scene.numbers.filter(
    (n) => scene.writes?.includes(n) !== true || (Array.isArray(held) && held.includes(n)),
  );
}

/** The card a state supposes to go, 0 for none, or null where it supposes nothing. */
export function asideOf(scene: HeapsScene, state: unknown): number | null {
  const aside: unknown = isObject(state) && scene.asides ? state.aside : undefined;
  return isWhole(aside) && (aside === 0 || scene.numbers.includes(aside)) ? aside : null;
}

/** The card a state holds chosen, or null. */
export function goesOf(scene: HeapsScene, state: unknown): number | null {
  const held: unknown = isObject(state) && scene.chooses ? state.chosen : undefined;
  return scene.numbers.find((n) => Array.isArray(held) && held.includes(heapCard(n))) ?? null;
}

/** A state of the scene: a member for what it holds, so that one position is one JSON. */
function stateOf(
  scene: HeapsScene,
  held: {
    readonly goes?: number | null;
    readonly written?: readonly number[];
    readonly heaps?: Laying;
    readonly aside?: number | null;
  },
): HeapsState {
  const { goes = null, written = [], heaps = [], aside = null } = held;
  const own = (scene.writes ?? []).filter((n) => written.includes(n));
  return {
    chosen: goes === null ? [] : [heapCard(goes)],
    ...(own.length === 0 ? {} : { written: own }),
    ...(heaps.every((heap) => heap.length === 0) ? {} : { heaps }),
    ...(aside === null ? {} : { aside }),
  };
}

const readHeld = (scene: HeapsScene, state: unknown) => ({
  goes: goesOf(scene, state),
  written: writtenOf(scene, state),
  heaps: heapsOf(scene, state),
});

function playPut(scene: HeapsScene, state: HeapsState, value: unknown): Played<HeapsState> {
  const put = isObject(value) && Object.keys(value).length === 2 ? value : null;
  const [card, to] = [put?.card, put?.to];
  if (!isWhole(card) || !isWhole(to)) return refuse("not-a-move");
  if (!scene.puts) return refuse("op-not-in-scene");
  if (!scene.numbers.includes(card) || to < 0 || to > scene.shares.length) return refuse("no-part");
  const held = readHeld(scene, state);
  const heaps = held.heaps.map((heap, i) =>
    scene.numbers.filter((n) => (n === card ? i === to - 1 : heap.includes(n))),
  );
  return { ok: true, state: stateOf(scene, { ...held, heaps }) };
}

/** Plays a move on heaps; a card supposed to go is let go by every other move. */
export function playHeaps(
  scene: HeapsScene,
  state: HeapsState,
  move: HeapsMove,
): Played<HeapsState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const held = readHeld(scene, state);
  switch (name) {
    case "write": {
      if (!isWhole(value)) return refuse("not-a-move");
      if (scene.writes === null) return refuse("op-not-in-scene");
      if (!scene.numbers.includes(value)) return refuse("no-part");
      if (!scene.writes.includes(value)) return refuse("shown-already");
      // Written already it stays: it is read off the card, so there is nothing to take back.
      return { ok: true, state: stateOf(scene, { ...held, written: [...held.written, value] }) };
    }
    case "put":
      return playPut(scene, state, value);
    case "choose": {
      if (typeof value !== "string") return refuse("not-a-move");
      if (!scene.chooses) return refuse("not-choosable");
      const card = scene.numbers.find((n) => heapCard(n) === value);
      if (card === undefined) return refuse("no-part");
      const goes = held.goes === card ? null : card;
      return { ok: true, state: stateOf(scene, { ...held, goes }) };
    }
    case "aside": {
      if (!isWhole(value)) return refuse("not-a-move");
      if (!scene.asides) return refuse("op-not-in-scene");
      if (value !== 0 && !scene.numbers.includes(value)) return refuse("no-part");
      const aside = asideOf(scene, state) === value ? null : value;
      return { ok: true, state: stateOf(scene, { ...held, aside }) };
    }
    default:
      return refuse("not-a-move");
  }
}

/**
 * The moves the solver tries: what a tap writes and chooses; and of the heaps the next card in the
 * scene's order alone, to each heap where it can still come right. A card may be laid at any time
 * and in any heap, and the order of the taps changes no laying: so a right one is led to by one way,
 * and a state that can no longer come right, or was laid in another order, is none of the graph's.
 */
export function heapsMoves(scene: HeapsScene, state: HeapsState): readonly HeapsMove[] {
  if (scene.writes !== null) return scene.writes.map((write) => ({ write }));
  if (scene.chooses) return scene.numbers.map((n) => ({ choose: heapCard(n) }));
  if (!scene.puts || scene.many) return [];
  const now = heapsOf(scene, state);
  const open = scene.right.filter((right) =>
    now.every((heap, i) => heap.every((n) => right[i]?.includes(n) === true)),
  );
  const laid = now.flat();
  const next = scene.numbers.find(
    (n) => !laid.includes(n) && open.some((right) => right.flat().includes(n)),
  );
  if (next === undefined) return [];
  return scene.shares.flatMap((_, i) =>
    open.some((right) => right[i]?.includes(next)) ? [{ put: { card: next, to: i + 1 } }] : [],
  );
}

export const heapsStart = (scene: HeapsScene): HeapsState => stateOf(scene, {});

export const heapsGraphState = (scene: HeapsScene, state: HeapsState): HeapsState =>
  asideOf(scene, state) === null ? state : stateOf(scene, readHeld(scene, state));

const sameLaying = (a: Laying, b: Laying): boolean =>
  a.every((heap, i) => heap.length === b[i]?.length && heap.every((n) => b[i]?.includes(n)));

export function heapsMeet(scene: HeapsScene, state: HeapsState): boolean {
  if (scene.goal === null || asideOf(scene, state) !== null) return false;
  const [first] = scene.right;
  if (first === undefined) return false;
  if (scene.chooses) return gone(scene, first)[0] === goesOf(scene, state);
  return scene.right.some((right) => sameLaying(heapsOf(scene, state), right));
}

/** The goal's key, a number, and what shows it: the cards that go, a laying, every state that is right. */
export function heapsAsk(scene: HeapsScene): Ask<HeapsState> {
  const { answer, right } = scene;
  const [first] = right;
  if (answer === null || first === undefined) return { key: "fewest" };
  const left = gone(scene, first);
  const states = scene.puts
    ? right.map((heaps) => stateOf(scene, { heaps }))
    : scene.chooses
      ? [stateOf(scene, { goes: left[0] as number })]
      : [];
  const made = first.map((heap) => madeOf(scene.by, heap) as number);
  const witness: { readonly [member: string]: Json } = {
    left,
    heaps: first,
    made,
    ...rightStates(states),
  };
  return { key: "value", value: answer, witness };
}

const at = "/heaps";

function readCards(value: unknown, by: HeapsBy, errors: SceneError[]): number[] {
  const path = pointer(at, "cards");
  const numbers: number[] = [];
  const items = array(value, path, errors, minHeapCards, maxHeapCards) ?? [];
  for (const [i, item] of items.entries()) {
    const n = integer(item, pointer(path, i), errors, 1, maxHeapNumber[by]);
    if (n === undefined) continue;
    if (numbers.includes(n)) errors.push({ path: pointer(path, i), message: "each number once" });
    numbers.push(n);
  }
  return numbers;
}

function readShares(value: unknown, by: HeapsBy, errors: SceneError[]): number[] {
  if (value === undefined) return [1, 1];
  const path = pointer(at, "shares");
  const shares = (array(value, path, errors, 2, maxHeaps) ?? []).flatMap(
    (item, i) => integer(item, pointer(path, i), errors, 1, maxShare) ?? [],
  );
  if (by === "product" && shares.some((share) => share !== 1)) {
    errors.push({ path, message: "1 for every heap of a product" });
  }
  if (shares.length > 1 && [2, 3, 5, 7].some((d) => shares.every((share) => share % d === 0))) {
    errors.push({ path, message: "shares that no number above 1 goes into" });
  }
  return shares;
}

function readNames(value: unknown, heaps: number, errors: SceneError[]): string[] | null {
  if (value === undefined) return null;
  const path = pointer(at, "names");
  const what = `a name of 1 to ${maxName} characters`;
  return (array(value, path, errors, heaps, heaps) ?? []).flatMap(
    (item, i) =>
      string(item, pointer(path, i), errors, new RegExp(`^.{1,${maxName}}$`, "u"), what) ?? [],
  );
}

/** The cards a tap writes under: those the operation names, or every one. */
function readWrites(value: unknown, numbers: readonly number[], errors: SceneError[]) {
  if (value === undefined) return null;
  const path = "/operations/write";
  const of = object(value, path, errors, [], ["of"])?.of;
  if (of === undefined) return numbers;
  const named = array(of, pointer(path, "of"), errors, 1, numbers.length) ?? [];
  named.forEach((n, i) => {
    if (!isWhole(n) || !numbers.includes(n) || named.indexOf(n) !== i) {
      errors.push({ path: pointer(pointer(path, "of"), i), message: "a card's number, once" });
    }
  });
  return numbers.filter((n) => named.includes(n));
}

/** What a goal needs of the cards: one answer, whichever way they are laid. */
function answerOf(scene: Omit<HeapsScene, "answer">, errors: SceneError[]): number | null {
  const { goal, right, by } = scene;
  if (goal === null) return null;
  const path = pointer(at, "cards");
  if (scene.many) {
    errors.push({ path, message: `cards that fall into the heaps ${maxRight} ways at most` });
    return null;
  }
  const answers = new Set(
    right.map((laying) =>
      goal.of === "left"
        ? sumOf(gone(scene, laying))
        : (madeOf(by, laying[goal.heap - 1] ?? []) as number),
    ),
  );
  const [answer] = answers;
  if (answer === undefined) {
    errors.push({ path, message: "cards that fall into the heaps once those that go are gone" });
    return null;
  }
  if (answers.size > 1) {
    errors.push({ path, message: "cards that answer the goal in one way alone" });
    return null;
  }
  return answer;
}

/** What the operations and the goal need beside them. */
function checkPlays(scene: HeapsScene, written: boolean, errors: SceneError[]): void {
  const say = (path: string, message: string) => errors.push({ path, message });
  const { writes, puts, chooses, asides, goal, leave } = scene;
  if ([writes !== null, puts, chooses].filter(Boolean).length > 1) {
    say("/operations", "one of write, put and choose: a tap on a card does one thing");
  }
  if (written && writes !== null) say("/heaps/written", "left out beside write");
  if (chooses && leave !== 1) say("/operations/choose", "one card that goes");
  if (chooses && goal?.of === "heap") say("/operations/choose", "a goal that asks the card left");
  if (asides && leave !== 1) say("/operations/aside", "one card that goes");
  if (goal?.of === "left" && leave === 0) say("/goal/heaps_value/of", "a card at least that goes");
}

function readGoal(value: unknown, heaps: number, errors: SceneError[]): HeapsScene["goal"] {
  const goal = readAsks(value, "heaps_value", heapsAsks, errors, ["heap"]);
  if (goal === null) return null;
  const path = "/goal/heaps_value/heap";
  const { heap } = goal.members;
  if (goal.of === "left") {
    if (heap !== undefined)
      errors.push({ path, message: "left out where the goal asks what goes" });
    return { of: goal.of, heap: 1 };
  }
  const named = heap === undefined ? 1 : integer(heap, path, errors, 1, heaps);
  return { of: goal.of, heap: named ?? 1 };
}

/**
 * A scene of heaps read, or every error it names: of its form, or of its numbers — cards that fall
 * into no such heaps, or that answer the goal in two ways.
 */
export function readHeaps(input: unknown): Read<HeapsScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["heaps"], ["operations", "goal"]);
  const may = ["shares", "leave", "names", "written"];
  const members: Members | undefined = root && object(root.heaps, at, errors, ["cards", "by"], may);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const by = heapsBy.find((one) => one === members.by);
  if (by === undefined) {
    errors.push({ path: pointer(at, "by"), message: `one of ${heapsBy.join(", ")}` });
    return { ok: false, errors };
  }
  const numbers = readCards(members.cards, by, errors);
  const shares = readShares(members.shares, by, errors);
  const { leave: told = 1, written = false } = members;
  const leave = integer(told, pointer(at, "leave"), errors, 0, maxLeave) ?? 1;
  const names = readNames(members.names, shares.length, errors);
  if (typeof written !== "boolean") {
    errors.push({ path: pointer(at, "written"), message: "true or false" });
  }
  const plays = readPlays(root.operations, ["put", "choose", "aside"], errors, ["write"]);
  const writes = readWrites(plays.write, numbers, errors);
  const goal = readGoal(root.goal, shares.length, errors);
  if (numbers.length - leave < shares.length) {
    errors.push({ path: pointer(at, "cards"), message: "a card at least for every heap" });
  }
  if (errors.length > 0) return { ok: false, errors };
  const right = rightOf({ numbers, by, shares }, leave);
  const scene = {
    mode: "heaps" as const,
    numbers,
    by,
    shares,
    leave,
    names,
    under: written === true || writes !== null,
    writes,
    puts: plays.put !== undefined,
    chooses: plays.choose !== undefined,
    asides: plays.aside !== undefined,
    goal,
    right: right.slice(0, maxRight),
    many: right.length > maxRight,
  };
  const whole: HeapsScene = { ...scene, answer: answerOf(scene, errors) };
  checkPlays(whole, written === true, errors);
  return readAs(whole, errors);
}
