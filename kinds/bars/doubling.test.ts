// The mode of pieces that double of bars: its keys against a sum worked out the long way; what its
// reading refuses; the helper and the closing, with the two numbers a refusal names; a sum supposed
// and what does not fit of it; what a state from outside reads as; the numbers of parts of a whole;
// the graph's count of states; and the parts with what a step hides of them.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import {
  closedOf,
  type DoublingScene,
  type DoublingState,
  helperOf,
  numberText,
  sumSupposed,
  triedSum,
} from "./doubling.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isDoubling } from "./modes.ts";
import { parts } from "./parts.ts";

type Json = Record<string, unknown>;

const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));

function read(scene: unknown): DoublingScene {
  const done = bars.read(scene);
  if (!done.ok || !isDoubling(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

/** The messages of what a scene is refused for, each after its path. */
const refused = (scene: unknown): string[] => {
  const done = bars.read(scene);
  return done.ok ? [] : done.errors.map(({ path, message }) => `${path}: ${message}`);
};

const plays = (scene: DoublingScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};

const graphOf = (scene: unknown) => {
  const graph = stateGraph(bars, scene, "0");
  if (!graph.ok) throw new Error("no graph");
  expect(graph.graph.nodes.length).toBeLessThanOrEqual(limit);
  expect(graph.graph.work).toBeLessThan(workLimit / 2);
  return graph.graph.nodes.length;
};

const row = (members: Json = {}, root: Json = {}): Json => ({
  doubling: { first: 5, count: 6, ...members },
  operations: { help: { numbers: [1, 5, 10] }, close: {} },
  goal: { doubled: { of: "sum" } },
  ...root,
});

describe("a scene of pieces that double", () => {
  test("has the key of each goal by a sum of its pieces, whatever the first and the count", () => {
    for (const first of [1, 3, 7]) {
      for (let count = 4; count <= 10; count++) {
        const pieces = Array.from({ length: count }, (_, i) => first * 2 ** i);
        const sum = pieces.reduce((all, n) => all + n, 0);
        const answers = { helper: first, piece: sum + first, sum };
        for (const [of, answer] of Object.entries(answers)) {
          const scene = read({ doubling: { first, count }, goal: { doubled: { of } } });
          expect(bars.asks?.(scene), `${first} ${count} ${of}`).toMatchObject({
            key: "value",
            value: answer,
            witness: answers,
          });
        }
      }
    }
  });

  test("is refused for what no strip lays", () => {
    expect(refused({ doubling: 5 })).toHaveLength(1);
    expect(refused(row({ label: "" }))[0]).toMatch(/^\/doubling\/label/);
    expect(refused(row({ count: 11 }))[0]).toMatch(/4 to 10/);
    expect(refused(row({ first: 20, count: 9 }))).toEqual([
      "/doubling/count: a last piece of 5000 at most",
    ]);
    expect(refused(row({}, { operations: { help: 5 } }))[0]).toMatch(/^\/operations\/help/);
    expect(refused(row({}, { goal: { doubled: 5 } }))[0]).toMatch(/^\/goal\/doubled/);
  });

  test("closes the whole strip with the right helper alone, and names the two that are not alike", () => {
    const scene = read(row());
    const all = Array.from({ length: 6 }, (_, i) => ({ close: i + 1 }));
    expect(plays(scene, { help: 5 }, ...all)).toEqual({ helper: 5, closed: 6 });
    expect(bars.meets(scene, plays(scene, { help: 5 }, ...all) as AnyState)).toBe(true);
    expect(bars.meets(scene, plays(scene, { help: 5 }) as AnyState)).toBe(false);
    expect(plays(scene, { help: 1 }, { close: 1 })).toBe("not-alike-1-5");
    expect(plays(scene, { help: 5 }, { close: 3 })).toBe("not-alike-10-20");
    expect(plays(scene, { help: 5 }, { close: 1 }, { close: 3 })).toBe("not-alike-10-20");
    expect(plays(scene, { close: 2 })).toBe("not-alike-5-10");
    expect(plays(scene, { help: 5 }, { close: 1 }, { help: 10 })).toEqual({
      helper: 10,
      closed: 0,
    });
  });

  test("supposes a sum by the helper it takes off the one piece", () => {
    const scene = read(row({}, { operations: { suppose: {} } }));
    expect(triedSum(scene, 315)).toEqual({ helper: 5, closed: 6, broken: null });
    expect(triedSum(scene, 320)).toEqual({ helper: 5, closed: 6, broken: "left-in" });
    expect(triedSum(scene, 319)).toEqual({ helper: 1, closed: 0, broken: "apart" });
    expect(triedSum(scene, 321)).toEqual({ helper: null, closed: 0, broken: "past" });
    expect(bars.meets(scene, { supposed: { asked: 315 } })).toBe(false);
    expect(bars.graphState?.(scene, { supposed: { asked: 315 } })).toEqual({ supposed: null });
  });

  test("reads from outside what the moves reach alone", () => {
    const scene = read(row());
    for (const helper of [2, "5", undefined]) {
      expect(helperOf(scene, { helper })).toBeNull();
    }
    for (const closed of [7, -1, 1.5, "1"]) expect(closedOf(scene, { helper: 5, closed })).toBe(0);
    expect(closedOf(scene, { helper: 1, closed: 3 })).toBe(0);
    for (const state of [null, {}, { supposed: 3 }, { supposed: { asked: 0 } }]) {
      expect(sumSupposed(scene, state as DoublingState)).toBeNull();
    }
  });

  test("writes parts of a whole in lowest terms, and every other number as it is", () => {
    const parted = read({
      doubling: { first: 1, count: 6, parts: true },
      goal: { doubled: { of: "sum" } },
    });
    expect([1, 2, 32, 63, 64].map((n) => numberText(parted, n))).toEqual([
      ...["1/64", "1/32", "1/2", "63/64", "1"],
    ]);
    expect(numberText(read(row()), 320)).toBe("320");
  });

  test("makes a graph of at most 98 states, with the longest row, its helpers and its options", () => {
    const most = row(
      { first: 1, count: 10, options: pills(1023, 2, 3, 4, 5, 6) },
      { operations: { help: { numbers: [1, 2, 3, 4] }, close: {}, suppose: {} } },
    );
    // None, or one of three helpers that close nothing, or the right one with none to ten closed.
    expect(graphOf(most)).toBe((1 + 3 + 11) * 7);
  });

  test("names its parts, less what a step hides", () => {
    const scene = read(row({ count: 4, options: pills(75, 80) }));
    const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map(({ id }) => id);
    expect(ids()).toEqual([
      ...["helper", "piece-1", "piece-2", "piece-3", "piece-4"],
      ...["close-1", "close-2", "close-3", "close-4", "asked", "help-1", "help-5", "help-10"],
      ...["option-75", "option-80"],
    ]);
    const hidden = ["asked", "close-1", "help-1", "option-80"];
    expect(ids(hidden)).toEqual(ids().filter((id) => !hidden.includes(id)));
    expect(ids(["helper", "piece-1"])).toEqual(ids());
    const plain = read({ doubling: { first: 1, count: 4 } });
    expect(parts(plain).map(({ id }) => id)).toEqual(["piece-1", "piece-2", "piece-3", "piece-4"]);
  });
});
