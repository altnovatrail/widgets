// The solver's showings of a queue, worked out in Node: the answer the clues or the story give, two
// queues that fit where they cannot tell, each step of a derivation — a try's among them — and its
// words, where each lies on the stage, and what the showings refuse.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import type { OrderOptions } from "../../kinds/line/order.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { aboveName } from "./clear.ts";
import { layout, type Point } from "./layout.ts";
import { picture } from "./picture.ts";
import { BREAK_OUT } from "./suppose.ts";
import { stepLine } from "./text.ts";
import { orderGoal, queueAnswer, queueStep, toldLaid } from "./told.ts";

const vector = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const goalOf = (scene: Scene) => orderGoal(scene) as OrderOptions;
const laid = (crossed: boolean, ...names: [number, string | null][]) =>
  names.map(([place, name]) => ({ place, name, crossed }));

describe("the answer of a queue", () => {
  test('lays the names the clues decide on the "?", and frames the answer of the box', () => {
    const key = vector("ordering-key");
    expect(queueAnswer(key.line, goalOf(key))).toEqual({
      laid: laid(false, [1, "ben"], [2, "nia"], [3, "rio"]),
      box: ["ben"],
      rings: [],
    });
    // A place's number answers: a box of names frames none of them.
    const bus = vector("ordering-bus-queue-places");
    expect(queueAnswer(bus.line, goalOf(bus))).toMatchObject({
      laid: laid(false, [1, "ali"], [2, "leo"], [4, "kim"]),
      box: [],
    });
  });

  test("lays the queue a story makes on every place of the queue, one it leaves empty bare", () => {
    const boat = vector("ordering-boat-goat-leaves");
    expect(queueAnswer(boat.line, goalOf(boat))).toEqual({
      laid: laid(false, [1, "duck"], [2, "koala"], [3, "panda"], [4, null]),
      box: ["panda"],
      rings: [],
    });
  });

  test('lays the queue the clues decide before a story on the "?" a learner fills', () => {
    const race = vector("ordering-race-fill-then-pass");
    expect(queueAnswer(race.line, goalOf(race))).toEqual({
      laid: laid(false, [1, "kit"], [3, "nur"], [4, "ezi"]),
      box: [],
      rings: [],
    });
  });

  test("lays the first of two queues that fit, rings where the second differs and frames the option", () => {
    const fork = vector("ordering-fork-answer");
    expect(queueAnswer(fork.line, goalOf(fork))).toEqual({
      laid: laid(false, [1, "ema"], [2, "jon"], [3, "kai"]),
      box: ["untold"],
      rings: [1, 2],
    });
  });

  test("tells a goal of a queue from a scene with none or with another", () => {
    expect(orderGoal(vector("ordering-fork"))).toBe("no-goal");
    expect(orderGoal(vector("patterns-key"))).toBe("no-rule");
  });
});

describe("a step of a queue's derivation", () => {
  test("crosses the name on each place it lost, rings those left and says the clues by their numbers", () => {
    const key = vector("ordering-key");
    const goal = goalOf(key);
    expect(queueStep(key.line, goal, 1)).toEqual({
      laid: laid(true, [1, "lia"], [2, "lia"], [3, "lia"]),
      box: [],
      rings: [4],
      step: { n: 1, by: ["given"] },
    });
    expect(queueStep(key.line, goal, 4)).toMatchObject({ box: ["ben"], rings: [1] });
    expect(queueStep(key.line, goal, 5)).toBe("no-step");
    const bus = vector("ordering-bus-queue-places");
    expect(queueStep(bus.line, goalOf(bus), 4)).toMatchObject({ step: { n: 4, by: ["one-each"] } });
  });

  test("shows a try as one step, the place tried crossed and the name it leaves with no place", () => {
    const swing = vector("ordering-swing-queue-gus");
    expect(queueStep(swing.line, goalOf(swing), 5)).toEqual({
      laid: laid(true, [2, "gus"]),
      box: ["gus"],
      rings: [3],
      step: { n: 5, stuck: "Yan" },
    });
  });

  test("has none where the answer has no derivation", () => {
    for (const name of ["ordering-fork-answer", "ordering-riddle"]) {
      const scene = vector(name);
      expect(queueStep(scene.line, goalOf(scene), 1), name).toBe("no-steps");
    }
    // The clues decide the queue before a story is played on it: their steps are the witness's.
    const race = vector("ordering-race-fill-then-pass");
    expect(queueStep(race.line, goalOf(race), 2)).toMatchObject({ step: { n: 2, by: [2] } });
  });

  test("says why in the bar, in English and in Russian", () => {
    expect(stepLine({ n: 2, by: [1, 2] }, "en")).toBe("Step 2: by clues 1 and 2.");
    expect(stepLine({ n: 1, by: ["given"] }, "en")).toBe("Step 1: by the name given on its place.");
    expect(stepLine({ n: 3, by: [2, "one-each"] }, "en")).toBe(
      "Step 3: by clue 2 and one name to a place.",
    );
    expect(stepLine({ n: 5, stuck: "Yan" }, "en")).toBe(
      "Step 5: a try, which leaves Yan no place.",
    );
    expect(stepLine({ n: 4, by: [1, 2, 3] }, "ru")).toBe("Шаг 4: по условиям 1, 2 и 3.");
    expect(stepLine({ n: 3, by: ["one-each"] }, "ru")).toBe(
      "Шаг 3: по правилу «на месте одно имя».",
    );
    expect(stepLine({ n: 5, stuck: "Yan" }, "ru")).toBe("Шаг 5: проба. Yan: места не остаётся.");
  });
});

describe("a showing of a queue on the stage", () => {
  test("lays a name faded where the place lacks it, crossed where a step takes the place", () => {
    const key = vector("ordering-key");
    const l = layout(key.line, PAGE_WIDTH);
    const filled: State = { posts: [], filled: { "1": "ben", "2": "rio" } };
    const answer = toldLaid(picture(key, filled), l, queueAnswer(key.line, goalOf(key)));
    // Ben stands on place 1 already; Rio on place 2 is covered by Nia, and Rio laid on place 3.
    expect(answer.names.map((name) => name.name?.text)).toEqual(["Nia", "Rio"]);
    expect(answer.names.every((name) => name.cross.length === 0)).toBe(true);
    expect(answer.frames).toHaveLength(1);
    const step = toldLaid(picture(key, filled), l, queueStep(key.line, goalOf(key), 2) as never);
    expect(step.names.map((name) => [name.at, name.cross.length])).toEqual([
      [l.spots[1]?.at, 2],
      [l.spots[3]?.at, 2],
    ]);
    expect(step.rings).toEqual([
      aboveName(l.spots[2]?.at as Point, l.thing, l.thing / 2 + BREAK_OUT),
    ]);
  });

  test("lays a place the story leaves empty bare, and frames the option's whole cell", () => {
    const boat = vector("ordering-boat-goat-leaves");
    const shown = picture(boat, line.start(boat));
    const l = layout(boat.line, PAGE_WIDTH);
    const story = toldLaid(shown, l, queueAnswer(boat.line, goalOf(boat)));
    // The queue before the story holds the first three where they stay; the goat's place goes bare.
    expect(story.names).toEqual([]);
    expect(story.bare).toHaveLength(1);
    expect(story.bare[0]?.x).toBeLessThan(l.spots[4]?.at.x ?? 0);
    const fork = vector("ordering-fork-answer");
    const answer = toldLaid(
      picture(fork, line.start(fork)),
      layout(fork.line, PAGE_WIDTH),
      queueAnswer(fork.line, goalOf(fork)),
    );
    expect(answer.names).toHaveLength(3);
    expect(answer.rings).toHaveLength(2);
    expect(answer.frames).toHaveLength(1);
  });
});
