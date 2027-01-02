// The pictures of equal cases on the panel of tree, with no DOM: the cards of partners, the cases by
// the middle one and the table of throws. At every width each part lies within the panel, clear of
// the others and a finger high, and none moves between states; the heights the lessons' panels
// leave; what a tap plays; the words of each part and each count's working in both languages; and
// the solver's answer and a claim as they are drawn.
import { describe, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import type { Move, Scene, State } from "../../kinds/tree/kind.ts";
import type { Drawn } from "../line/shapes.ts";
import type { StagePart } from "../panel.ts";
import { casesAnswer, casesMoved } from "./casesPanel.ts";
import type { CasesLayout } from "./casesPicture.ts";
import { casesName, casesRefused } from "./casesText.ts";
import { aimsOf, movedParts } from "./gesture.ts";
import { figuresAt, isCases, laidFor, partsAt } from "./modes.ts";
import { joined, type Showing } from "./showings.ts";
import { casesVectors, namedCases, overlap, sceneOf, WIDTHS, within } from "./vectors.fixture.ts";

const at = { version: 0, seed: "0" };
/** The brief's phone draws a lesson's panel at 288. */
const LESSON = 288;
const EVERY = [...WIDTHS, LESSON, 744, 1024] as const;

const laid = (scene: Scene, width: number = LESSON, hosted = false): CasesLayout => {
  const l = laidFor(scene, width, tree.start(scene), [], [], false, hosted);
  if (!isCases(l)) throw new Error("another mode");
  return l;
};
const reached = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const step = tree.play(scene, state, move, at);
    if (!step.ok) throw new Error(step.reason);
    return step.state;
  }, tree.start(scene));
/** The texts a state draws under a look, those of the answer where it is shown. */
const textsOf = (
  scene: Scene,
  state: State,
  look: string,
  { lang = "en", answered = false }: { lang?: "en" | "ru"; answered?: boolean } = {},
): string[] =>
  figuresAt(laid(scene), scene, state, lang, answered).figures.flatMap((f: Drawn) =>
    f.el === "text" && f.look.startsWith(look) ? [f.text] : [],
  );
const looksOf = (scene: Scene, state: State, look: string, answered = false): number =>
  figuresAt(laid(scene), scene, state, "en", answered).figures.filter((f) => f.look === look)
    .length;
const partOf = (parts: readonly StagePart[], id: string): StagePart => {
  const part = parts.find((p) => p.id === id);
  if (part === undefined) throw new Error(id);
  return part;
};
const said = (scene: Scene, state: State, id: string, lang: "en" | "ru", answered = false) => {
  const { label, look } = partOf(partsAt(laid(scene), scene, state, lang, answered), id);
  return [label, look];
};
const answerOf = (scene: Scene, state: State): Showing | string =>
  casesAnswer(scene as Parameters<typeof casesAnswer>[0], state);

describe("every scene of equal cases", () => {
  test.each(casesVectors.map((v) => [v.file, v] as const))("%s", (_, { scene, states }) => {
    for (const width of EVERY) {
      const l = laid(scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      const first = partsAt(l, scene, states[0] as State, "en");
      expect(first.length, String(width)).toBeGreaterThan(0);
      for (const [i, { id, box }] of first.entries()) {
        expect(within(box, panel, 0.01), `${width} ${id}`).toBe(true);
        for (const other of first.slice(i + 1)) {
          expect(overlap(box, other.box), `${width} ${id} ${other.id}`).toBe(false);
        }
      }
      for (const state of states) {
        for (const answered of [false, true]) {
          const now = partsAt(l, scene, state, "ru", answered);
          expect(
            now.map(({ id, box }) => [id, box]),
            String(width),
          ).toEqual(first.map(({ id, box }) => [id, box]));
          expect(new Set(now.map(({ id }) => id)).size).toBe(now.length);
        }
        // What a finger taps is a part, 24 by 24 at the least on a phone's whole panel.
        for (const target of aimsOf(l, scene, state)) {
          expect(partOf(first, target.id).box).toEqual(target.box);
          if (width < LESSON) continue;
          expect(target.box.width, `${width} ${target.id}`).toBeGreaterThanOrEqual(24);
          expect(target.box.height, `${width} ${target.id}`).toBeGreaterThanOrEqual(24);
          expect(tree.play(scene, state, target.move, at), target.id).not.toMatchObject({
            reason: "not-a-move",
          });
        }
      }
    }
  });
});

describe("the room a lesson leaves", () => {
  test.each([
    ["count-in-groups-6-riddle", 370, 400],
    ["count-in-groups-6-key", 350, 510],
    ["count-in-groups-6-key-half", 350, 510],
    ["count-in-groups-6-key-two-rules", 350, 510],
    ["count-in-groups-6-key-fours", 350, 510],
    ["count-in-groups-6-fork", 310, 470],
    ["figure-counting-6-riddle", 370, 400],
    ["figure-counting-6-key", 350, 510],
    ["figure-counting-6-key-case", 350, 510],
    ["figure-counting-6-key-ends", 350, 510],
    ["figure-counting-6-key-sum", 350, 510],
    ["figure-counting-6-fork", 350, 470],
    ["chance-6-riddle", 370, 400],
    ["chance-6-key", 350, 510],
    ["chance-6-key-cases", 350, 510],
    ["chance-6-key-share", 350, 510],
    ["chance-6-key-throws", 350, 510],
    ["chance-6-fork", 350, 470],
  ] as const)("%s keeps within it", (name, phone, ipad) => {
    expect(laid(namedCases(name)).height).toBeLessThanOrEqual(phone);
    expect(laid(namedCases(name), 640).height).toBeLessThanOrEqual(ipad);
  });

  test("leaves the buttons to a host that takes the touches", () => {
    const ids = (name: string, hosted: boolean) => {
      const scene = namedCases(name);
      return partsAt(laid(scene, LESSON, hosted), scene, tree.start(scene), "en").map((p) => p.id);
    };
    expect(ids("count-in-groups-6-key-half", false)).toContain("all");
    expect(ids("count-in-groups-6-key-half", true)).not.toContain("all");
    expect(ids("figure-counting-6-key-ends", false)).toContain("count-4");
    expect(ids("figure-counting-6-key-ends", true).join()).not.toContain("count-");
  });
});

describe("partners", () => {
  const key = namedCases("count-in-groups-6-key");
  const fork = namedCases("count-in-groups-6-fork");

  test("frames a card joined with its partner, the names exchanged in their colour", () => {
    const state = reached(key, { swap: "ana.ben.cem.dot" });
    expect(looksOf(key, tree.start(key), "case-join")).toBe(0);
    expect(looksOf(key, state, "case-join")).toBe(1);
    expect(looksOf(key, state, "case-tile one")).toBe(4);
    expect(said(key, state, "ben.ana.cem.dot", "en")).toEqual([
      "Ben, Ana, Cem, Dot",
      "joined with its partner",
    ]);
    expect(said(key, state, "ben.ana.cem.dot", "ru")[1]).toBe("соединён со своей парой");
    expect(said(key, state, "ana.cem.ben.dot", "en")[1]).toBe("");
  });

  test("tells two alike, which join nothing, once a pair is joined", () => {
    const scene = fork;
    const plain = tree.start(scene);
    expect(looksOf(scene, plain, "case-card own")).toBe(0);
    const state = reached(scene, { swap: "throw-3-5" });
    expect(looksOf(scene, state, "case-card own")).toBe(6);
    expect(looksOf(scene, state, "case-stroke")).toBe(1);
    expect(said(scene, state, "throw-2-2", "en")).toEqual(["red 2, blue 2", "its own partner"]);
    expect(casesRefused("own-partner", "ru")).toBe("Одинаковые числа: сам себе пара.");
    expect(casesRefused("own-partner", "en")).toBe("Two alike: its own partner.");
    expect(casesRefused("no-card", "en")).toBe("");
  });

  test("turns the button over once every pair is joined", () => {
    const scene = namedCases("count-in-groups-6-key-half");
    const all = reached(scene, { all: true });
    const label = (state: State, lang: "en" | "ru") => said(scene, state, "all", lang)[0];
    expect([label(tree.start(scene), "en"), label(all, "en"), label(all, "ru")]).toEqual([
      "Join all the pairs",
      "Let them all go",
      "Отпустить все",
    ]);
    expect(textsOf(scene, all, "button-face")).toEqual(["Let them all go"]);
    // Under a claim that shows every pair the button joins them, as its tap does.
    const claimed = reached(fork, { suppose: "pairs" });
    expect(said(fork, claimed, "all", "en")[0]).toBe("Join all the pairs");
  });

  test.each([
    ["pairs", "(36 − 6) ÷ 2 = 15"],
    ["half", "36 ÷ 2 = 18"],
    ["every", "36"],
  ] as const)("writes the working of a count by %s", (suppose, line) => {
    expect(textsOf(fork, reached(fork, { suppose }), "claim")).toEqual([line]);
    expect(textsOf(fork, tree.start(fork), "claim")).toEqual([]);
  });

  test("shows the cards that keep the rule, and their count", () => {
    expect(answerOf(fork, tree.start(fork))).toMatchObject({ answered: true, framed: [] });
    expect(looksOf(fork, tree.start(fork), "case-card shown", true)).toBe(15);
    expect(textsOf(fork, tree.start(fork), "claim", { answered: true })).toEqual([
      "(36 − 6) ÷ 2 = 15",
    ]);
    expect(said(fork, tree.start(fork), "throw-5-3", "en", true)[1]).toContain("keeps the rule");
  });

  test.each([
    ["count-in-groups-6-riddle", "6 ÷ 2 = 3"],
    ["count-in-groups-6-key-half", "24 ÷ 2 = 12"],
    ["count-in-groups-6-key-two-rules", "24 ÷ 4 = 6"],
    ["count-in-groups-6-red-at-least", "(36 − 6) ÷ 2 + 6 = 21"],
  ])("writes the answer of %s", (name, line) => {
    const scene = namedCases(name);
    expect(textsOf(scene, tree.start(scene), "claim", { answered: true })).toEqual([line]);
  });

  test("writes the count of all the orders, and of the throws of two alike", () => {
    const cards = (ask: string) =>
      sceneOf({ partners: { dice: { faces: 6, red: "more" } }, goal: { partners: { ask } } });
    const line = (scene: Scene) => textsOf(scene, tree.start(scene), "claim", { answered: true });
    expect(line(cards("all"))).toEqual(["6 × 6 = 36"]);
    expect(line(cards("own"))).toEqual(["6"]);
    const names = Object.fromEntries(
      ["Ann", "Bo", "Cy"].map((n) => [n.toLowerCase(), { name: n }]),
    );
    const orders = sceneOf({
      things: names,
      partners: { names: ["ann", "bo", "cy"], before: [["ann", "bo"]] },
      goal: { partners: { ask: "all" } },
    });
    expect(line(orders)).toEqual(["3 × 2 × 1 = 6"]);
  });
});

describe("cases by the middle one", () => {
  const ends = namedCases("figure-counting-6-key-ends");

  test("lays the digits each end may be and their product, once a case is open", () => {
    const scene = namedCases("figure-counting-6-key-case");
    const state = reached(scene, { case: "5" });
    expect(textsOf(scene, tree.start(scene), "case-digit")).toEqual([]);
    expect(textsOf(scene, state, "case-digit")).toEqual([..."12341234"]);
    expect(textsOf(scene, state, "case-made")).toEqual(["4 × 4"]);
    expect(said(scene, state, "case-5", "en")).toEqual(["middle 5", "4 ways at each end, 4 × 4"]);
    expect(said(scene, state, "case-4", "ru")[1]).toBe("не открыт");
  });

  test("waits for the number the learner writes, and multiplies it as it stands", () => {
    const open = reached(ends, { case: "4" });
    expect(textsOf(ends, open, "case-made")).toContain("?");
    expect(looksOf(ends, open, "case-waits")).toBe(1);
    expect(said(ends, open, "case-4", "en")[1]).toContain("waits for a number");
    const wrong = reached(ends, { case: "4" }, { ends: 2 });
    expect(textsOf(ends, wrong, "case-made")).toContain("2 × 2 = 4");
    expect(looksOf(ends, wrong, "case-waits")).toBe(0);
    // The numbers are quiet while no case waits for one.
    expect(aimsOf(laid(ends), ends, wrong).map((t) => t.id)).not.toContain("count-3");
    expect(aimsOf(laid(ends), ends, open).map((t) => t.id)).toContain("count-3");
  });

  test("marks each road at each town that is open, and adds what a claim counts", () => {
    const fork = namedCases("figure-counting-6-fork");
    const claims = [
      ["cases", "3 + 1 + 1 + 0 = 5"],
      ["roads", "1 + 1 + 1 + 1 = 4"],
    ] as const;
    expect(looksOf(fork, tree.start(fork), "case-road on")).toBe(0);
    for (const [suppose, line] of claims) {
      expect(textsOf(fork, reached(fork, { suppose }), "claim"), suppose).toEqual([line]);
    }
    const twice = textsOf(fork, reached(fork, { suppose: "twice" }), "claim");
    expect(twice).toEqual([expect.stringContaining("= 10")]);
    expect(looksOf(fork, reached(fork, { suppose: "roads" }), "case-road on")).toBe(8);
  });

  test("shows the sum of the cases, or the working of the one asked", () => {
    const sum = namedCases("figure-counting-6-key-sum");
    expect(textsOf(sum, tree.start(sum), "claim", { answered: true })).toEqual([
      "16 + 9 + 4 + 1 + 0 = 30",
    ]);
    const one = sceneOf({
      middle: { to: 5, is: "larger" },
      goal: { middle: { ask: "case", at: "4" } },
    });
    expect(textsOf(one, tree.start(one), "claim", { answered: true })).toEqual(["3 × 3 = 9"]);
    expect(said(one, tree.start(one), "case-4", "ru", true)[1]).toContain("ответ");
  });

  test("says two ends that are not alike each by its own number", () => {
    const scene = namedCases("tree-middle-six-different");
    const state = reached(scene, { case: "6" }, { ends: 5 });
    expect(said(scene, state, "case-6", "en")[1]).toContain("5 at one end, 4 at the other");
  });
});

describe("a table of throws", () => {
  const key = namedCases("chance-6-key");

  test("marks the cells tapped and says how many of all", () => {
    const state = reached(key, { lucky: "cell-4-6" }, { lucky: "cell-1-1" });
    expect(looksOf(key, state, "case-card lucky")).toBe(2);
    expect(textsOf(key, state, "claim")).toEqual(["2 of 36"]);
    expect(textsOf(key, state, "claim", { lang: "ru" })).toEqual(["2 из 36"]);
    expect(said(key, state, "cell-4-6", "en")).toEqual(["4 and 6", "sum 10, lucky"]);
  });

  test("shows the lucky cells, and the share in lowest terms", () => {
    const share = namedCases("chance-6-key-share");
    expect(looksOf(share, tree.start(share), "case-card shown", true)).toBe(6);
    expect(textsOf(share, tree.start(share), "claim", { answered: true })).toEqual([
      "6 of 36 = 1/6",
    ]);
    const cases = namedCases("chance-6-key-cases");
    expect(textsOf(cases, tree.start(cases), "claim", { answered: true })).toEqual(["6 × 6 = 36"]);
    const drawn = sceneOf({
      things: { r: { name: "Red" }, b: { name: "Blue" }, g: { name: "Green" } },
      throws: { sides: ["r", "b", "g"], drawn: true },
      goal: { throws: { ask: "cases" } },
    });
    expect(textsOf(drawn, tree.start(drawn), "claim", { answered: true })).toEqual([
      "3 × 2 ÷ 2 = 3",
    ]);
  });

  test("draws the throws played as dots, and marks what a claim counts", () => {
    const played = namedCases("chance-6-key-throws");
    const dots = looksOf(played, tree.start(played), "case-dot");
    expect(dots).toBe(12);
    const fork = namedCases("chance-6-fork");
    const lines = (["others", "either", "cases"] as const).flatMap((suppose) => {
      const step = tree.play(fork, tree.start(fork), { suppose }, at);
      return step.ok ? [textsOf(fork, step.state, "claim")[0]] : [];
    });
    expect(lines).toContain("2 of 6 = 1/3");
    expect(new Set(lines).size).toBe(lines.length);
  });

  test("keeps the first letters of a name its column is too narrow for", () => {
    const names = ["Winifred", "Margaret", "Gwendoly", "Dominic", "Ed"];
    const scene = sceneOf({
      things: Object.fromEntries(names.map((name, i) => [`p${i}`, { name }])),
      throws: { sides: names.map((_, i) => `p${i}`) },
    });
    const heads = textsOf(scene, tree.start(scene), "case-head");
    expect(heads).toContain("Win");
    expect(heads).toContain("Ed");
  });
});

describe("the solver's answer of a state, and the parts a move acts on", () => {
  test("rings the next tap, refuses what is met and what asks nothing", () => {
    const one = namedCases("figure-counting-6-key");
    expect(answerOf(one, tree.start(one))).toMatchObject({ framed: ["case-5"] });
    expect(answerOf(one, reached(one, { case: "5" }))).toBe("no-answer");
    const none = sceneOf({ throws: { sides: 6 } });
    expect(answerOf(none, tree.start(none))).toBe("no-goal");
    const mark = namedCases("chance-6-key");
    expect(answerOf(mark, tree.start(mark))).toMatchObject({ answered: true, framed: [] });
  });

  test("names the card, the button, the case, the number and the cell of a move", () => {
    const moves: readonly (readonly [Move, readonly string[]])[] = [
      [{ swap: "throw-3-5" }, ["throw-3-5"]],
      [{ all: true }, ["all"]],
      [{ case: "5" }, ["case-5"]],
      [{ ends: 4 }, ["count-4"]],
      [{ lucky: "cell-4-6" }, ["cell-4-6"]],
      [{ sum: 10 }, []],
      [{ suppose: "pairs" }, []],
    ];
    for (const [move, parts] of moves) expect(casesMoved(move)).toEqual(parts);
    const key = namedCases("figure-counting-6-key-case");
    expect(movedParts({ move: { case: "5" } }, key)).toEqual(["case-5"]);
  });

  test("joins two showings, the answer shown by either", () => {
    const shown = { answered: true } as Showing;
    const base = answerOf(
      namedCases("figure-counting-6-key"),
      tree.start(namedCases("figure-counting-6-key")),
    ) as Showing;
    expect(joined(base, { ...base, ...shown }).answered).toBe(true);
    expect(joined(base, base).answered).toBe(false);
  });

  test("names the panel by its mode in both languages", () => {
    const names = [
      "count-in-groups-6-key",
      "count-in-groups-6-fork",
      "figure-counting-6-key",
      "figure-counting-6-fork",
      "chance-6-key",
    ].map((name) => casesName(namedCases(name) as Parameters<typeof casesName>[0], "en"));
    expect(new Set(names).size).toBe(5);
    expect(casesName(namedCases("chance-6-key") as Parameters<typeof casesName>[0], "ru")).toBe(
      "Таблица равновозможных случаев.",
    );
  });
});
