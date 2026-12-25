// The solver's showings of coins on the panel of tree: a holder's counting on, the ways to pay read
// off the solver's state graph and the answer of every goal of coins, with their refusals; what
// each lays — badges, a payment faded in the tray, the rows of the ways under the options, which
// the panel grows for at its foot alone — and what the parts under them say in both languages;
// and every vector of coins at every width and state its sequences reach, all within the panel and
// no part moved by the rows.
import { describe, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import type { State } from "../../kinds/tree/kind.ts";
import { answersAt, sceneGraph } from "../../shell/lesson.ts";
import type { Box } from "../frame.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { coinsLayout } from "./coinsLayout.ts";
import {
  coinsAnswer,
  coinsShownLaid,
  coinsShownSaid,
  coinWaysShown,
  countShown,
  MOST_WAYS,
  rowPart,
  type Solver,
} from "./coinsShowings.ts";
import { coinsPartsOf } from "./coinsShown.ts";
import { joined, NOTHING, type Showing } from "./showings.ts";
import {
  coinVectors,
  folder,
  named,
  namedCoins,
  overlap,
  PANEL,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

/** What the solver computes at a state of a scene given as JSON, as the shell asks it. */
const solverFor =
  (input: unknown, state?: State): Solver =>
  () => {
    const graph = sceneGraph(tree, input, "0");
    const answers = graph && answersAt(graph, state ?? tree.start(sceneOf(input)));
    return answers === undefined ? { ok: false, reason: "no-graph" } : { ok: true, answers };
  };
const solverNamed = (name: string, state?: State) => solverFor(jsonIn(folder, name), state);
const asked: Solver = () => {
  throw new Error("the solver is asked");
};

const surely = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(`refused: ${shown}`);
  return shown;
};

const key = namedCoins("tree-coins-key");
const fork = namedCoins("tree-coins-fork");
const riddle = namedCoins("tree-coins-riddle");

/** A purse to pay 7 from with no tray, its coins taken shown by their rings alone. */
const trayless = {
  coins: {
    holders: [{ id: "purse", look: "purse", coins: [5, 2, 1, 1] }],
    goods: [{ id: "kite", picture: "kite", price: 7 }],
  },
  moves: ["take"],
  goal: { coins: { ask: "fewest", good: "kite" } },
};

/** A price no coin of the hand pays exactly. */
const unpaid = {
  coins: { holders: [{ id: "hand", look: "hand", coins: [5] }], tray: 2 },
  moves: ["take"],
  goal: { coins: { ask: "fewest", price: 3 } },
};

/** The text of a figure, or none. */
const text = (f: Drawn): string => (f.el === "text" ? f.text : "");

/** The numbers in the badges a showing lays, in the order laid. */
const badges = (figures: readonly Drawn[]): string[] =>
  figures.filter((f) => f.look === "shown-way").map(text);

describe("the counting on", () => {
  test("of the holder named, or of every holder", () => {
    expect(countShown(riddle, "hand")).toEqual({ ...NOTHING, counted: ["hand"] });
    const most = namedCoins("coins-four-purses-most");
    expect(surely(countShown(most, undefined)).counted).toEqual(["A", "B", "C", "D"]);
  });

  test("is refused on a scene of ways, for a holder the scene lacks, and with a hidden coin", () => {
    expect(countShown(named("tree-lesson-key"), undefined)).toBe("no-coins");
    expect(countShown(riddle, "purse")).toBe("no-holder");
    expect(countShown(namedCoins("coins-rocket-fewest-any"), undefined)).toBe("no-holder");
    expect(countShown(namedCoins("coins-kite-hidden-coin"), "hand")).toBe("hidden");
  });
});

describe("the ways to pay", () => {
  test("the key's two ways, biggest first, the fewest ringed", () => {
    expect(coinWaysShown(key, {}, solverNamed("tree-coins-key"))).toEqual({
      ...NOTHING,
      rows: [
        [5, 2, 1],
        [5, 1, 1, 1],
      ],
      framed: [rowPart(1)],
    });
  });

  test("the fork's one way, and the kite's three from a hand, whatever the state", () => {
    expect(surely(coinWaysShown(fork, {}, solverNamed("tree-coins-fork"))).rows).toEqual([
      [2, 2, 2, 2],
    ]);
    const kite = namedCoins("coins-kite-fewest-from-hand");
    const taken = { taken: { hand: [5] }, chosen: null };
    expect(
      coinWaysShown(kite, {}, solverNamed("coins-kite-fewest-from-hand", taken)),
    ).toMatchObject({
      rows: [
        [5, 2],
        [5, 1, 1],
        [2, 2, 2, 1],
      ],
      framed: ["way-1"],
    });
  });

  test("are refused past six ways, with no price, with no way, on ways and with no graph", () => {
    const rocket = namedCoins("coins-rocket-fewest-any");
    expect(coinWaysShown(rocket, {}, solverNamed("coins-rocket-fewest-any"))).toBe("too-many");
    expect(MOST_WAYS).toBe(6);
    expect(coinWaysShown(riddle, {}, asked)).toBe("no-price");
    expect(coinWaysShown(namedCoins("coins-kite-hidden-coin"), {}, asked)).toBe("no-price");
    expect(coinWaysShown(sceneOf(unpaid), {}, solverFor(unpaid))).toBe("no-ways");
    expect(coinWaysShown(named("tree-lesson-key"), {}, asked)).toBe("no-coins");
    expect(coinWaysShown(key, {}, () => ({ ok: false, reason: "no-graph" }))).toBe("no-graph");
  });
});

describe("the answer", () => {
  test("of the fewest: the payment faded past the coins taken, the slots counting, the option ringed", () => {
    expect(coinsAnswer(key, {}, solverNamed("tree-coins-key"))).toEqual({
      ...NOTHING,
      faded: [5, 2, 1],
      tally: true,
      framed: ["option-3"],
    });
    const two = { taken: { purse: [2] } };
    expect(coinsAnswer(key, two, solverNamed("tree-coins-key", two))).toMatchObject({
      faded: [5, 1],
    });
    const paid = { taken: { purse: [5, 2, 1] } };
    expect(coinsAnswer(key, paid, solverNamed("tree-coins-key", paid))).toMatchObject({
      faded: [],
      tally: true,
    });
    const after = { taken: { hand: [2] } };
    expect(coinsAnswer(fork, after, solverNamed("tree-coins-fork", after))).toEqual({
      ...NOTHING,
      faded: [2, 2, 2],
      tally: true,
      framed: ["option-4"],
    });
  });

  test("of the fewest with no tray: its coins still to take ringed in their holder", () => {
    const scene = sceneOf(trayless);
    expect(coinsAnswer(scene, {}, solverFor(trayless))).toEqual({
      ...NOTHING,
      framed: ["purse.1", "purse.2"],
    });
    const five = { taken: { purse: [5] } };
    expect(coinsAnswer(scene, five, solverFor(trayless, five))).toMatchObject({
      framed: ["purse.2"],
    });
  });

  test("of the fewest from two holders: the payment that holds the coin of 2 taken from the hand", () => {
    const two = {
      coins: {
        holders: [
          { id: "purse", look: "purse", coins: [5, 2] },
          { id: "hand", look: "hand", coins: [2, 1] },
        ],
        tray: 3,
      },
      moves: ["take"],
      goal: { coins: { ask: "fewest", price: 7 } },
    };
    const scene = sceneOf(two);
    const hand = { taken: { hand: [2] } };
    expect(coinsAnswer(scene, hand, solverFor(two, hand))).toMatchObject({ faded: [5] });
    expect(surely(coinWaysShown(scene, {}, solverFor(two))).rows).toEqual([[5, 2]]);
  });

  test("of the hidden coins, a total, the most and change", () => {
    expect(coinsAnswer(namedCoins("coins-kite-hidden-coin"), {}, asked)).toEqual({
      ...NOTHING,
      value: 5,
      framed: ["option-5"],
    });
    expect(coinsAnswer(namedCoins("coins-purse-of-fives"), {}, asked)).toEqual({
      ...NOTHING,
      counted: ["purse"],
      framed: ["option-19"],
    });
    expect(coinsAnswer(namedCoins("coins-four-purses-most"), {}, asked)).toEqual({
      ...NOTHING,
      counted: ["A", "B", "C", "D"],
      framed: ["holder-B", "option-B"],
    });
    expect(
      surely(coinsAnswer(namedCoins("coins-robot-change-from-twenty"), {}, asked)).counted,
    ).toHaveLength(1);
  });

  test("of change the tray gives: its coins faded, smallest first, past those taken, any that make it", () => {
    const answer = (name: string, state: State) =>
      coinsAnswer(namedCoins(name), state, solverNamed(name, state));
    const strip = (...coins: number[]) => ({ taken: { strip: coins } });
    expect(answer("coins-2-key", { taken: {} })).toEqual({
      ...NOTHING,
      counted: ["ravi"],
      faded: [2, 2, 10],
      tally: true,
      framed: ["option-14"],
    });
    expect(answer("coins-2-key", strip(2))).toMatchObject({ faded: [2, 10] });
    expect(answer("coins-2-key", strip(10, 2, 2))).toMatchObject({ faded: [], tally: true });
    expect(answer("coins-2-fork", strip(2))).toMatchObject({ faded: [10, 20] });
    expect(answer("coins-2-box", { taken: {} })).toMatchObject({
      counted: ["ravi"],
      faded: [2, 2, 20],
    });
    // Two coins of 1 go on by 2 and 10, though 10, 2 and 2 are fewer.
    expect(answer("tree-coins-change-tray", strip(1, 1))).toMatchObject({ faded: [2, 10] });
    expect(answer("coins-2-own-kite", strip(1))).toMatchObject({ faded: [1, 20] });
    // Past the change, off it, the coin paid itself in the tray, or 10 before the 2 and 2 the tray
    // would lay under it, past the next ten: undo first.
    for (const state of [strip(20), strip(2, 2, 2), { taken: { ravi: [50] } }, strip(10)]) {
      expect(answer("coins-2-key", state)).toBe("other-payment");
    }
  });

  test("of change an option may answer too: the option whatever the tray holds", () => {
    const drum = { ...(jsonIn(folder, "coins-2-key") as object), moves: ["take", "choose"] };
    const state = { taken: { strip: [20] }, chosen: null };
    expect(coinsAnswer(sceneOf(drum), state, solverFor(drum, state))).toEqual({
      ...NOTHING,
      counted: ["ravi"],
      tally: true,
      framed: ["option-14"],
    });
  });

  test("of change no coins of the till make, or with no graph: the counting on and the option alone", () => {
    const drum = {
      coins: {
        holders: [{ id: "ravi", look: "hand", coins: [50] }],
        goods: [{ id: "drum", picture: "drum", price: 36 }],
        strip: [10, 5],
        tray: 3,
      },
      options: ["14", "26"].map((id) => ({ id, label: id })),
      moves: ["take"],
      goal: { coins: { ask: "change", good: "drum", paid: "ravi" } },
    };
    const alone = {
      ...NOTHING,
      counted: ["ravi"],
      tally: true,
      framed: ["option-14"],
    };
    expect(coinsAnswer(sceneOf(drum), {}, solverFor(drum))).toEqual(alone);
    const none: Solver = () => ({ ok: false, reason: "no-graph" });
    expect(coinsAnswer(namedCoins("coins-2-key"), {}, none)).toEqual(alone);
  });

  test("is refused with no goal, off the payment, with no way, on ways and with no graph", () => {
    expect(coinsAnswer(riddle, {}, asked)).toBe("no-goal");
    const fives = { taken: { purse: [5, 5] } };
    expect(coinsAnswer(key, fives, solverNamed("tree-coins-key", fives))).toBe("other-payment");
    const five = { taken: { hand: [5] } };
    expect(coinsAnswer(fork, five, solverNamed("tree-coins-fork", five))).toBe("other-payment");
    expect(coinsAnswer(sceneOf(unpaid), {}, solverFor(unpaid))).toBe("no-answer");
    expect(coinsAnswer(named("tree-lesson-key"), {}, asked)).toBe("no-coins");
    expect(coinsAnswer(key, {}, () => ({ ok: false, reason: "no-graph" }))).toBe("no-graph");
  });

  test("lies with another of its version: the holders counted once, the later's coins", () => {
    const count = surely(countShown(riddle, "hand"));
    const ways = { ...NOTHING, rows: [[2, 2, 2]], framed: ["way-1"] };
    expect(joined(joined(count, ways), count)).toEqual({ ...ways, counted: ["hand"] });
    expect(joined({ ...NOTHING, value: 5, faded: [1] }, NOTHING)).toMatchObject({
      value: 5,
      faded: [1],
    });
  });
});

describe("what a showing of coins lays", () => {
  test("the key's answer: the payment faded in the first three slots, each slot counting on", () => {
    const l = coinsLayout(key, PANEL);
    const shown = coinsShownLaid(
      l,
      key,
      {},
      surely(coinsAnswer(key, {}, solverNamed("tree-coins-key"))),
    );
    expect(shown.stamps.map((s) => s.look)).toEqual(["thing faded", "thing faded", "thing faded"]);
    expect(shown.stamps.map((s) => s.box.x + s.box.width / 2)).toEqual(
      l.slots.slice(0, 3).map((b) => b.x + b.width / 2),
    );
    expect(badges(shown.figures)).toEqual(["5", "7", "8"]);
    expect(shown.marks).toEqual([{ id: "option-3", kind: "answer" }]);
  });

  test("past the coins taken: the 5 and the 1 faded after the 2, the slots counting 2, 7, 8", () => {
    const l = coinsLayout(key, PANEL);
    const two = { taken: { purse: [2] } };
    const shown = coinsShownLaid(l, key, two, { ...NOTHING, faded: [5, 1], tally: true });
    expect(shown.stamps.map((s) => s.box.x + s.box.width / 2)).toEqual(
      l.slots.slice(1, 3).map((b) => b.x + b.width / 2),
    );
    expect(badges(shown.figures)).toEqual(["2", "7", "8"]);
  });

  test("the change still to lay: 2 and 10 faded after the 2 taken, 40 and 50 under them in green", () => {
    const drum = namedCoins("coins-2-key");
    const l = coinsLayout(drum, PANEL);
    const two = { taken: { strip: [2] } };
    const showing = surely(coinsAnswer(drum, two, solverNamed("coins-2-key", two)));
    const shown = coinsShownLaid(l, drum, two, showing);
    expect(shown.stamps.map((s) => s.box.x + s.box.width / 2)).toEqual(
      l.slots.slice(1, 3).map((b) => b.x + b.width / 2),
    );
    const counts = shown.figures.filter((f) => f.look === "tray-count shown");
    expect(counts.map(text)).toEqual(["40", "50"]);
    expect(counts.map((f) => (f.el === "text" ? f.x : 0))).toEqual(
      l.counts.slice(1, 3).map((b) => b.x + b.width / 2),
    );
    // The coin paid is counted on in its badge; no slot of the tray takes one.
    expect(badges(shown.figures)).toEqual(["50"]);
    const said = (lang: "en" | "ru") =>
      coinsShownSaid(l, drum, two, coinsPartsOf(l, drum, two, lang), showing, lang)
        .filter((p) => p.id.startsWith("tray."))
        .map((p) => p.look);
    expect(said("en")).toEqual([
      "counted on to 38",
      "counted 40, answer 2",
      "counted 50, answer 10",
      "",
      "",
    ]);
    expect(said("ru")).toEqual([
      "досчитано до 38",
      "счёт 40, ответ 2",
      "счёт 50, ответ 10",
      "",
      "",
    ]);
  });

  test("the counting on of the riddle's hand, biggest first, and the hidden coins' value", () => {
    const l = coinsLayout(riddle, PANEL);
    const shown = coinsShownLaid(l, riddle, {}, surely(countShown(riddle, "hand")));
    expect(badges(shown.figures)).toEqual(["5", "7", "9", "11"]);
    const hidden = namedCoins("coins-guitar-two-hidden");
    const lh = coinsLayout(hidden, PANEL);
    const value = coinsShownLaid(lh, hidden, {}, surely(coinsAnswer(hidden, {}, asked)));
    expect(badges(value.figures)).toEqual(["2", "2"]);
  });

  test("the ways in rows under the options, the panel grown at its foot, no part moved", () => {
    const plain = coinsLayout(key, PANEL);
    const l = coinsLayout(key, PANEL, [3, 4]);
    const parts = coinsPartsOf(l, key, {}, "en");
    expect(parts.map((p) => [p.id, p.box])).toEqual(
      coinsPartsOf(plain, key, {}, "en").map((p) => [p.id, p.box]),
    );
    expect(l.height).toBeGreaterThan(plain.height);
    const [first, second] = l.rows as [Box, Box];
    expect(first.y).toBeGreaterThan(Math.max(...l.options.map((o) => o.box.y + o.box.height)));
    expect(overlap(first, second)).toBe(false);
    const ways = surely(coinWaysShown(key, {}, solverNamed("tree-coins-key")));
    const shown = coinsShownLaid(l, key, {}, ways);
    expect(shown.stamps).toHaveLength(7);
    expect(shown.marks).toEqual([{ id: "way-1", kind: "answer" }]);
    expect(shown.rows.get("way-1")).toEqual(first);
    for (const s of shown.stamps)
      expect(within(s.box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
  });

  test("a row of twenty coins drawn closer and smaller, within a phone's panel", () => {
    const l = coinsLayout(key, PANEL, [20]);
    const row = l.ways[0] ?? [];
    expect(row).toHaveLength(20);
    expect(within(l.rows[0] as Box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
    expect((row[0] as Box).width).toBeLessThan(32);
  });

  test("the parts' words after the state's, in both languages", () => {
    const l = coinsLayout(key, PANEL);
    const two = { taken: { purse: [2] } };
    const parts = coinsPartsOf(l, key, two, "en");
    const showing = { ...NOTHING, faded: [5, 1], tally: true, framed: ["option-3"] };
    const said = new Map(
      coinsShownSaid(l, key, two, parts, showing, "en").map((p) => [p.id, p.look]),
    );
    expect(said.get("tray.1")).toBe("counted 2");
    expect(said.get("tray.2")).toBe("counted 7, answer 5");
    expect(said.get("option-3")).toBe("answer");
    expect(said.get("purse.1")).toBe("");
    const ru = coinsShownSaid(l, key, two, coinsPartsOf(l, key, two, "ru"), showing, "ru");
    expect(ru.find((p) => p.id === "tray.3")?.look).toBe("счёт 8, ответ 1");
    const lr = coinsLayout(riddle, PANEL);
    const counted = coinsShownSaid(
      lr,
      riddle,
      { chosen: "3" },
      coinsPartsOf(lr, riddle, { chosen: "3" }, "en"),
      { ...NOTHING, counted: ["hand"] },
      "en",
    );
    expect(counted.find((p) => p.id === "hand.4")?.look).toBe("counted 11");
    expect(counted.find((p) => p.id === "option-3")?.look).toBe("chosen");
  });
});

describe("every vector of the mode of coins, its showings at every state its sequences reach", () => {
  test.each(coinVectors.map((v) => [v.file, v] as const))(
    "%s at every width",
    (_, v) => {
      const input = jsonIn(folder, v.file.replace(/\.json$/, ""));
      const graph = sceneGraph(tree, input, "0");
      for (const state of v.states) {
        const answers = graph && answersAt(graph, state);
        const solver: Solver = () =>
          answers === undefined ? { ok: false, reason: "no-graph" } : { ok: true, answers };
        const shown = [
          countShown(v.scene, undefined),
          coinWaysShown(v.scene, {}, solver),
          coinsAnswer(v.scene, state, solver),
        ];
        const showing = shown.reduce<Showing>(
          (all, s) => (typeof s === "string" ? all : joined(all, s)),
          NOTHING,
        );
        for (const width of WIDTHS) {
          const l = coinsLayout(
            v.scene,
            width,
            showing.rows.map((row) => row.length),
          );
          const panel = { x: 0, y: 0, width, height: l.height };
          const at = `${v.file} ${width} ${JSON.stringify(state)}`;
          const laid = coinsShownLaid(l, v.scene, state, showing);
          for (const s of laid.stamps) expect(within(s.box, panel, 1), at).toBe(true);
          for (const f of laid.figures) {
            const b = bounds(f);
            const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(box, panel, 1), at).toBe(true);
          }
          for (const row of laid.rows.values()) expect(within(row, panel), at).toBe(true);
          const parts = coinsPartsOf(l, v.scene, state, "en");
          expect(
            parts.map((p) => [p.id, p.box]),
            at,
          ).toEqual(
            coinsPartsOf(coinsLayout(v.scene, width), v.scene, state, "en").map((p) => [
              p.id,
              p.box,
            ]),
          );
        }
      }
    },
    30_000,
  );
});
