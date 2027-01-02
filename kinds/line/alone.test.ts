// The operations of line with a picture of their own: each key held to a count that knows nothing
// of how the kind comes to it — every row added up, every way walked, every cut tried, every order
// of the cards —, the states their graphs hold, what their scenes refuse, a state that is none of
// theirs, and the parts their pictures have.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { prove } from "../../cores/search.ts";
import { aloneGoals, aloneNames } from "./alone.ts";
import { aloneOf, aloneParts, runsOf } from "./aloneParts.ts";
import { closing, endOf, laidOf, squaresOf, wayOf } from "./axes.ts";
import { type BesideOptions, cardsOf, fits, mostRows, type Rule, rowsOf } from "./beside.ts";
import { limit, line } from "./index.ts";
import type { Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { parts } from "./parts.ts";
import { cutOf, cutOnce, fewestCuts, longest, mostAfter, mostPlace, pieceCount } from "./stack.ts";
import { rowOf, type ZeroOptions } from "./zero.ts";

type Name = keyof typeof aloneGoals;
const given = (name: Name, options: Json, goal?: Json): Json => ({
  line: { places: 2 },
  operations: { [name]: options },
  ...(goal === undefined ? {} : { goal: { [aloneGoals[name]]: goal } }),
});

function read(scene: Json): Scene {
  const result = line.read(scene);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.scene;
}

/** What a scene is refused for, each error its path and its message. */
function errors(scene: Json): readonly string[] {
  const result = line.read(scene);
  return result.ok ? [] : result.errors.map(({ path, message }) => `${path}: ${message}`);
}

const key = (scene: Json): unknown => {
  const proof = prove(line, scene, "0");
  return "key" in proof ? proof.key : proof;
};

/** The state a scene's moves lead to, or the reason the last of them is refused for. */
function played(scene: Scene, ...moves: readonly Json[]): State | string {
  let state = line.start(scene);
  const { name } = aloneOf(scene) as { name: string };
  for (const move of moves) {
    const next = line.play(scene, state, { [name]: move }, { version: 0, seed: "0" });
    if (!next.ok) return next.reason;
    state = next.state;
  }
  return state;
}

const optionsOf = <T>(scene: Scene): T => aloneOf(scene)?.options as T;

/** How many states a scene's graph holds, and that it stays within the kind's limits. */
function states(scene: Json): number {
  const proof = prove(line, scene, "0");
  if (!("graph" in proof)) throw new Error(JSON.stringify(proof));
  return proof.graph.nodes.length;
}

describe("a row through zero", () => {
  test("has the key every row added up gives, for each first number and step", () => {
    let scenes = 0;
    for (const first of [-1, -2, -3, -5, -6, -12, -25, -50]) {
      for (const by of [1, 2, 3, 5, 10]) {
        if ((-2 * first) % by !== 0) continue;
        const partner = (-2 * first) / by + 1;
        if (partner < 3 || partner > 57) continue;
        for (const past of [0, 1, 2, 3]) {
          const places = partner + past;
          const row = Array.from({ length: places }, (_, i) => first + i * by);
          const sum = row.reduce((total, n) => total + n, 0);
          const of = { first, by, places };
          expect(key(given("zero", of, { of: "sum" }))).toBe(sum);
          const led = { first, by, places: partner, room: partner + 3 };
          scenes += 1;
          // A row that makes the sum before it is led on leaves nothing to do.
          if (past === 0) {
            expect(errors(given("zero", led, { of: "last", sum }))).toHaveLength(1);
            continue;
          }
          expect(key(given("zero", led, { of: "last", sum }))).toBe(row.at(-1));
          expect(key(given("zero", led, { of: "count", sum }))).toBe(places);
        }
      }
    }
    expect(scenes).toBeGreaterThan(60);
  });

  test("stays within the kind's limit of states at its largest", () => {
    // Five pairs, each in or out, and two ends; a long row has its pairs in or out at once.
    expect(states(given("zero", { first: -5, places: 11, room: 12 }, { of: "last", sum: 6 }))).toBe(
      64,
    );
    expect(
      states(given("zero", { first: -28, places: 57, room: 60 }, { of: "count", sum: 29 })),
    ).toBe(8);
  });

  test("is refused where its numbers do not pair, or go past its room", () => {
    expect(errors(given("zero", { first: -3, places: 5 }))).toEqual([
      "/operations/zero/places: at least 7 numbers, as far as 3, the partner of the first",
    ]);
    expect(errors(given("zero", { first: -3, places: 8, room: 7 }))).toEqual([
      "/operations/zero/room: room for its 8 numbers",
    ]);
    expect(errors(given("zero", { first: -6, places: 17 }))).toEqual([
      "/operations/zero/places: at most 16 numbers of a row drawn with its middle left out, 3 past 6",
    ]);
    expect(errors(given("zero", { first: -6, places: 13, room: 17 }))[0]).toContain(
      "/room: at most",
    );
    expect(errors(given("zero", { first: 1, places: 3, write: false })).length).toBe(2);
    expect(errors(given("zero", 3))).toHaveLength(1);
  });

  test("asks a sum of a row that stands, and the rest of a sum it can make", () => {
    const row = { first: -2, places: 5, room: 8 };
    expect(errors(given("zero", row, { of: "sum" }))[0]).toContain("not led on");
    expect(errors(given("zero", row, { of: "last" }))[0]).toContain("told where last or count");
    expect(errors(given("zero", row, { of: "sum", sum: 3 }))[0]).toContain("told where last");
    expect(errors(given("zero", row, { of: "count", sum: 5 }))[0]).toContain(
      "a sum the row makes once it is led on",
    );
    expect(errors(given("zero", row, 3))).toHaveLength(1);
  });

  test("meets no goal on a fork's option that counts some of its numbers", () => {
    const scene = read(given("zero", { first: -2, places: 5, room: 9 }, { of: "count", sum: 12 }));
    const met = (count: string, places: number) =>
      line.meets(scene, played(scene, { suppose: { places, count } }) as State);
    expect([met("all", 8), met("all", 7), met("no-zero", 8), met("tail", 8)]).toEqual([
      ...[true, false, false, false],
    ]);
  });

  test("reads no row off a state that is none of the scene's", () => {
    const options = optionsOf<ZeroOptions>(read(given("zero", { first: -2, places: 5, room: 7 })));
    for (const zero of [undefined, null, { places: 4, out: [] }, { places: 8, out: [] }]) {
      const state = { posts: [], ...(zero === undefined ? {} : { zero }) } as State;
      expect(rowOf(options, state)).toBeUndefined();
    }
    const odd = { posts: [], zero: { places: 5, out: [9, 2, 1], counted: "some" } } as State;
    expect(rowOf(options, odd)).toEqual({ places: 5, out: [1, 2] });
  });
});

describe("steps on two lines", () => {
  /** The fewest steps after which some signs bring a way home, by every way of turning them. */
  function home(steps: readonly number[]): number | undefined {
    for (let n = 2; n <= steps.length; n++) {
      for (let signs = 0; signs < 2 ** n; signs++) {
        let [x, y] = [0, 0];
        for (let i = 0; i < n; i++) {
          const length = (steps[i] as number) * (Math.floor(signs / 2 ** i) % 2 === 0 ? 1 : -1);
          if (i % 2 === 0) x += length;
          else y += length;
        }
        if (x === 0 && y === 0) return n;
      }
    }
    return undefined;
  }

  test("have the fewest to come home that every way of turning them gives", () => {
    const ways = [
      [1, 2, 3, 4, 5, 6, 7, 8],
      [1, 1, 1, 1],
      [2, 1, 2, 1, 2],
      [1, 2, 1, 4, 2, 2, 3],
      [3, 1, 1, 1, 2, 3],
      [1, 2, 3, 4, 5],
    ];
    for (const steps of ways) {
      const asked = given("axes", { steps, walked: 1 }, { of: "fewest" });
      const fewest = home(steps);
      if (fewest === undefined) {
        expect(errors(asked)).toEqual([
          "/goal/axes_value/of: steps that may lead back where the way began",
        ]);
      } else expect(key(asked), String(steps)).toBe(fewest);
    }
    expect(closing([1, 3, 5])).toBeUndefined();
    expect(closing([1, 3, 5, 7])).toEqual([1, -3, -5, 7]);
  });

  test("end where a walk over the squares ends, each step turned or not", () => {
    for (const back of [[], [1], [2, 3], [1, 4], [3, 4, 5]]) {
      const steps = [3, 1, 4, 1, 5, 2];
      const from = [2, -3] as const;
      let [x, y] = from as readonly [number, number];
      steps.forEach((length, i) => {
        const sign = back.includes(i + 1) ? -1 : 1;
        if (i % 2 === 0) x += sign * length;
        else y += sign * length;
      });
      const scene = given("axes", { steps, back, from, turn: "none", walked: 0 }, { of: "end" });
      expect(key(scene)).toEqual([x, y]);
    }
  });

  test("stay within the kind's limits at the most steps", () => {
    const scene = { steps: [1, 1, 2, 1, 1, 2, 3, 1, 1, 1], walked: 0 };
    // Each walked step turned or not: 1 + 2 + 4 + … + 1,024.
    expect(states(given("axes", scene, { of: "fewest" }))).toBe(2047);
  });

  test("keep within forty squares whichever of them are turned", () => {
    expect(errors(given("axes", { steps: [10, 1, 11, 1] }))).toEqual([
      "/operations/axes/steps: a way that stays on 40 squares each way, whichever steps are turned, not 42",
    ]);
    expect(errors(given("axes", { steps: [10, 1, 11, 1], turn: "up", back: [3] }))).toEqual([]);
    const scene = read(given("axes", { steps: [3, 2, 3, 2], turn: "across", back: [4] }));
    expect(squaresOf(optionsOf(scene))).toEqual({ low: [-6, 0], high: [6, 2] });
  });

  test("are refused beside what a scene that sorts them has not", () => {
    const steps = [1, 2, 3, 4];
    expect(errors(given("axes", { steps, sort: true, write: true, walked: 4 }))).toEqual([
      "/operations/axes/write: steps and sort alone where the learner sorts the steps",
      "/operations/axes/walked: steps and sort alone where the learner sorts the steps",
    ]);
    expect(errors(given("axes", { steps, sort: true }, { of: "end" }))[0]).toContain("walked");
    expect(errors(given("axes", { steps, walked: 4 }, { of: "fewest" }))[0]).toContain("lead back");
    // The goal is never met before the learner does anything.
    expect(errors(given("axes", { steps, turn: "none" }, { of: "end" }))[0]).toContain(
      `at most ${steps.length - 1} steps walked`,
    );
    const back = { steps: [1, 1, 1, 1], back: [3, 4] };
    expect(errors(given("axes", back, { of: "fewest" }))[0]).toContain("not back where it began");
    expect(errors(given("axes", { ...back, back: [3] }, { of: "fewest" }))).toEqual([]);
    const home = given("axes", { steps: [1, 1, 1, 1, 1], walked: 5 }, { of: "fewest" });
    expect(errors(home)[0]).toContain("at most 4 steps walked at the start");
    expect(
      errors(given("axes", { steps, turn: "left", back: [5], from: [0], reach: 0 })),
    ).toHaveLength(4);
    expect(errors(given("axes", 1))).toHaveLength(1);
    expect(errors(given("axes", { steps, turn: "none" }, 1))).toHaveLength(1);
  });

  test("meet their end only where a fork's option stands on it", () => {
    const scene = read(
      given(
        "axes",
        { steps: [1, 2, 3, 4, 5, 6], walked: 2, back: [3, 4], turn: "none", reach: 5 },
        { of: "end" },
      ),
    );
    const met = (...moves: readonly Json[]) => line.meets(scene, played(scene, ...moves) as State);
    expect(met({ suppose: [3, 4] })).toBe(true);
    expect(met({ suppose: [4, 3] })).toBe(false);
    expect(met()).toBe(false);
    // A step the scene turns comes turned as it is walked, and back as it is taken back.
    expect(played(scene, { walk: "more" })).toMatchObject({ axes: { walked: 3, back: [3] } });
    expect(played(scene, { walk: "more" }, { walk: "less" })).toMatchObject({
      axes: { walked: 2, back: [] },
    });
  });

  test("read no way and no lines off a state that is none of the scene's", () => {
    const walked = read(given("axes", { steps: [1, 2, 3, 4], walked: 2 }));
    const sorting = read(given("axes", { steps: [1, 2, 3, 4], sort: true }));
    const at = (axes: Json): State => ({ posts: [], axes });
    for (const state of [at(null), at({ walked: 1, back: [] }), at({ laid: [] })]) {
      expect(wayOf(optionsOf(walked), state)).toBeUndefined();
    }
    const odd = wayOf(optionsOf(walked), at({ walked: 3, back: [4, 1], supposed: [99, 0] }));
    expect(odd).toEqual({ walked: 3, back: [1] });
    expect(endOf(optionsOf(walked), { walked: 3, back: [1] })).toEqual([2, 2]);
    expect(laidOf(optionsOf(sorting), at({ laid: ["across", "left"] }))).toBeUndefined();
    expect(laidOf(optionsOf(sorting), at({ laid: ["up"] }))).toEqual(["up"]);
    expect(laidOf(optionsOf(walked), at({ laid: ["up"] }))).toBeUndefined();
  });
});

describe("a strip cut in a stack", () => {
  /** The fewest cuts to single squares and the most pieces after each, by every place of every cut. */
  function tried(length: number): { fewest: number; most: readonly number[] } {
    let layer = [
      cutOf(
        { length, place: true, ask: false, write: false },
        {
          posts: [],
          stack: { cuts: 0, pieces: [[length, 1]] },
        },
      ) as NonNullable<ReturnType<typeof cutOf>>,
    ];
    const most: number[] = [];
    for (let cuts = 0; ; cuts++) {
      if (layer.some((cut) => longest(cut) === 1)) return { fewest: cuts, most };
      const next = new Map<string, (typeof layer)[number]>();
      for (const cut of layer) {
        for (let at = 1; at <= mostPlace(cut); at++) {
          const after = cutOnce(cut, at, false);
          next.set(JSON.stringify(after.pieces), after);
        }
      }
      layer = [...next.values()];
      most.push(Math.max(...layer.map(pieceCount)));
    }
  }

  test("has the fewest cuts and the most pieces that every place of every cut gives", () => {
    for (let length = 4; length <= 12; length++) {
      const { fewest, most } = tried(length);
      for (const strip of [{ length }, { length, place: true }] as readonly Json[]) {
        expect(key(given("stack", strip, { of: "cuts" })), String(length)).toBe(fewest);
        most.forEach((pieces, i) => {
          expect(key(given("stack", strip, { of: "pieces", after: i + 1 }))).toBe(pieces);
        });
      }
    }
  });

  test("finds a number by as many questions as halve what is left", () => {
    for (let length = 4; length <= 64; length++) {
      let [left, questions] = [length, 0];
      while (left > 1) [left, questions] = [Math.ceil(left / 2), questions + 1];
      expect(fewestCuts(length)).toBe(questions);
      expect(key(given("stack", { length, ask: true }, { of: "cuts" }))).toBe(questions);
    }
    expect([0, 1, 5].map(mostAfter)).toEqual([1, 2, 32]);
  });

  test("stays within the kind's limit of states where the learner says the place", () => {
    const most = states(given("stack", { length: 12, place: true }, { of: "cuts" }));
    expect(most).toBe(197);
    expect(most).toBeLessThan(limit);
  });

  test("is refused where it says too much at once", () => {
    expect(errors(given("stack", { length: 12, place: true, ask: true }))).toEqual([
      "/operations/stack/place: no place said to a question",
    ]);
    expect(errors(given("stack", { length: 13, place: true }))[0]).toContain("at most 12 squares");
    const eight = { length: 8 };
    expect(errors(given("stack", eight, { of: "pieces" }))[0]).toContain("told where pieces");
    expect(errors(given("stack", eight, { of: "cuts", after: 2 }))[0]).toContain("told where");
    const asked = given("stack", { length: 8, ask: true }, { of: "pieces", after: 2 });
    expect(errors(asked)[0]).toContain("only of a strip that is cut");
    expect(errors(given("stack", 8))).toHaveLength(1);
    expect(errors(given("stack", eight, 8))).toHaveLength(1);
  });

  test("reads no strip off a state that is none of the scene's", () => {
    const strip = { length: 6, place: false, ask: false, write: false };
    const at = (stack: Json): State => ({ posts: [], stack });
    for (const stack of [
      null,
      { cuts: -1, pieces: [[6, 1]] },
      { cuts: 1, pieces: 6 },
      { cuts: 1, pieces: [[3, 1]] },
      { cuts: 1, pieces: [3, 3] },
    ]) {
      expect(cutOf(strip, at(stack)), JSON.stringify(stack)).toBeUndefined();
    }
    expect(cutOf({ ...strip, ask: true }, at({ cuts: 1, pieces: [[3, 2]] }))).toBeUndefined();
  });
});

describe("cards with a rule for neighbours", () => {
  const rules: readonly [Rule, (a: number, b: number) => boolean][] = [
    [{ sum: "square" }, (a, b) => Number.isInteger(Math.sqrt(a + b))],
    [{ goes_into: true }, (a, b) => a % b === 0 || b % a === 0],
    [{ differ: [4, 5] }, (a, b) => [4, 5].includes(Math.abs(a - b))],
    [{ differ: [3] }, (a, b) => Math.abs(a - b) === 3],
    [{ apart: 2 }, (a, b) => Math.abs(a - b) >= 2],
  ];

  /** Every order of some cards. */
  const orders = (cards: readonly number[]): readonly (readonly number[])[] =>
    cards.length < 2
      ? [cards]
      : cards.flatMap((card) =>
          orders(cards.filter((other) => other !== card)).map((rest) => [card, ...rest]),
        );

  test("have the rows that every order of the cards gives, and the same ends", () => {
    let asked = 0;
    for (const cards of [
      [1, 2, 3, 4],
      [1, 3, 6, 8, 10],
      [2, 3, 6, 8, 9, 12],
      [1, 3, 6, 8, 10, 13, 15],
      [1, 2, 3, 4, 5, 6, 7],
      [3, 5, 8, 11, 14, 17],
    ]) {
      for (const [rule, kept] of rules) {
        for (const a of cards)
          for (const b of cards) if (a !== b) expect(fits(rule, a, b)).toBe(kept(a, b));
        const right = orders(cards).filter((row) =>
          row.every((card, i) => i === 0 || kept(row[i - 1] as number, card)),
        );
        const options: BesideOptions = { cards, rule, play: "lay", all: false, drawn: false };
        const rows = rowsOf(options);
        const said = `${cards}: ${JSON.stringify(rule)}`;
        if (right.length > mostRows) expect(rows, said).toBeUndefined();
        else expect(rows?.map(String).sort(), said).toEqual(right.map(String).sort());
        const ends = new Set(
          right.map((row) => String([row[0], row.at(-1)].sort((a, b) => Number(a) - Number(b)))),
        );
        const scene = given("beside", { cards, rule, play: "lay" } as unknown as Json, {
          of: "ends",
        });
        if (ends.size === 1 && right.length <= mostRows) {
          expect(String(key(scene)), said).toBe([...ends][0]);
          asked += 1;
        } else expect(errors(scene), said).toHaveLength(1);
      }
    }
    expect(asked).toBe(4);
  });

  test("stay within the kind's limits at the most lines and the most cards", () => {
    const cards = [1, 2, 3, 4, 6, 12];
    const scene = { cards, rule: { goes_into: true }, play: "link", all: true };
    const passes = errors(given("beside", scene));
    expect(passes).toEqual([]);
    const lines = { cards: [1, 2, 3, 4, 5, 6, 7, 8], rule: { differ: [4, 5] }, play: "link" };
    expect(states(given("beside", lines, { of: "ends" }))).toBe(128);
    const row = { cards: [1, 2, 3, 4, 5, 6, 7, 8], rule: { sum: "square" }, play: "lay" };
    expect(errors(given("beside", row, { of: "ends" }))[0]).toContain("cards that stand in a row");
    const many = given("beside", { cards, rule: { apart: 1 }, play: "lay" });
    expect(errors(many)[0]).toContain("/operations/beside/rule/apart");
    const wide = { cards: [1, 2, 3, 4, 5, 6, 7, 8], rule: { apart: 2 }, play: "lay" };
    expect(errors(given("beside", wide, { of: "ends" }))[0]).toContain("at most 64 rows");
    expect(errors(given("beside", { ...wide, play: "link" }))[0]).toContain(
      "at most 12 pairs that fit where the learner draws the lines, not 21",
    );
  });

  test("are refused by their cards, their rule and what the other play has", () => {
    const cards = [1, 2, 3, 4];
    const rule = { apart: 2 };
    const wrong = (options: Json, goal?: Json) => errors(given("beside", options, goal))[0];
    expect(wrong({ cards: [1, 2, 2, 4], rule, play: "lay" })).toContain("each card once");
    expect(wrong({ cards, rule: {}, play: "lay" })).toContain("one rule: sum, goes_into");
    expect(wrong({ cards, rule: { apart: 2, sum: "square" }, play: "lay" })).toContain("one rule");
    expect(wrong({ cards, rule: { differ: [2, 2] }, play: "lay" })).toContain("named twice");
    expect(wrong({ cards, rule: { goes_into: 1 }, play: "lay" })).toContain("/goes_into: true");
    expect(wrong({ cards, rule: { sum: "cube" }, play: "lay" })).toContain("/rule/sum");
    expect(wrong({ cards, rule: { differ: [0] }, play: "lay" })).toContain("/rule/differ/0");
    expect(wrong({ cards, rule: 2, play: "lay" })).toContain("/rule");
    expect(wrong({ cards: [1, 2, 3, 400], rule, play: "lay" })).toContain("/cards/3");
    expect(wrong({ cards, rule, play: "lay", all: true })).toContain("only where play is link");
    expect(wrong({ cards, rule, play: "link", drawn: true })).toContain("only where play is lay");
    expect(wrong(1)).toContain("/operations/beside");
    expect(wrong({ cards, rule, play: "link" }, { of: "row" })).toContain("a row only where");
    expect(wrong({ cards, rule, play: "lay" }, { of: "middle" })).toContain("an odd count");
    expect(wrong({ cards, rule, play: "lay" }, 1)).toContain("/goal/beside_value");
  });

  test("lay a card at whichever end it fits, and meet the goal from either end", () => {
    const options = { cards: [1, 2, 3, 4], rule: { apart: 2 }, play: "lay" };
    const scene = read(given("beside", options, { of: "row" }));
    const row = (...cards: readonly number[]) => played(scene, ...cards.map((lay) => ({ lay })));
    expect(row(4, 1, 2)).toEqual({ posts: [], beside: { row: [2, 4, 1] } });
    expect(line.meets(scene, row(4, 1, 2, 3) as State)).toBe(true);
    expect(line.meets(scene, row(3, 1, 4, 2) as State)).toBe(true);
    expect(line.meets(scene, row(4, 1, 2) as State)).toBe(false);
  });

  test("read no cards off a state that is none of the scene's", () => {
    const scene = read(given("beside", { cards: [1, 2, 3, 4], rule: { apart: 2 }, play: "lay" }));
    const at = (beside: Json): State => ({ posts: [], beside });
    for (const beside of [null, { row: [1, 2] }, { row: [1, 9] }, { row: [1, 3, 1] }]) {
      expect(cardsOf(optionsOf(scene), at(beside)), JSON.stringify(beside)).toBeUndefined();
    }
    expect(line.meets(scene, at(null))).toBe(false);
    expect(line.moves(scene, at(null))).toEqual([]);
  });
});

describe("a picture of its own", () => {
  const scenes: Readonly<Record<Name, Json>> = {
    zero: { first: -6, places: 13, room: 15 },
    axes: { steps: [1, 2, 3, 4], walked: 1 },
    stack: { length: 12, place: true },
    beside: { cards: [1, 2, 3, 4], rule: { apart: 2 }, play: "link", all: true },
  };
  const ids = (options: Json, name: Name) =>
    (aloneParts(read(given(name, options))) ?? []).map(({ id }) => id).join(" ");

  test("stands on a bare line, beside no other operation, with no goal but its own", () => {
    for (const name of aloneNames) {
      const bare = given(name, scenes[name]) as { readonly [member: string]: Json };
      expect(errors(bare)).toEqual([]);
      expect(errors({ ...bare, line: { places: 2, first: 1 } })).toHaveLength(1);
      expect(errors({ ...bare, operations: { [name]: scenes[name], post: {} } }).join()).toContain(
        `/operations/${name}: no other operation`,
      );
      const goal = { counters: { is: { posts: 1 } } };
      expect(errors({ ...bare, goal }).join()).toContain(`the goal of ${name}`);
    }
    const posts = { line: { places: 2 }, operations: { post: {} } };
    for (const [name, goal] of [
      ["zero", { of: "sum" }],
      ["axes", { of: "end" }],
      ["stack", { of: "cuts" }],
      ["beside", { of: "ends" }],
    ] as const) {
      expect(errors({ ...posts, goal: { [aloneGoals[name]]: goal } })).toEqual([
        `/goal/${aloneGoals[name]}: the scene allows no operation ${name} that reads`,
      ]);
    }
  });

  test("refuses every move, and lists none, at a state with nothing of its own", () => {
    for (const name of aloneNames) {
      const scene = read(given(name, scenes[name]));
      const state: State = { posts: [] };
      expect(line.moves(scene, state)).toEqual([]);
      const move = line.moves(scene, line.start(scene))[0] as { readonly [op: string]: Json };
      expect(line.play(scene, state, move, { version: 0, seed: "0" }).ok).toBe(false);
    }
  });

  test("has every part a state may lay, and no place of the line under it", () => {
    expect(ids(scenes.zero, "zero")).toBe(
      "minus-6 minus-5 minus-1 0 1 5 6 7 8 sum less more pairs",
    );
    expect(ids({ first: -2, places: 5 }, "zero")).toBe("minus-2 minus-1 0 1 2 sum");
    expect(ids(scenes.axes, "axes")).toBe("across up step-1 step-2 step-3 step-4 way less more");
    expect(ids({ steps: [1, 2, 3, 4], sort: true }, "axes")).toBe(
      "across up step-1 step-2 step-3 step-4 lay-across lay-up take",
    );
    expect(ids(scenes.stack, "stack")).toBe("strip counts cut-1 cut-2 cut-3 cut-4 cut-5 cut-6");
    expect(ids({ length: 25, ask: true }, "stack")).toBe("strip counts ask");
    expect(ids(scenes.beside, "beside")).toBe(
      "card-1 card-2 card-3 card-4 line-1-3 line-1-4 line-2-4 all",
    );
    const scene = read(given("beside", { cards: [1, 2, 3, 4], rule: { apart: 2 }, play: "lay" }));
    expect(
      parts(scene)
        .map(({ id }) => id)
        .join(" "),
    ).toBe("card-1 card-2 card-3 card-4 place-1 place-2 place-3 place-4");
  });

  test("draws the middle and the ends of a long row, with a step that misses zero too", () => {
    const options = optionsOf<ZeroOptions>(
      read(given("zero", { first: -25, by: 2, places: 26, room: 28 })),
    );
    expect(runsOf(options, 28)).toEqual([
      [-25, -23],
      [-1, 1],
      [23, 25, 27, 29],
    ]);
  });
});
