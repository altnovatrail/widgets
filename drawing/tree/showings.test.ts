import { describe, expect, test } from "vitest";
import { orderOf, type State } from "../../kinds/tree/kind.ts";
import { bounds } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import {
  answerShown,
  joined,
  markBoxes,
  NOTHING,
  type Showing,
  shownLaid,
  shownSaid,
  waysShown,
} from "./showings.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const key = named("tree-lesson-key");
const rule = named("tree-lesson-key-rule");
const fork = named("tree-lesson-fork");
const box = named("tree-lesson-box");

const KEY_WAYS = ["bus.kite", "bus.drum", "ship.kite", "ship.drum", "car.kite", "car.drum"];

/** A showing as the handles give it, or the test fails on a refusal. */
const surely = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(`refused: ${shown}`);
  return shown;
};

describe("the ways", () => {
  test("the key's six ways in the tree's order, the tree whole, none struck", () => {
    expect(waysShown(key, { grown: ["root"] })).toEqual({
      ...NOTHING,
      whole: true,
      numbered: KEY_WAYS,
    });
  });

  test("step 4's five ways, the car with the drum struck out by the rule", () => {
    expect(waysShown(rule, {})).toMatchObject({
      numbered: KEY_WAYS.filter((id) => id !== "car.drum"),
      struck: ["car.drum"],
    });
  });

  test("a branch a rule forbids whole struck at its first node, and at every end the state lays", () => {
    const numbers = named("enumeration-3-key");
    const shown = surely(waysShown(numbers, { grown: ["root"] }));
    expect(shown.numbered).toHaveLength(18);
    expect(shown.struck.filter((id) => !id.includes("."))).toEqual(["zero"]);
    const clowns = surely(waysShown(named("enumeration-3-fork"), {}));
    expect(clowns.struck).toContain("hat.umbrella");
    expect(clowns.struck).not.toContain("hat");
    const posters = surely(waysShown(named("enumeration-3-poster-owl-and-sun"), {}));
    expect(posters.struck).toContain("owl.sun");
    expect(posters.struck).not.toContain("owl");
    // A thing kept from an end alone cuts no branch: only the ends themselves go.
    const stories = surely(waysShown(named("enumeration-2-riddle"), {}));
    expect(stories.struck).toEqual(["rabbit.rocket.umbrella", "hedgehog.rocket.umbrella"]);
  });

  test("a map's walks that miss struck out, and the fork's six handshakes in either order", () => {
    const low = surely(waysShown(named("enumeration-stop-at-tree-low-road"), {}));
    expect(low.numbered).toHaveLength(8);
    expect(low.struck.length).toBeGreaterThan(0);
    const any = surely(waysShown(fork, { grown: ["root"], order: "any" }));
    const after = surely(waysShown(fork, { grown: ["root"], order: "after" }));
    expect(any.numbered).toEqual(["ada.bo", "ada.cy", "ada.di", "bo.cy", "bo.di", "cy.di"]);
    expect(after.numbered).toEqual(any.numbered);
  });

  test("are refused on a scene of coins, and on lists laid in the order after", () => {
    expect(waysShown(sceneOf(coinsScene), {})).toBe("no-ways");
    const shelf = named("tree-rules-cases");
    expect(waysShown(shelf, {})).toBe("other-order");
    expect(surely(waysShown(shelf, { grown: ["root"], order: "any" })).numbered.length).toBe(
      shelf.count,
    );
  });
});

/** A scene of coins: a hand of two coins and the total it holds. */
const coinsScene = {
  coins: { holders: [{ id: "hand", look: "hand", coins: [5, 2] }] },
  goal: { coins: { ask: "total", in: "hand" } },
};

describe("the answer", () => {
  test("of the count: the ways and the option of the count ringed", () => {
    expect(answerShown(key, { grown: ["root"] })).toEqual({
      ...NOTHING,
      whole: true,
      numbered: KEY_WAYS,
      framed: ["option-6"],
    });
    expect(answerShown(rule, {})).toMatchObject({ struck: ["car.drum"], framed: ["option-5"] });
    expect(answerShown(box, { grown: [] })).toMatchObject({ framed: ["option-8"] });
  });

  test("of the way missing: its leaf and the option that shows it ringed, the tree whole", () => {
    expect(answerShown(named("enumeration-missing-ride"), {})).toEqual({
      ...NOTHING,
      whole: true,
      framed: ["dog.bus", "option-e"],
    });
  });

  test("of the tree grown: each node still to grow ringed, refused once none is", () => {
    const grown = named("tree-lesson-key-grown");
    expect(answerShown(grown, { grown: ["root", "ship"] })).toMatchObject({
      whole: true,
      framed: ["bus", "car"],
    });
    expect(answerShown(grown, { grown: ["bus", "car", "root", "ship"] })).toBe("no-answer");
  });

  test("of the tree grown beside the nodes that grow alone: those still to grow, and no other", () => {
    const branch = named("enumeration-3-key-grown");
    expect(answerShown(branch, { grown: ["root", "two", "two.four"] })).toMatchObject({
      framed: ["two.zero", "two.eight"],
    });
    const whole = ["root", "two", "two.eight", "two.four", "two.zero"];
    expect(answerShown(branch, { grown: whole })).toBe("no-answer");
  });

  test("is refused with no goal, on a scene of coins and where the order lacks the leaf", () => {
    expect(answerShown(named("tree-look"), {})).toBe("no-goal");
    expect(answerShown(sceneOf(coinsScene), {})).toBe("no-ways");
    expect(answerShown(named("tree-rules-cases"), {})).toBe("other-order");
    const gifts = sceneOf({
      things: { a: { name: "A" }, b: { name: "B" }, c: { name: "C" } },
      from: ["a", "b", "c"],
      pick: 2,
      ways: "lists",
      order: "after",
      moves: ["grow-all"],
      goal: { ways: { ask: "missing", shown: ["a.b", "a.c", "b.a", "b.c", "c.a"] } },
    });
    expect(answerShown(gifts, {})).toBe("other-order");
    expect(answerShown(gifts, { grown: ["root"], order: "any" })).toMatchObject({
      framed: ["c.b"],
    });
  });

  test("lies with another of its version, each part once and the tree whole where either lays it", () => {
    const ways = surely(waysShown(key, {}));
    const answer = surely(answerShown(key, {}));
    expect(joined(ways, answer)).toEqual(answer);
    expect(joined({ ...NOTHING, struck: ["a"] }, ways)).toEqual({
      ...ways,
      struck: ["a"],
    });
  });
});

describe("what a showing lays", () => {
  test("the key's tree whole: the leaves and their branches faded, a badge with each way's number", () => {
    const l = layout(key, PANEL);
    const state: State = { grown: ["root"] };
    const { figures, stamps, marks } = shownLaid(l, key, state, surely(answerShown(key, state)));
    expect(stamps).toHaveLength(6);
    for (const stamp of stamps) expect(stamp.look).toBe("thing faded");
    expect(figures.filter((f) => f.look === "branch faded")).toHaveLength(3);
    const numbers = figures.filter((f) => f.look === "shown-way");
    expect(numbers.map((f) => (f.el === "text" ? f.text : ""))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
    ]);
    for (const [i, badge] of figures.filter((f) => f.look === "shown-badge").entries()) {
      const b = bounds(badge);
      const cell = l.nodes.get(KEY_WAYS[i] as string)?.box;
      const at = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
      expect(cell !== undefined && within(at, cell), KEY_WAYS[i]).toBe(true);
    }
    expect(marks).toEqual([{ id: "option-6", kind: "answer" }]);
  });

  test("a stroke across the leaf a rule takes away, within its cell, and nothing faded on a tree grown whole", () => {
    const l = layout(rule, PANEL);
    const { figures, stamps } = shownLaid(l, rule, {}, surely(waysShown(rule, {})));
    expect(stamps).toEqual([]);
    expect(figures.filter((f) => f.look === "branch faded")).toEqual([]);
    const strokes = figures.filter((f) => f.look === "shown-strike");
    expect(strokes).toHaveLength(1);
    const b = bounds(strokes[0] as (typeof strokes)[number]);
    const cell = l.nodes.get("car.drum")?.box;
    const at = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
    expect(cell !== undefined && within(at, cell)).toBe(true);
  });

  test("a branch cut off struck once, nothing laid past it but what the state has laid", () => {
    const clowns = named("enumeration-3-fork");
    const l = layout(clowns, PANEL, "any", [], true);
    const laid = (state: State) => {
      const { figures, stamps } = shownLaid(l, clowns, state, surely(waysShown(clowns, state)));
      return {
        strikes: figures.filter((f) => f.look === "shown-strike").length,
        faded: stamps.length,
        branches: figures.filter((f) => f.look === "branch faded").length,
      };
    };
    // Five pairs faded with their two ends each; the sixth struck at the pair, with no ends.
    const start = { grown: ["root", "hat", "cap", "crown"] };
    expect(laid(start)).toEqual({ strikes: 1, faded: 10, branches: 5 });
    // The forbidden pair grown by the fork's wrong option: the pair and its two ends struck.
    const wrong = { grown: ["root", "hat", "cap", "crown", "hat.umbrella"] };
    expect(laid(wrong)).toEqual({ strikes: 3, faded: 10, branches: 5 });
  });

  test("a set a rule forbids cut in either order of its things, and laid once in the order after", () => {
    const trio = sceneOf({
      things: { a: { name: "A" }, b: { name: "B" }, c: { name: "C" }, d: { name: "D" } },
      from: ["a", "b", "c", "d"],
      pick: 3,
      ways: "sets",
      rules: [{ apart: ["a", "b"] }],
      moves: ["grow-all"],
      goal: { ways: { ask: "count" } },
    });
    const any = surely(waysShown(trio, { grown: ["root"], order: "any" }));
    expect(any.numbered).toEqual(["a.c.d", "b.c.d"]);
    expect(any.struck).toEqual(expect.arrayContaining(["a.b", "b.a", "c.a.b", "d.b.a"]));
    const after = surely(waysShown(trio, { grown: ["root"], order: "after" }));
    expect(after.struck).toEqual(["a.b", "a.b.c", "a.b.d"]);
  });

  test("a branch cut off laid on to the nodes an answer rings past the cut", () => {
    const lists = sceneOf({
      things: { a: { name: "A" }, b: { name: "B" }, c: { name: "C" } },
      from: ["a", "b", "c"],
      pick: 3,
      ways: "lists",
      rules: [{ who: "a", is: "not-at", place: "left-end" }],
      moves: ["grow"],
      goal: { ways: { ask: "grown" } },
    });
    const l = layout(lists, PANEL);
    const start: State = { grown: ["root"] };
    const both = joined(surely(waysShown(lists, start)), surely(answerShown(lists, start)));
    const { stamps, marks } = shownLaid(l, lists, start, both);
    const seen = new Set(stamps.map((s) => s.box));
    for (const { id } of marks) {
      const n = l.nodes.get(id);
      expect(id.length === 1 || (n?.stamp != null && seen.has(n.stamp.box)), id).toBe(true);
    }
    // The branch still ends where nothing past it is ringed.
    expect(seen.has(l.nodes.get("a.b.c")?.stamp?.box as never)).toBe(false);
  });

  test('the fork\'s leaves that repeat a handshake faded with their "=" where no state lays them', () => {
    const state: State = { grown: ["root"], order: "any" };
    const l = layout(fork, PANEL, "any");
    const { figures } = shownLaid(l, fork, state, surely(waysShown(fork, state)));
    expect(figures.filter((f) => f.look === "same faded")).toHaveLength(6);
    expect(figures.filter((f) => f.look === "shown-way")).toHaveLength(6);
  });

  test("the riddle's root alone: the whole tree faded, and a node not laid ringed round its cell by a showing alone", () => {
    const l = layout(box, PANEL);
    const parts = partsOf(l, box, { grown: [] }, "en");
    const ring = { ...NOTHING, whole: true, framed: ["frog.kite", "option-8"] };
    const boxes = markBoxes(l, parts, ring);
    expect(parts.map((p) => p.id)).not.toContain("frog.kite");
    expect(boxes.get("frog.kite")).toEqual(l.nodes.get("frog.kite")?.box);
    expect(boxes.has("duck.bell")).toBe(false);
    expect(markBoxes(l, parts, undefined).has("frog.kite")).toBe(false);
    expect(boxes.get("option-8")).toEqual(parts.find((p) => p.id === "option-8")?.box);
    const { stamps } = shownLaid(l, box, { grown: [] }, surely(waysShown(box, { grown: [] })));
    expect(stamps).toHaveLength(10);
  });

  test("the parts' words after the state's, in both languages", () => {
    const l = layout(rule, PANEL);
    const parts = partsOf(l, rule, {}, "en");
    const showing = surely(answerShown(rule, {}));
    const look = (lang: "en" | "ru", id: string) =>
      shownSaid(lang === "en" ? parts : partsOf(l, rule, {}, "ru"), showing, lang).find(
        (p) => p.id === id,
      )?.look;
    expect(look("en", "bus.kite")).toBe("way 1");
    expect(look("en", "car.drum")).toBe("struck out");
    expect(look("en", "option-5")).toBe("answer");
    expect(look("en", "car")).toBe("grown");
    expect(look("ru", "ship.drum")).toBe("вариант 4");
    expect(look("ru", "car.drum")).toBe("вычеркнут");
    expect(look("ru", "option-5")).toBe("ответ");
  });
});

describe("every vector of the mode of ways, its showings at every state its sequences reach", () => {
  test.each(vectors.map((v) => [v.file, v] as const))("%s", (_, v) => {
    const { scene } = v;
    for (const width of WIDTHS) {
      for (const state of v.states) {
        // Each showing of ways lays the tree whole, as the panel lays it under one.
        const l = layout(scene, width, orderOf(scene, state), [], true);
        const panel = { x: 0, y: 0, width, height: l.height };
        const at = `${v.file} ${width} ${JSON.stringify(state)}`;
        for (const shown of [waysShown(scene, state), answerShown(scene, state)]) {
          if (typeof shown === "string") continue;
          const { figures, stamps, marks } = shownLaid(l, scene, state, shown);
          // A branch faded is a branch the state lays once grown, held within the panel there.
          for (const f of figures.filter((drawn) => drawn.look !== "branch faded")) {
            const b = bounds(f);
            const fig = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(fig, panel), `${at} ${f.look}`).toBe(true);
          }
          // A faded thing is a node's own, whose box the state lays once it is grown.
          const own = new Set([...l.nodes.values()].map((n) => n.stamp?.box));
          for (const s of stamps) expect(own.has(s.box), at).toBe(true);
          const boxes = markBoxes(l, partsOf(l, scene, state, "en"), shown);
          for (const m of marks) expect(boxes.has(m.id), `${at} ${m.id}`).toBe(true);
        }
      }
    }
  });
});
