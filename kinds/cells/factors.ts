// A number split into primes on a tree, and the primes gathered into the numbers of a row of trays,
// as "two numbers below 30 make 546, which are they?" is solved. The scene's sheet is the row of
// trays, a cell each. A split takes one prime of the row 2, 3, 5, 7, 11, 13 out of the one leaf that
// is not prime yet, so the tree has one such leaf at most, and once every leaf is prime each goes
// into a tray. Which prime was split off first, and which tray a number stands in, are no part of
// the state: the leaves are a set, and the trays too, so a step of a lesson accepts the primes shared
// out whatever way the learner came to it. The panel keeps the order for the eye.
import { integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import type { Sheet, State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const FACTORS = "factors";

/** The primes a leaf is split by, in the order of the panel's row. */
export const splitPrimes = [2, 3, 5, 7, 11, 13] as const;

/** The least and the greatest number on the tree, the most primes it falls into, and the trays. */
export const minTree = 4;
export const maxTree = 10_000;
export const maxTreeLeaves = 7;
export const maxTrays = 4;

export interface FactorsOptions {
  /** The number at the top of the tree. */
  readonly number: number;
  /** Its primes, ascending, each as often as it divides the number. */
  readonly primes: readonly number[];
  /** How many trays the scene has, the cells of its sheet; none on a sheet of one, the tree alone. */
  readonly trays: number;
  /** The bound each number stays below, where the scene gives one. */
  readonly below?: number;
  /** Whether no number may end in 0. */
  readonly noZero?: true;
  /** Whether the numbers follow one another, as 14, 15, 16. */
  readonly inRow?: true;
  /** What the numbers add up to, where the scene tells it. */
  readonly sum?: number;
}

/** The tree and the trays of a state: every leaf, ascending, and each tray's primes. */
export interface Grown {
  /** The leaves of the tree, those in a tray too; one of them may be not prime yet. */
  readonly leaves: readonly number[];
  /** The primes of each tray that holds any, ascending, the trays by the number they make. */
  readonly trays: readonly (readonly number[])[];
}

/** The number a tray's primes make. */
export const productOf = (primes: readonly number[]): number =>
  primes.reduce((product, prime) => product * prime, 1);

/** What numbers add up to. */
const sumOf = (numbers: readonly number[]): number =>
  numbers.reduce((sum, number) => sum + number, 0);

/** The primes of a whole number from 2 up, ascending, each as often as it divides it. */
export function primesOf(number: number): readonly number[] {
  const primes: number[] = [];
  let rest = number;
  for (let by = 2; by * by <= rest; by += 1) {
    while (rest % by === 0) {
      primes.push(by);
      rest /= by;
    }
  }
  return rest > 1 ? [...primes, rest] : primes;
}

const ascending = (numbers: readonly number[]): readonly number[] =>
  [...numbers].sort((a, b) => a - b);

/** The list without one of a number it holds. */
function without(numbers: readonly number[], number: number): readonly number[] {
  const at = numbers.indexOf(number);
  return at === -1 ? numbers : [...numbers.slice(0, at), ...numbers.slice(at + 1)];
}

/** What of a list is left once another is taken out of it, or undefined where it lacks a part of it. */
function less(numbers: readonly number[], taken: readonly number[]): readonly number[] | undefined {
  let left = numbers;
  for (const number of taken) {
    if (!left.includes(number)) return undefined;
    left = without(left, number);
  }
  return left;
}

const same = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((number, i) => number === b[i]);

/** The trays as the state has them: the empty ones left out, by the numbers they make. */
const settledTrays = (trays: readonly (readonly number[])[]): readonly (readonly number[])[] =>
  trays
    .filter((tray) => tray.length > 0)
    .map(ascending)
    // Two trays that make one number hold the same primes, so the order is one.
    .sort((a, b) => productOf(a) - productOf(b));

/** The leaf that is not prime yet; undefined once the tree is done. */
export const openLeaf = (options: FactorsOptions, grown: Grown): number | undefined =>
  grown.leaves.length === options.primes.length
    ? undefined
    : grown.leaves.find((leaf) => primesOf(leaf).length > 1);

/** The primes on the tree that lie in no tray, ascending. */
export const freeLeaves = (grown: Grown): readonly number[] =>
  less(grown.leaves, grown.trays.flat()) ?? [];

const wholes = (value: unknown): readonly number[] | undefined =>
  Array.isArray(value) && value.every((item) => Number.isSafeInteger(item) && item > 1)
    ? (value as readonly number[])
    : undefined;

/**
 * The tree and the trays a state keeps, or undefined where its member is none of the scene's: a
 * state reported from outside the kind may hold one.
 */
export function grownOf(options: FactorsOptions, state: State): Grown | undefined {
  const value = state[FACTORS];
  if (!isObject(value)) return undefined;
  const leaves = wholes(value.leaves);
  const lists = Array.isArray(value.trays) ? value.trays.map(wholes) : [undefined];
  const trays = lists.flatMap((tray) => (tray === undefined ? [] : [tray]));
  if (
    leaves === undefined ||
    trays.length < lists.length ||
    trays.length > options.trays ||
    trays.some((tray) => tray.length === 0)
  ) {
    return undefined;
  }
  const open = leaves.filter((leaf) => primesOf(leaf).length > 1);
  const whole = same(ascending(leaves.flatMap(primesOf)), options.primes);
  // A tray fills once every leaf is prime, each of its primes a leaf of its own.
  const gathered = trays.length === 0 || open.length === 0;
  const settled =
    same(leaves, ascending(leaves)) &&
    settledTrays(trays).every((tray, i) => same(tray, trays[i] ?? []));
  return whole && open.length < 2 && gathered && settled && less(leaves, trays.flat()) !== undefined
    ? { leaves, trays }
    : undefined;
}

/**
 * The places, among the trays as the state has them, of those whose number breaks the scene's rule:
 * one at its bound or past it, one that ends in 0, or one that is the whole sum or more, which no
 * further prime mends; and every one where the primes are all shared out and the numbers do not
 * follow one another, or add up to another sum.
 */
export function brokenTrays(options: FactorsOptions, grown: Grown): ReadonlySet<number> {
  const numbers = grown.trays.map(productOf);
  const broken = numbers.flatMap((number, i) =>
    (options.below !== undefined && number >= options.below) ||
    (options.noZero === true && number % 10 === 0) ||
    (options.sum !== undefined && number >= options.sum)
      ? [i]
      : [],
  );
  const shared = numbers.length === options.trays && freeLeaves(grown).length === 0;
  const apart =
    options.inRow === true &&
    numbers.some((number, i) => i > 0 && number !== (numbers[i - 1] ?? 0) + 1);
  const unequal = options.sum !== undefined && sumOf(numbers) !== options.sum;
  return new Set(shared && (apart || unequal) ? numbers.keys() : broken);
}

/**
 * Every way to share the primes out among the trays with none left empty, each its trays as a state
 * has them, by the primes put one after another: a few dozen, two ways that differ in which tray a
 * number stands in being one.
 */
export function sharings(options: FactorsOptions): readonly (readonly (readonly number[])[])[] {
  let ways = new Map<string, readonly (readonly number[])[]>([["", []]]);
  for (const prime of options.primes) {
    const next = new Map<string, readonly (readonly number[])[]>();
    for (const trays of ways.values()) {
      const more = trays.length < options.trays ? [...trays, []] : trays;
      more.forEach((tray, i) => {
        const way = settledTrays(more.map((other, j) => (i === j ? [...tray, prime] : other)));
        next.set(way.map(productOf).join(), way);
      });
    }
    ways = next;
  }
  return [...ways.values()].filter((trays) => trays.length === options.trays);
}

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const grownJson = (leaves: readonly number[], trays: readonly (readonly number[])[]): Json => ({
  leaves: [...ascending(leaves)],
  trays: settledTrays(trays).map((tray) => [...tray]),
});

const taken = (
  state: State,
  leaves: readonly number[],
  trays: readonly (readonly number[])[],
): Played<State> => ({ ok: true, state: { ...state, [FACTORS]: grownJson(leaves, trays) } });

/** A prime put into a tray, named by the primes it holds, none for an empty one, or taken back. */
function gather(options: FactorsOptions, state: State, grown: Grown, move: unknown): Played<State> {
  const o = isObject(move) ? move : {};
  const [into, from] = [o.to, o.from];
  const list = into ?? from;
  const names = Object.keys(o);
  const [prime] = wholes([o.prime]) ?? [];
  const held = wholes(list);
  if (prime === undefined || held === undefined || names.length !== 2 || into === from) {
    return refuse("not-a-move");
  }
  if (openLeaf(options, grown) !== undefined) return refuse("tree-first");
  const primes = ascending(held);
  const at = grown.trays.findIndex((tray) => same(tray, primes));
  const tray = grown.trays[at];
  const others = grown.trays.filter((_, i) => i !== at);
  if (into === undefined) {
    if (tray?.includes(prime) !== true) return refuse("not-in-tray");
    return taken(state, grown.leaves, [...others, without(tray, prime)]);
  }
  if (!freeLeaves(grown).includes(prime)) return refuse("no-leaf");
  if (primes.length > 0 && tray === undefined) return refuse("no-tray");
  if (primes.length === 0 && grown.trays.length === options.trays) return refuse("no-empty-tray");
  return taken(state, grown.leaves, [...others, [...primes, prime]]);
}

/** The tree done and numbers laid in the trays at once, as a lesson's fork supposes them. */
function suppose(options: FactorsOptions, state: State, move: unknown): Played<State> {
  const numbers = wholes(move);
  if (numbers === undefined || numbers.length === 0 || numbers.length > options.trays) {
    return refuse("not-a-move");
  }
  const trays = numbers.map((number) => (number > options.number ? [number] : primesOf(number)));
  return less(options.primes, trays.flat()) === undefined
    ? refuse("not-its-primes")
    : taken(state, options.primes, trays);
}

const prime = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 2,
  maximum: maxTree,
});

const primeList = (description: string, minItems: number): Schema => ({
  description,
  type: "array",
  items: prime("A prime."),
  minItems,
  maxItems: maxTreeLeaves,
});

const rules = { below: "below", noZero: "no_zero", inRow: "in_row", sum: "sum" } as const;

/** Whether a sheet is cells alone: nothing cut out, laid, painted or numbered. */
const bare = (sheet: Sheet): boolean => {
  const { rows: _r, cols: _c, holes, walls, marks, ...more } = sheet;
  return holes.size + walls.size + marks.size + Object.keys(more).length === 0;
};

export const factors: Operation<FactorsOptions> = {
  name: FACTORS,
  schema: {
    options: {
      description: `A number split into its primes on a tree, one prime at a time, and the primes gathered into the numbers of the trays. The sheet is the row of trays: one row of 2 to ${maxTrays} cells, with nothing on them, or a single cell for the tree alone, with no tray.`,
      type: "object",
      properties: {
        number: {
          description: `The number at the top of the tree, not prime, of ${maxTreeLeaves} primes at most; no two of them are past ${splitPrimes[splitPrimes.length - 1]}, the last prime a leaf is split by.`,
          type: "integer",
          minimum: minTree,
          maximum: maxTree,
        },
        [rules.below]: {
          description: "The rule of the trays: each number is less than this.",
          type: "integer",
          minimum: 3,
          maximum: maxTree,
        },
        [rules.noZero]: {
          description: "The rule of the trays: no number ends in 0.",
          const: true,
        },
        [rules.inRow]: {
          description: "The rule of the trays: the numbers follow one another, as 14, 15 and 16.",
          const: true,
        },
        [rules.sum]: {
          description: "The rule of the trays: the numbers add up to this.",
          type: "integer",
          minimum: minTree,
          maximum: maxTree,
        },
      },
      required: ["number"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of three: the leaf that is not prime yet split into a prime and what is left; a prime put into a tray or taken back, once every leaf is prime; or the tree done and the trays filled at once, as a fork's option supposes them.",
      type: "object",
      properties: {
        split: {
          description: "The prime split off, one that goes in.",
          enum: [...splitPrimes],
        },
        gather: {
          description: "A prime put into a tray, to, or taken back, from.",
          type: "object",
          properties: {
            prime: prime("The prime, a leaf of the tree."),
            to: primeList("The primes the tray holds before it, none for an empty tray.", 0),
            from: primeList("The primes the tray holds, the one taken back among them.", 1),
          },
          required: ["prime"],
          minProperties: 2,
          maxProperties: 2,
          unevaluatedProperties: false,
        },
        suppose: {
          description:
            "The numbers in the trays, each made of primes of the tree; the primes over stay on the tree.",
          type: "array",
          items: { description: "A number.", type: "integer", minimum: 2, maximum: maxTree },
          minItems: 1,
          maxItems: maxTrays,
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: FACTORS,
      schema: {
        description:
          "The tree and the trays, as sets: neither which prime was split off first nor which tray a number stands in is told.",
        type: "object",
        properties: {
          leaves: primeList(
            "The leaves of the tree, ascending, those in a tray among them; one may be not prime yet.",
            1,
          ),
          trays: {
            description:
              "The primes of each tray that holds any, the trays by the numbers they make, the least first.",
            type: "array",
            items: primeList("The primes of a tray, ascending.", 1),
            maxItems: maxTrays,
          },
        },
        required: ["leaves", "trays"],
        unevaluatedProperties: false,
      },
    },
  },

  flat: true,
  // The tree stands over the trays and takes the panel: the flat panel lays it alone.
  flatApart: [
    ...["overlay", "choose", "step", "path", "cut", "paper", "polyomino", "strip", "card"],
    ...["pile", "fill", "candidates", "count_from", "lay_on", "walk_option"],
  ].map((name) => ({
    name,
    why: "the sheet is the row of trays under the tree, and the flat panel lays the tree alone",
  })),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["number"], Object.values(rules));
    if (o === undefined) return undefined;
    const at = pointer(path, "number");
    const number = integer(o.number, at, errors, minTree, maxTree);
    const primes = number === undefined ? [] : primesOf(number);
    const last = splitPrimes[splitPrimes.length - 1] as number;
    if (number !== undefined && primes.length === 1) {
      errors.push({
        path: at,
        message: "a number that is not prime: the tree would split nothing",
      });
    } else if (primes.length > maxTreeLeaves) {
      errors.push({ path: at, message: `a number of ${maxTreeLeaves} primes at most` });
    } else if (primes.filter((p) => p > last).length > 1) {
      errors.push({
        path: at,
        message: `a number with one prime past ${last} at most: no leaf is split by more`,
      });
    }
    const belowAt = pointer(path, rules.below);
    const below = o.below === undefined ? undefined : integer(o.below, belowAt, errors, 3, maxTree);
    const sumAt = pointer(path, rules.sum);
    const sum = o.sum === undefined ? undefined : integer(o.sum, sumAt, errors, minTree, maxTree);
    for (const flag of [rules.noZero, rules.inRow]) {
      if (o[flag] !== undefined && o[flag] !== true) {
        errors.push({ path: pointer(path, flag), message: "true, or left out" });
      }
    }
    if (sheet.rows !== 1 || sheet.cols > maxTrays || !bare(sheet)) {
      errors.push({
        path,
        message: `the sheet is the row of trays: one row of 2 to ${maxTrays} cells, with nothing on them, or one cell for no tray`,
      });
    }
    if (errors.length > before || number === undefined) return undefined;
    return {
      number,
      primes,
      trays: sheet.cols === 1 ? 0 : sheet.cols,
      ...(below === undefined ? {} : { below }),
      ...(o[rules.noZero] === true ? { noZero: true as const } : {}),
      ...(o[rules.inRow] === true ? { inRow: true as const } : {}),
      ...(sum === undefined ? {} : { sum }),
    };
  },

  // Only the flat panel lays a tree, and alone.
  bind(options, { flat, options: offered }, path, errors) {
    if (flat !== true) {
      errors.push({ path, message: "a tree on the table: only a scene seen flat lays one" });
    } else if (offered !== undefined) {
      errors.push({
        path,
        message: "a tree beside a task's options: the flat panel lays the tree alone",
      });
    } else return options;
    return undefined;
  },

  start: (_sheet, options) => grownJson([options.number], []),

  play(_sheet, options, state, move) {
    const o = isObject(move) ? move : {};
    const [name, more] = Object.keys(o);
    if (name === undefined || more !== undefined) return refuse("not-a-move");
    if (name === "suppose") return suppose(options, state, o.suppose);
    const grown = grownOf(options, state);
    if (grown === undefined) return refuse("no-tree");
    if (name === "gather") return gather(options, state, grown, o.gather);
    if (name !== "split") return refuse("not-a-move");
    const by = splitPrimes.find((p) => p === o.split);
    if (by === undefined) return refuse("not-a-move");
    const open = openLeaf(options, grown);
    if (open === undefined) return refuse("all-prime");
    if (open % by !== 0) return refuse("not-a-factor");
    return taken(state, [...without(grown.leaves, open), by, open / by], []);
  },

  // A supposition jumps to a state the learner's own moves reach, so the search tries none.
  moves(_sheet, options, state) {
    const grown = grownOf(options, state);
    if (grown === undefined) return [];
    const open = openLeaf(options, grown);
    if (open !== undefined) {
      return splitPrimes.filter((p) => open % p === 0).map((split) => ({ split }));
    }
    const trays = [...new Map(grown.trays.map((tray) => [productOf(tray), tray])).values()];
    const into = grown.trays.length < options.trays ? [...trays, []] : trays;
    return [
      ...[...new Set(freeLeaves(grown))].flatMap((p) =>
        into.map((tray) => ({ gather: { prime: p, to: [...tray] } })),
      ),
      ...trays.flatMap((tray) =>
        [...new Set(tray)].map((p) => ({ gather: { prime: p, from: [...tray] } })),
      ),
    ];
  },
};

/** The scene's tree, or undefined with an error where the scene allows none. */
function treeOf(
  operations: ReadonlyMap<string, unknown>,
  path: string,
  errors: SceneError[],
): FactorsOptions | undefined {
  if (!operations.has(FACTORS)) {
    errors.push({ path, message: "the scene allows no operation factors, so it has no tree" });
  }
  return operations.get(FACTORS) as FactorsOptions | undefined;
}

/** Every leaf of the tree is prime; the key is the fewest splits. */
export const factorsDone: Goal<{ readonly tree?: FactorsOptions }> = {
  name: "factors_done",
  schema: {
    description:
      "Every leaf of the tree is prime; the key is the fewest splits. The scene allows the operation factors.",
    type: "object",
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const o = object(value, path, errors, []);
    const tree = treeOf(operations, path, errors);
    if (o === undefined || !operations.has(FACTORS)) return undefined;
    return tree === undefined ? {} : { tree };
  },
  meets(_sheet, { tree }, state) {
    const grown = tree === undefined ? undefined : grownOf(tree, state);
    return tree !== undefined && grown !== undefined && openLeaf(tree, grown) === undefined;
  },
};

const asked = ["largest", "smallest", "sum"] as const;

export interface FactorsGatherOptions {
  readonly tree?: FactorsOptions;
  /** The primes of each tray in the one sharing-out that keeps the rule. */
  readonly trays: readonly (readonly number[])[];
  /** How many ways the primes are shared out, the rule aside. */
  readonly ways: number;
  readonly number?: (typeof asked)[number];
}

/**
 * Every prime lies in a tray, none is empty and the numbers keep the scene's rule, which one way
 * alone does; the key is the fewest moves, or the largest or the smallest of the numbers, or their
 * sum.
 */
export const factorsGather: Goal<FactorsGatherOptions> = {
  name: "factors_gather",
  schema: {
    description:
      "Every prime of the tree lies in a tray, no tray is empty, so no number is 1, and the numbers keep the scene's rule; the scene is refused where no way to share the primes out keeps it, or more than one. The key is the fewest moves, or, where number asks one, the largest or the smallest of the numbers, or their sum, read off the ways to share the primes out. The scene allows the operation factors.",
    type: "object",
    properties: {
      number: {
        description: "The number asked: one of the numbers, or their sum.",
        enum: [...asked],
      },
    },
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["number"]);
    const number =
      o?.number === undefined
        ? undefined
        : string(o.number, pointer(path, "number"), errors, asked, `one of ${asked.join(", ")}`);
    const tree = treeOf(operations, path, errors);
    if (o === undefined || errors.length > before) return undefined;
    // A tree that does not read has its own errors alone.
    if (tree === undefined) return { trays: [], ways: 0 };
    if (tree.trays === 0) {
      errors.push({
        path,
        message: "primes gathered with no tray: a sheet of one cell has the tree alone",
      });
      return undefined;
    }
    const ways = sharings(tree);
    const kept = ways.filter(
      (trays) => brokenTrays(tree, { leaves: tree.primes, trays }).size === 0,
    );
    const [trays] = kept;
    if (trays === undefined || kept.length > 1) {
      const said = kept.slice(0, 3).map((way) => way.map(productOf).join(" × "));
      errors.push({
        path,
        message:
          trays === undefined
            ? `no way to share the ${tree.primes.length} primes out among ${tree.trays} trays keeps the rule`
            : `more than one way to share the primes out keeps the rule: ${said.join(", ")}${kept.length > 3 ? ", …" : ""}`,
      });
      return undefined;
    }
    return {
      tree,
      trays,
      ways: ways.length,
      ...(number === undefined ? {} : { number: number as (typeof asked)[number] }),
    };
  },
  meets(_sheet, { tree, trays }, state) {
    const grown = tree === undefined ? undefined : grownOf(tree, state);
    return (
      grown !== undefined &&
      grown.trays.length === trays.length &&
      grown.trays.every((tray, i) => same(tray, trays[i] ?? []))
    );
  },
  asks(_sheet, { trays, ways, number }) {
    if (number === undefined) return { key: "fewest" };
    const numbers = trays.map(productOf);
    const asks = {
      largest: numbers[numbers.length - 1] as number,
      smallest: numbers[0] as number,
      sum: sumOf(numbers),
    };
    return {
      key: "value",
      value: asks[number],
      witness: { trays: trays.map((tray) => [...tray]), numbers, ways },
    };
  },
};
