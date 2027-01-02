// The modes of equal cases by the rules and the solver: what each counts, against counts of the
// test's own; what a tap does and why one is refused; what a claim is held to; the states that meet
// a goal and how few a graph holds; a state from outside read as one a tap reaches; and the schema
// beside the kind, each refusing what it can say.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { prove } from "../../cores/search.ts";
import { casesHeld, supposedIn, type WithCases } from "./cases.ts";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { middleClaimed } from "./middle.ts";
import { type PartnersScene, partnersClaimed } from "./partners.ts";
import { parts } from "./parts.ts";
import { throwsClaimed } from "./throws.ts";

const at = { version: 0, seed: "0" };
const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const vector = (name: string) => json(`./vectors/${name}.json`).scene as Record<string, Json>;
const read = (input: unknown): WithCases => {
  const found = tree.read(input);
  if (!found.ok) throw new Error(JSON.stringify(found.errors));
  return found.scene as WithCases;
};
const proved = (input: unknown) => prove(tree, input, "0") as Record<string, Json>;
const keyOf = (input: unknown) => proved(input).key;
const names = (...list: string[]) =>
  Object.fromEntries(list.map((name) => [name.toLowerCase(), { name }]));
const errorsOf = (input: unknown): string[] => {
  const found = tree.read(input);
  return found.ok ? [] : found.errors.map(({ path }) => path);
};
const reasonOf = (scene: Scene, state: State, move: unknown): string => {
  const played = tree.play(scene, state, move as Move, at);
  return played.ok ? "played" : played.reason;
};
const reached = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce<State>((state, move) => {
    const played = tree.play(scene, state, move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, tree.start(scene));

describe("partners", () => {
  const permutations = (list: readonly string[]): string[][] =>
    list.length < 2
      ? [[...list]]
      : list.flatMap((one) =>
          permutations(list.filter((other) => other !== one)).map((rest) => [one, ...rest]),
        );
  const four = ["ana", "ben", "cem", "dot"];
  const scene = (before: string[][], ask = "keep") => ({
    things: names("Ana", "Ben", "Cem", "Dot"),
    partners: { names: four, before },
    goal: { partners: { ask } },
  });

  test("lay every order once, a card beside its partners, and count those that keep the rules", () => {
    for (const before of [
      [["ana", "ben"]],
      [["dot", "ana"]],
      [
        ["ana", "ben"],
        ["cem", "dot"],
      ],
      [
        ["dot", "ana"],
        ["cem", "ben"],
      ],
    ]) {
      const { cases } = read(scene(before)) as { cases: PartnersScene };
      const all = permutations(four);
      expect(cases.cards.map(({ id }) => id).sort()).toEqual(all.map((o) => o.join(".")).sort());
      const kept = all.filter((order) =>
        before.every(([a, b]) => order.indexOf(a as string) < order.indexOf(b as string)),
      );
      expect(keyOf(scene(before))).toBe(kept.length);
      // One of each group keeps the rules, and an exchange leads from any card of it to another.
      for (const group of cases.groups) {
        expect(group).toHaveLength(2 * before.length);
        const keeps = cases.cards.filter(({ id, keeps }) => keeps && group.includes(id));
        expect(keeps).toHaveLength(1);
        for (const id of group) {
          const [a, b] = before[0] as [string, string];
          const swapped = id
            .split(".")
            .map((name) => (name === a ? b : name === b ? a : name))
            .join(".");
          expect(group).toContain(swapped);
        }
      }
    }
  });

  test("lay the cards alike with one rule and with two about the names left", () => {
    const one = read(scene([["ana", "ben"]])).cases as PartnersScene;
    const two = read(
      scene([
        ["ana", "ben"],
        ["cem", "dot"],
      ]),
    ).cases as PartnersScene;
    expect(one.cards.map(({ id }) => id)).toEqual(two.cards.map(({ id }) => id));
  });

  test("count the throws of two dice, with their own partners or without", () => {
    for (let faces = 2; faces <= 6; faces++) {
      const dice = (red: string, ask: string) =>
        keyOf({ partners: { dice: { faces, red } }, goal: { partners: { ask } } });
      let [more, least] = [0, 0];
      for (let red = 1; red <= faces; red++) {
        for (let blue = 1; blue <= faces; blue++) {
          if (red > blue) more++;
          if (red >= blue) least++;
        }
      }
      expect([dice("more", "keep"), dice("least", "keep")]).toEqual([more, least]);
      expect([dice("more", "own"), dice("more", "all")]).toEqual([faces, faces * faces]);
    }
  });

  test("join by any card of a group, and let go the same way; own partners and no cards refused", () => {
    const key = read(vector("count-in-groups-6-key-fours"));
    const joined = reached(key, { swap: "ben.ana.dot.cem" });
    expect(joined).toEqual({ joined: ["ana.ben.cem.dot"] });
    for (const card of ["ana.ben.dot.cem", "ben.ana.cem.dot", "ana.ben.cem.dot"]) {
      expect(reasonOf(key, joined, { swap: card })).toBe("played");
      expect(reached(key, { swap: "ben.ana.dot.cem" }, { swap: card })).toEqual({ joined: [] });
    }
    const fork = read(vector("count-in-groups-6-fork"));
    const start = tree.start(fork);
    expect(reasonOf(fork, start, { swap: "throw-4-4" })).toBe("own-partner");
    expect(reasonOf(fork, start, { swap: "throw-7-1" })).toBe("no-card");
    expect(reasonOf(fork, start, { swap: 3 })).toBe("not-a-move");
    expect(reasonOf(fork, start, { all: false })).toBe("not-a-move");
    expect(reasonOf(fork, start, { case: "5" })).toBe("op-not-in-scene");
    expect(reasonOf(fork, start, { grow: "root" })).toBe("op-not-in-scene");
    expect(reasonOf(fork, start, { swap: "throw-1-2", all: true })).toBe("not-a-move");
    expect(reasonOf(fork, start, null)).toBe("not-a-move");
  });

  test("find the next card from any state of a goal, and list every state that meets it", () => {
    const scene = read(vector("count-in-groups-6-key"));
    const two = { joined: ["ana.ben.cem.dot", "ana.cem.ben.dot"] };
    expect(tree.moves(scene, two)).toEqual([{ swap: "ana.cem.ben.dot" }]);
    expect(tree.moves(scene, { joined: ["ana.cem.ben.dot"] })).toEqual([]);
    expect((proved(vector("count-in-groups-6-key")).witness as { ways: number }).ways).toBe(12);
    const every = read(vector("tree-partners-three-every"));
    expect(tree.moves(every, tree.start(every))).toEqual([{ swap: "bo.cy.ann" }]);
    const button = read(vector("count-in-groups-6-key-fours"));
    expect(tree.moves(button, tree.start(button))).toEqual([{ all: true }]);
    expect(tree.moves(button, reached(button, { all: true }))).toEqual([]);
  });

  test("claim every card, half of them or half of those with a partner", () => {
    const claims = ["every", "half", "pairs"] as const;
    const counted = (name: string) => {
      const { cases } = read(vector(name)) as { cases: PartnersScene };
      return claims.map((claim) => partnersClaimed(cases, claim));
    };
    expect(counted("count-in-groups-6-fork")).toEqual([36, 18, 15]);
    expect(counted("count-in-groups-6-red-at-least")).toEqual([36, 18, 21]);
    expect(counted("count-in-groups-6-key-two-rules")).toEqual([24, 12, 6]);
  });
});

describe("cases by the middle one", () => {
  test("count the numbers of three digits as they are listed", () => {
    for (let to = 3; to <= 6; to++) {
      for (const is of ["larger", "smaller"] as const) {
        for (const alike of [true, false]) {
          const counts = new Map<number, number>();
          for (let a = 1; a <= to; a++) {
            for (let m = 1; m <= to; m++) {
              for (let b = 1; b <= to; b++) {
                const fits = is === "larger" ? m > a && m > b : m < a && m < b;
                if (fits && (alike || a !== b)) counts.set(m, (counts.get(m) ?? 0) + 1);
              }
            }
          }
          const scene = (goal: Json) => ({ middle: { to, is, alike }, goal: { middle: goal } });
          const all = [...counts.values()].reduce((sum, n) => sum + n, 0);
          expect(keyOf(scene({ ask: "all" })), `${to} ${is} ${alike}`).toBe(all);
          for (let m = 1; m <= to; m++) {
            expect(keyOf(scene({ ask: "case", at: String(m) }))).toBe(counts.get(m) ?? 0);
          }
        }
      }
    }
  });

  test("count the pairs of roads that meet in a town, in no order or walked in and out", () => {
    const towns = ["ash", "brook", "cliff", "dale"];
    const roads = [
      ["ash", "brook"],
      ["ash", "cliff"],
      ["ash", "dale"],
      ["brook", "cliff"],
    ];
    const scene = (order: boolean) => ({
      things: names("Ash", "Brook", "Cliff", "Dale"),
      middle: { towns, roads, order },
      goal: { middle: { ask: "all" } },
    });
    const pairs = roads.flatMap((a, i) =>
      roads.slice(i + 1).filter((b) => b.some((town) => a.includes(town))),
    );
    expect(keyOf(scene(false))).toBe(pairs.length);
    expect(keyOf(scene(true))).toBe(2 * pairs.length);
    const { cases } = read(vector("figure-counting-6-fork"));
    if (cases.mode !== "middle") throw new Error("no cases by the middle one");
    expect(middleClaimed(cases, "twice")).toEqual([6, 2, 2, 0]);
    expect(middleClaimed(cases, "roads")).toEqual([1, 1, 1, 1]);
    expect(middleClaimed(cases, "first")).toEqual([3]);
    expect(middleClaimed(cases, "cases")).toEqual([3, 1, 1, 0]);
  });

  test("open and fold a case, its number written where the learner writes it", () => {
    const ends = read(vector("figure-counting-6-key-ends"));
    expect(reasonOf(ends, tree.start(ends), { ends: 3 })).toBe("no-case");
    const five = reached(ends, { case: "5" }, { ends: 3 });
    expect(five).toEqual({ opened: ["5"], ends: { 5: 3 } });
    // A case with a number waits for another; one that waits folds, by its own tap or another's.
    expect(reached(ends, { case: "5" }, { ends: 3 }, { case: "5" })).toEqual({
      opened: ["5"],
      ends: {},
    });
    expect(reached(ends, { case: "5" }, { case: "5" })).toEqual({ opened: [], ends: {} });
    expect(reached(ends, { case: "5" }, { case: "2" })).toEqual({ opened: ["2"], ends: {} });
    for (const wrong of [-1, 5, 1.5, "2"]) {
      expect(reasonOf(ends, reached(ends, { case: "5" }), { ends: wrong })).toBe("not-a-move");
    }
    const first = read(vector("figure-counting-6-key"));
    expect(reasonOf(first, tree.start(first), { case: "4" })).toBe("closed");
    expect(reasonOf(first, tree.start(first), { case: "9" })).toBe("no-case-there");
    expect(reasonOf(first, tree.start(first), { case: 5 })).toBe("not-a-move");
  });

  test("lead from any state to the cases a goal needs, a wrong number written anew", () => {
    const ends = read(vector("figure-counting-6-key-ends"));
    let state = reached(ends, { case: "5" }, { ends: 1 }, { case: "1" }, { ends: 2 });
    let taps = 0;
    while (!tree.meets(ends, state)) {
      const [next] = tree.moves(ends, state);
      if (next === undefined || taps++ > 20) throw new Error(JSON.stringify(state));
      const played = tree.play(ends, state, next, at);
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(state).toMatchObject({ ends: { 5: 4, 4: 3, 3: 2, 2: 1 } });
    // The case of no way may stay folded, or stand open with its 0: two states are right.
    const { witness } = proved(vector("figure-counting-6-key-ends"));
    expect(witness).toMatchObject({ ways: 2 });
    // A case the goal does not ask folds first.
    const one = read(vector("tree-middle-open-and-write"));
    expect(tree.moves(one, reached(one, { case: "1" }))).toEqual([{ case: "1" }]);
    expect(tree.moves(one, reached(one, { case: "2" }))).toEqual([{ ends: 2 }]);
  });
});

describe("a table of throws", () => {
  const two = (throws: object, ask = "chance") => ({
    throws: { sides: 6, ...throws },
    goal: { throws: { ask } },
  });

  test("give the lucky part of all in lowest terms, against a count of its own", () => {
    const common = (a: number, b: number): number => (b === 0 ? a : common(b, a % b));
    for (const of of ["sum", "product"] as const) {
      for (const [from, to] of [
        [10, 12],
        [6, 6],
        [12, 12],
        [2, 5],
      ] as const) {
        let lucky = 0;
        for (let a = 1; a <= 6; a++) {
          for (let b = 1; b <= 6; b++) {
            const n = of === "sum" ? a + b : a * b;
            if (n >= from && n <= to) lucky++;
          }
        }
        const by = common(36, lucky);
        expect(keyOf(two({ lucky: { [of]: { from, to } } }))).toEqual([lucky / by, 36 / by]);
      }
    }
    expect(keyOf(two({ lucky: { product: { parity: "odd" } } }, "lucky"))).toBe(9);
    expect(keyOf(two({ lucky: { alike: true } }, "lucky"))).toBe(6);
    expect(keyOf(two({ lucky: { alike: false } }, "lucky"))).toBe(30);
  });

  test("leave out a thing with itself and a pair a second time where two are drawn at once", () => {
    const { cases } = read(vector("chance-6-odd-sum"));
    if (cases.mode !== "throws") throw new Error("no table");
    expect(cases.cells).toHaveLength(21);
    expect(cases.cells.every(({ row, column }) => row > column)).toBe(true);
    expect(keyOf(vector("chance-6-odd-sum"))).toBe(12);
    expect(keyOf(vector("chance-6-three-red-two-blue"))).toEqual([3, 10]);
  });

  test("claim the traps' parts", () => {
    const claimed = (name: string) => {
      const { cases } = read(vector(name));
      if (cases.mode !== "throws") throw new Error("no table");
      return (["cases", "others", "rest", "kinds", "either"] as const).map((claim) =>
        throwsClaimed(cases, claim).join("/"),
      );
    };
    expect(claimed("chance-6-key-share")).toEqual(["6/36", "30/36", "6/30", "3/11", "1/2"]);
    expect(claimed("chance-6-fork")).toEqual(["2/6", "4/6", "2/4", "2/3", "1/2"]);
  });

  test("mark a cell or every cell of a sum, and take the marks away", () => {
    const share = read(vector("chance-6-key-share"));
    const ten = reached(share, { lucky: "cell-4-6" }, { sum: 10 });
    expect(ten).toEqual({ lucky: ["cell-4-6", "cell-5-5", "cell-6-4"] });
    expect(reached(share, { sum: 10 }, { sum: 10 })).toEqual({ lucky: [] });
    expect(reasonOf(share, ten, { sum: 1 })).toBe("no-sum");
    expect(reasonOf(share, ten, { sum: "10" })).toBe("not-a-move");
    expect(reasonOf(share, ten, { lucky: "cell-7-7" })).toBe("no-cell");
    expect(reasonOf(share, ten, { lucky: 7 })).toBe("not-a-move");
    const key = read(vector("chance-6-key"));
    expect(tree.moves(key, { lucky: ["cell-1-1"] })).toEqual([{ lucky: "cell-1-1" }]);
    expect(tree.moves(key, { lucky: [] })).toEqual([{ lucky: "cell-4-6" }]);
  });
});

describe("what a picture could not tell", () => {
  test("is refused: half of an odd number of throws, and names beside pictures", () => {
    for (const [faces, reason] of [
      [3, "no-claim"],
      [4, "played"],
      [5, "no-claim"],
    ] as const) {
      const scene = read({ partners: { dice: { faces, red: "more" } }, moves: ["suppose"] });
      expect(reasonOf(scene, tree.start(scene), { suppose: "half" }), String(faces)).toBe(reason);
    }
    const sides = (things: object) => ({ things, throws: { sides: Object.keys(things) } });
    expect(errorsOf(sides({ ana: { name: "Ana" }, cat: { picture: "cat" } }))).toEqual([
      "/throws/sides",
    ]);
    expect(errorsOf(sides({ ana: { name: "Ana" }, ann: { name: "Ann" } }))).toEqual([
      "/throws/sides",
    ]);
    expect(errorsOf(sides({ ana: { name: "Ana" }, bo: { name: "Bo" } }))).toEqual([]);
  });
});

describe("every scene of equal cases", () => {
  const all = [
    "count-in-groups-6-key-fours",
    "count-in-groups-6-fork",
    "figure-counting-6-key-ends",
    "figure-counting-6-key",
    "chance-6-key",
    "chance-6-fork",
  ];

  test("holds a graph of as many states as taps, with no claim among them", () => {
    const states = Object.fromEntries(
      all.map((name) => {
        const scene = read(vector(name));
        const seen = new Set<string>();
        let wave: State[] = [tree.start(scene)];
        while (wave.length > 0) {
          const next: State[] = [];
          for (const state of wave) {
            const key = JSON.stringify(tree.graphState?.(scene, state) ?? state);
            if (seen.has(key)) continue;
            seen.add(key);
            for (const move of tree.moves(scene, state)) {
              const played = tree.play(scene, state, move, at);
              if (played.ok) next.push(played.state);
            }
          }
          wave = next;
        }
        return [name, seen.size];
      }),
    );
    expect(states).toEqual({
      "count-in-groups-6-key-fours": 2,
      "count-in-groups-6-fork": 1,
      "figure-counting-6-key-ends": 9,
      "figure-counting-6-key": 2,
      "chance-6-key": 7,
      "chance-6-fork": 1,
    });
  });

  test("lets a claim go by itself or by any other move, and no solver holds it", () => {
    const fork = read(vector("count-in-groups-6-fork"));
    const half = reached(fork, { suppose: "half" });
    expect(supposedIn(fork.cases, half)).toBe("half");
    expect(reached(fork, { suppose: "half" }, { suppose: "half" })).toEqual(tree.start(fork));
    expect(reached(fork, { suppose: "half" }, { swap: "throw-1-2" })).toMatchObject({
      supposed: null,
    });
    expect(tree.graphState?.(fork, half)).toEqual(tree.start(fork));
    expect(tree.graphState?.(fork, tree.start(fork))).toEqual(tree.start(fork));
    expect(reasonOf(fork, half, { suppose: "sets" })).toBe("no-claim");
    expect(reasonOf(fork, half, { suppose: [1] })).toBe("not-a-move");
    const digits = read(vector("figure-counting-6-key-sum"));
    for (const claim of ["twice", "roads"]) {
      expect(reasonOf(digits, tree.start(digits), { suppose: claim })).toBe("no-claim");
    }
  });

  test("reads a state from outside as one the taps reach", () => {
    const key = read(vector("count-in-groups-6-key"));
    for (const state of [null, {}, { joined: "x" }, { joined: ["ben.ana.cem.dot"] }]) {
      expect(casesHeld(key.cases, state)).toEqual({ joined: [] });
    }
    const ends = read(vector("figure-counting-6-key-ends"));
    // Two cases cannot wait at once, nor a number stand at a case that is folded.
    expect(casesHeld(ends.cases, { opened: ["4", "5"], ends: { 3: 1, 4: 9 } })).toEqual({
      opened: ["5"],
      ends: {},
    });
    const first = read(vector("figure-counting-6-key"));
    expect(casesHeld(first.cases, { opened: ["5", "4"] })).toEqual({ opened: ["5"] });
    const table = read(vector("chance-6-key"));
    expect(casesHeld(table.cases, { lucky: ["cell-6-6", "cell-1-1", "x"] })).toEqual({
      lucky: ["cell-1-1", "cell-6-6"],
    });
  });

  test("names its parts whatever the state, and a scene that plays nothing holds nothing", () => {
    const ids = (name: string) => parts(read(vector(name))).map(({ id }) => id);
    expect(ids("figure-counting-6-key-ends")).toEqual([
      ...["case-5", "case-4", "case-3", "case-2", "case-1"],
      ...["count-0", "count-1", "count-2", "count-3", "count-4"],
    ]);
    expect(ids("count-in-groups-6-fork").slice(-2)).toEqual(["throw-6-6", "all"]);
    expect(ids("chance-6-fork")).toHaveLength(6);
    for (const name of ["count-in-groups-6-red-at-least", "figure-counting-6-four-towns"]) {
      expect(tree.start(read(vector(name)))).toEqual({});
    }
    expect(tree.start(read(vector("chance-6-key-cases")))).toEqual({});
  });
});

describe("the schema beside the kind", () => {
  const schema = json("./tree.schema.json");
  const valid = new Ajv2020({ strict: true, strictTypes: false }).compile(schema);
  const dice = { partners: { dice: { faces: 6, red: "more" } } };
  const digits = { middle: { to: 4, is: "larger" } };
  const coins = { throws: { sides: 6, lucky: { sum: { from: 9 } } } };

  test("takes each mode and refuses what stands beside it, as the kind does", () => {
    const right: unknown[] = [
      dice,
      { ...dice, moves: ["all", "swap"], goal: { partners: { ask: "every" } } },
      digits,
      { ...digits, moves: ["case", "ends"], goal: { middle: { ask: "open", at: "4" } } },
      coins,
      { ...coins, moves: ["sum"], goal: { throws: { ask: "chance" } } },
    ];
    for (const scene of right) {
      expect(errorsOf(scene), JSON.stringify(scene)).toEqual([]);
      expect(valid(scene), JSON.stringify(scene)).toBe(true);
    }
    const wrong: unknown[] = [
      { ...dice, ...digits },
      { ...dice, ...coins },
      { ...dice, choices: {} },
      { ...dice, coins: { strip: [1], tray: 2 } },
      { ...dice, options: [] },
      { ...dice, ticks: true },
      { ...dice, moves: ["lucky"] },
      { ...dice, moves: ["choose"] },
      { ...dice, moves: ["swap", "swap"] },
      { ...dice, moves: [] },
      { ...dice, goal: { middle: { ask: "all" } } },
      { ...dice, goal: { partners: { ask: "sum" } } },
      { ...dice, goal: { partners: { ask: "every" } } },
      { ...dice, moves: ["all"], goal: { partners: { ask: "one" } } },
      { ...dice, goal: { partners: { ask: "keep", at: "5" } } },
      { partners: {} },
      { partners: { names: ["ana", "ben", "cem"] }, things: names("Ana", "Ben", "Cem") },
      { ...digits, moves: ["ends"] },
      { ...digits, goal: { middle: { ask: "case" } } },
      { ...digits, goal: { middle: { ask: "every" } } },
      { middle: { to: 4, is: "larger", towns: ["a", "b", "c"] } },
      { middle: { to: 4, is: "larger", alike: 1 } },
      { throws: { sides: 8 } },
      { throws: { sides: 6, lucky: {} } },
      { throws: { sides: 6, lucky: { sum: {} } } },
      { throws: { sides: 6, lucky: { sum: { from: 9 }, alike: true } } },
      { throws: { sides: 6, lucky: { sum: { parity: "both" } } } },
      { ...coins, goal: { throws: { ask: "mark" } } },
      { things: names("Ana", "Ben"), from: ["ana", "ben"], pick: 2, ways: "sets", moves: ["swap"] },
    ];
    for (const scene of wrong) {
      expect(errorsOf(scene).length, JSON.stringify(scene)).toBeGreaterThan(0);
      expect(valid(scene), JSON.stringify(scene)).toBe(false);
    }
  });

  test("leaves to the kind what it cannot say", () => {
    const wrong: [unknown, string][] = [
      [{ throws: { sides: 6, lucky: { sum: { from: 2 } } } }, "/throws/lucky"],
      [{ throws: { sides: 6, lucky: { both: "cat" } } }, "/throws/lucky/both"],
      [{ throws: { sides: 2, played: [[3, 1]] } }, "/throws/played/0"],
      [{ ...dice, things: names("Ana") }, "/things/ana"],
      [{ middle: { to: 4, is: "larger", opens: ["9"] } }, "/middle/opens/0"],
      [
        {
          things: names("Ana", "Ben", "Cem"),
          partners: { names: ["ana", "ben", "cem"], before: [["ana", "ana"]] },
        },
        "/partners/before/0",
      ],
      [
        {
          things: { ...names("Ana", "Ben"), cat: { picture: "cat" } },
          partners: { names: ["ana", "ben", "cat"], before: [["ana", "ben"]] },
        },
        "/partners/names",
      ],
      [
        {
          things: names("Wednesday", "Friday"),
          throws: { sides: ["wednesday", "friday"] },
        },
        "/throws/sides/0",
      ],
      [
        {
          things: names("Ana", "Ben"),
          throws: { sides: ["ana", "ben"], lucky: { both: "cem" } },
        },
        "/throws/lucky/both",
      ],
    ];
    for (const [scene, path] of wrong) expect(errorsOf(scene), path).toContain(path);
  });
});
