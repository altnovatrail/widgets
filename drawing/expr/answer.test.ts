// What the solver's showings of expr lay, read off the chain: the run's numbers on the tiles the
// scene leaves empty, the machine turned round, the answer of the tile or the box asked, and why
// each is refused; two showings of one version as one; what a showing writes on the places to fill,
// the turned machine it lays whole in the row's room where the scene lays none or a lesson's step
// hides a turned box, and the card among the options it marks.
import { describe, expect, test } from "vitest";
import type { Card } from "../../kinds/expr/chain.ts";
import { expr } from "../../kinds/expr/index.ts";
import type { Scene } from "../../kinds/expr/kind.ts";
import cases from "../../kinds/expr/vectors/expr-cases.json" with { type: "json" };
import fork from "../../kinds/expr/vectors/expr-lesson-fork.json" with { type: "json" };
import key from "../../kinds/expr/vectors/expr-lesson-key.json" with { type: "json" };
import limit from "../../kinds/expr/vectors/expr-limit.json" with { type: "json" };
import given from "../../kinds/expr/vectors/expr-turned-given.json" with { type: "json" };
import hidden from "../../kinds/expr/vectors/rules-machine-hidden-box.json" with { type: "json" };
import lost from "../../kinds/expr/vectors/rules-machine-lost-sticker.json" with { type: "json" };
import back from "../../kinds/expr/vectors/rules-machine-three-boxes-back.json" with {
  type: "json",
};
import four from "../../kinds/expr/vectors/rules-machine-what-went-in-take-four.json" with {
  type: "json",
};
import mouse from "../../kinds/expr/vectors/rules-mouse-eight-runs.json" with { type: "json" };
import cards from "../../kinds/expr/vectors/rules-two-cards-two-steps.json" with { type: "json" };
import {
  answerShown,
  joined,
  laidTurned,
  runShown,
  type Showing,
  showingMarks,
  shownOn,
  turnedShown,
} from "./answer.ts";
import { layout } from "./layout.ts";

const read = (scene: unknown): Scene => {
  const r = expr.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const shown = (of: Showing | string): Showing => {
  if (typeof of === "string") throw new Error(`refused: ${of}`);
  return of;
};
// The key's machine with no turned row, and with it, asked as the key's fourth step asks it.
const { turned: _, ...chain } = key.scene;
const k = read(chain);
const t = read({ ...key.scene, goal: { turned: true } });

describe("the run", () => {
  test("is the number of every tile the scene leaves empty, the tile asked the answer's", () => {
    expect(runShown(k)).toEqual({ run: new Map([["tile-2", 15]]), turned: null, answer: null });
    // Back from the tile out, through three boxes.
    expect([...shown(runShown(read(back.scene))).run]).toEqual([
      ["tile-2", 19],
      ["tile-3", 11],
    ]);
    // Beside a box asked, the tile before it by the boxes one knows.
    expect([...shown(runShown(read(lost.scene))).run]).toEqual([["tile-2", 15]]);
    // A showing is the scene's: a chain past the kind's limits shows its run as any does.
    expect([...shown(runShown(read(limit.scene))).run]).toEqual([
      ["tile-1", 3],
      ["tile-2", 4],
    ]);
  });

  test("is refused where no tile is empty, and on rule cards and a walk", () => {
    expect(runShown(read(four.scene))).toBe("no-run");
    expect(runShown(read({ ...chain, chain: { ops: ["+5", "-3"], tiles: ["?", 15, 12] } }))).toBe(
      "no-run",
    );
    expect(runShown(read(cards.scene))).toBe("no-chain");
    expect(runShown(read(mouse.scene))).toBe("no-chain");
  });
});

describe("the machine turned round", () => {
  test("is the opposite of each box, from the left, with a turned row or none", () => {
    expect(turnedShown(k)).toEqual({ run: new Map(), turned: [-5, 3], answer: null });
    expect(shown(turnedShown(t)).turned).toEqual([-5, 3]);
    expect(shown(turnedShown(read(given.scene))).turned).toEqual([-6, 2]);
  });

  test("is refused where a box is asked, where the scene gives every turned box, and on rule cards and a walk", () => {
    expect(turnedShown(read(hidden.scene))).toBe("no-turned");
    expect(turnedShown(read(lost.scene))).toBe("no-turned");
    expect(turnedShown(read({ ...given.scene, turned: ["-6", "+2"] }))).toBe("no-turned");
    expect(turnedShown(read(cards.scene))).toBe("no-chain");
    expect(turnedShown(read(mouse.scene))).toBe("no-chain");
  });
});

describe("the answer", () => {
  test("is the number of the tile asked or the operation of the box asked, with a goal or none", () => {
    expect(answerShown(k)).toEqual({
      run: new Map(),
      turned: null,
      answer: { part: "tile-1", card: 10 },
    });
    expect(shown(answerShown(read(lost.scene))).answer).toEqual({ part: "op-2", card: "-3" });
    expect(shown(answerShown(read(hidden.scene))).answer).toEqual({ part: "op-1", card: "+6" });
    // The fork has no goal, and the key's fourth step asks the turned machine: the "?" is told.
    expect(shown(answerShown(read(fork.scene))).answer).toEqual({ part: "tile-1", card: 11 });
    expect(shown(answerShown(t)).answer).toEqual({ part: "tile-1", card: 10 });
    // The key's second step names the middle tile, left empty: the answer is its number, there.
    const m = read({ ...key.scene, goal: { tile: "tile-2" } });
    expect(shown(answerShown(m)).answer).toEqual({ part: "tile-2", card: 15 });
    expect(showingMarks(m, shown(answerShown(m)), new Map(), null)).toEqual([
      { id: "box-15", kind: "answer" },
    ]);
    const given = read({
      chain: { ops: ["+5", "-3"], tiles: [10, null, 12] },
      box: [9, 15],
      goal: { tile: "tile-2" },
    });
    expect(shown(answerShown(given)).answer).toEqual({ part: "tile-2", card: 15 });
  });

  test("is refused where the chain asks no tile and no box, and on rule cards and a walk", () => {
    expect(answerShown(read(cases.scene))).toBe("no-asked");
    expect(answerShown(read(cards.scene))).toBe("no-chain");
    expect(answerShown(read(mouse.scene))).toBe("no-chain");
  });
});

describe("what a showing lays", () => {
  const all = joined(joined(shown(runShown(k)), shown(turnedShown(k))), shown(answerShown(k)));

  test("joins the showings of one version: the runs of both, the turned machine and the answer of either", () => {
    expect(all).toEqual({
      run: new Map([["tile-2", 15]]),
      turned: [-5, 3],
      answer: { part: "tile-1", card: 10 },
    });
    expect(joined(all, shown(runShown(k)))).toEqual(all);
  });

  test("writes the run's numbers, the answer and the opposite of each empty turned box on their places", () => {
    expect([...shownOn(k, all)]).toEqual([
      ["tile-2", { card: 15, look: "run" }],
      ["tile-1", { card: 10, look: "answer" }],
    ]);
    expect([...shownOn(t, shown(turnedShown(t)))]).toEqual([
      ["turn-op-1", { card: "-5", look: "turned" }],
      ["turn-op-2", { card: "+3", look: "turned" }],
    ]);
    // A turned box the scene gives is the layout's.
    const g = read(given.scene);
    expect([...shownOn(g, shown(turnedShown(g))).keys()]).toEqual(["turn-op-2"]);
    expect(shownOn(k, undefined).size).toBe(0);
    expect(shownOn(read(cards.scene), all).size).toBe(0);
  });

  test("lays the turned machine whole in the row's room where the scene lays none: a frame under each box, its opposite, arrows pointing left", () => {
    const l = layout(k, 298);
    const drawn = laidTurned(k, l, all);
    const frames = drawn.filter((d) => d.look === "op laid");
    expect(frames.map((d) => (d.el === "rect" ? [d.x, d.y, d.width, d.height] : []))).toEqual(
      l.ops.map((op) => [op.box.x, op.box.y + 40 + 12, 52, 40]),
    );
    expect(drawn.flatMap((d) => (d.el === "text" ? [`${d.look} ${d.text}`] : []))).toEqual([
      "shown turned −5",
      "shown turned +3",
    ]);
    // Two arrows beside each box, each a shaft and a head.
    expect(drawn.filter((d) => d.look === "arrow laid")).toHaveLength(8);
    // Nothing of it passes the room kept under the chain, above the row of options.
    for (const d of frames) {
      if (d.el === "rect") expect(d.y + d.height).toBeLessThanOrEqual(l.box?.rule.y ?? 0);
    }
  });

  test("lays the turned machine in the room of each turned box a lesson's step hides", () => {
    const opposite = shown(turnedShown(t));
    const texts = (hidden: readonly string[]) =>
      laidTurned(t, layout(t, 298, hidden), opposite).flatMap((d) =>
        d.el === "text" ? [d.text] : [],
      );
    expect(texts(["turn-op-1", "turn-op-2"])).toEqual(["−5", "+3"]);
    expect(texts(["turn-op-2"])).toEqual(["+3"]);
    expect(texts(["box-take-5"])).toEqual([]);
  });

  test("lays no turned machine of its own where the scene lays the turned row, with no showing of it, or on rule cards", () => {
    expect(laidTurned(t, layout(t, 298), shown(turnedShown(t)))).toEqual([]);
    expect(laidTurned(k, layout(k, 298), shown(runShown(k)))).toEqual([]);
    expect(laidTurned(k, layout(k, 298), undefined)).toEqual([]);
    const rules = read(cards.scene);
    expect(laidTurned(rules, layout(rules, 298), all)).toEqual([]);
    // A showing with fewer boxes than the room lays those it has.
    expect(
      laidTurned(k, layout(k, 298), { ...all, turned: [-5] }).filter((d) => d.el === "text"),
    ).toHaveLength(1);
  });

  test("marks the answer's card of the row of options where the goal asks that tile or box", () => {
    const none = new Map<string, Card>();
    expect(showingMarks(k, all, none, null)).toEqual([{ id: "box-10", kind: "answer" }]);
    const l = read(lost.scene);
    expect(showingMarks(l, shown(answerShown(l)), none, null)).toEqual([
      { id: "box-take-3", kind: "answer" },
    ]);
    // The fork has no goal and no box; the fourth step's box holds operations and its goal is the
    // turned machine.
    const f = read(fork.scene);
    expect(showingMarks(f, shown(answerShown(f)), none, null)).toEqual([]);
    expect(showingMarks(t, shown(answerShown(t)), none, null)).toEqual([]);
    expect(showingMarks(k, shown(runShown(k)), none, null)).toEqual([]);
    expect(showingMarks(k, undefined, none, null)).toEqual([]);
    expect(showingMarks(read(cards.scene), all, none, null)).toEqual([]);
  });

  test("marks the card only while a tap on it gives the answer, or the answer stands", () => {
    const mark = [{ id: "box-10", kind: "answer" }];
    // With no place chosen the tap is the choice of the card, which a wrong card on the place asked
    // outweighs; the answer put there stands.
    expect(showingMarks(k, all, new Map([["tile-1", 9]]), null)).toEqual([]);
    expect(showingMarks(k, all, new Map([["tile-1", 10]]), null)).toEqual(mark);
    expect(showingMarks(k, all, new Map([["tile-2", 9]]), null)).toEqual(mark);
    // With a place chosen the tap puts the card there: the answer on the place asked, over a wrong
    // card too, and a wrong card on another.
    expect(showingMarks(k, all, new Map([["tile-1", 9]]), "tile-1")).toEqual(mark);
    expect(showingMarks(k, all, new Map(), "tile-1")).toEqual(mark);
    expect(showingMarks(k, all, new Map(), "tile-2")).toEqual([]);
    // With the answer on the place asked and that place chosen, its card tapped would take it off.
    expect(showingMarks(k, all, new Map([["tile-1", 10]]), "tile-1")).toEqual([]);
  });
});

describe("boxes that double and halve", () => {
  const doubled = read({
    chain: { ops: ["+6", "double"], tiles: ["?", null, 40] },
    turned: [null, null],
    box: [14, 20, 26, 34, "-6", "halve", "double"],
    goal: { tile: "tile-1" },
  });
  const halved = read({
    chain: { ops: ["+8", "?"], tiles: [22, null, 15] },
    box: ["double", "+15", "+30", "halve"],
    goal: { op: "op-2" },
  });

  test("turn round to a division under a box that multiplies, on the fork's room too", () => {
    const three = read({
      chain: { ops: ["÷4", "+40"], tiles: ["?", null, 60] },
      suppose: [200, 80, 400],
    });
    const turned = shown(turnedShown(three));
    expect(turned.turned).toEqual(["×4", -40]);
    const drawn = laidTurned(three, layout(three, 298), turned);
    expect(drawn.flatMap((d) => (d.el === "text" ? [d.text] : []))).toEqual(["×4", "−40"]);
  });

  test("turn round to halve under double, written in the text language at a word's size", () => {
    const opposite = shown(turnedShown(doubled));
    expect(opposite.turned).toEqual([-6, "halve"]);
    expect([...shownOn(doubled, opposite)]).toEqual([
      ["turn-op-1", { card: "-6", look: "turned" }],
      ["turn-op-2", { card: "halve", look: "turned" }],
    ]);
    const plain = read({ chain: { ops: ["+6", "double"], tiles: ["?", null, 40] }, box: [14] });
    const l = layout(plain, 298, [], "ru");
    const words = laidTurned(plain, l, opposite).flatMap((d) =>
      d.el === "text" ? [[d.text, d.size] as const] : [],
    );
    const c = l.chain;
    expect(words).toEqual([
      ["−6", c?.font],
      ["пополам", (c?.font ?? 0) * (c?.word ?? 0)],
    ]);
  });

  test("answer a box asked by its word, and mark its card", () => {
    const answer = shown(answerShown(halved));
    expect(answer.answer).toEqual({ part: "op-2", card: "halve" });
    expect(showingMarks(halved, answer, new Map(), null)).toEqual([
      { id: "box-halve", kind: "answer" },
    ]);
  });
});
