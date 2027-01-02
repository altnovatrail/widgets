// The mode of a point moved of bars: its keys against the gap and the sum worked out from a share,
// in whole tenths or hundredths alone; what its reading refuses; the shares a touch paints from
// either end; what a state from outside reads as; the graph's count of states; and the parts with
// what a step hides of them.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isTenfold } from "./modes.ts";
import { parts } from "./parts.ts";
import {
  markedOf,
  marksOf,
  shiftSupposed,
  type TenfoldScene,
  type TenfoldState,
  writtenOf,
} from "./tenfold.ts";

type Json = Record<string, unknown>;

function read(scene: unknown): TenfoldScene {
  const done = bars.read(scene);
  if (!done.ok || !isTenfold(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

/** The messages of what a scene is refused for, each after its path. */
const refused = (scene: unknown): string[] => {
  const done = bars.read(scene);
  return done.ok ? [] : done.errors.map(({ path, message }) => `${path}: ${message}`);
};

const plays = (scene: TenfoldScene, ...moves: unknown[]) => {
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

const moved = (members: Json = {}, root: Json = {}): Json => ({
  tenfold: { names: ["Short", "Long"], places: 1, gap: 306, ...members },
  operations: { mark: {}, write: { numbers: [34, 306] } },
  goal: { shifted: { of: "one" } },
  ...root,
});

describe("a scene of a point moved", () => {
  test("has the key of each goal by the gap and the sum of a share and ten or a hundred", () => {
    for (const one of [1, 15, 34, 99]) {
      for (const [by, times] of [
        [1, 10],
        [2, 100],
      ] as const) {
        for (const [tells, told, shares] of [
          ["gap", one * times - one, times - 1],
          ["both", one * times + one, times + 1],
        ] as const) {
          const answers = { shares, one, ten: one * times };
          for (const [of, answer] of Object.entries(answers)) {
            const scene = {
              tenfold: { names: ["Short", "Long"], places: 2, by, [tells]: told },
              goal: { shifted: { of } },
            };
            expect(bars.asks?.(read(scene))).toMatchObject({ value: answer, witness: answers });
          }
        }
      }
    }
  });

  test("is refused for what no two strips are", () => {
    expect(refused({ tenfold: 5 })).toHaveLength(1);
    expect(refused(moved({ gap: 1.5 }))[0]).toMatch(/^\/tenfold\/gap/);
    expect(refused(moved({ gap: 9999 }))[0]).toMatch(/10000 at most/);
    expect(refused(moved({ by: 3 }))[0]).toMatch(/^\/tenfold\/by/);
    expect(refused(moved({ options: [5, { id: "034" }] }))[0]).toMatch(/^\/tenfold\/options/);
    expect(refused(moved({}, { operations: { write: 5 } }))[0]).toMatch(/^\/operations\/write/);
    expect(refused(moved({}, { goal: undefined, operations: { suppose: {} } }))).toHaveLength(1);
  });

  test("paints a gap from the end of the long strip, both from the short strip on", () => {
    const gap = read(moved());
    expect(marksOf(gap)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const sum = { tenfold: { names: ["A", "B"], places: 1, both: 374 }, operations: { mark: {} } };
    expect(marksOf(read(sum))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(marksOf(read({ tenfold: { ...sum.tenfold, both: 101, by: 2 } }))).toEqual([1, 2, 101]);
    expect(plays(gap, { mark: 11 })).toBe("no-share");
    expect(plays(gap, { mark: 9 }, { mark: 9 })).toEqual({ marked: 0, written: null });
  });

  test("meets its goal by the shares painted or by the number written, whatever else stands", () => {
    const one = read(moved());
    expect(bars.meets(one, plays(one, { mark: 3 }, { write: 34 }) as AnyState)).toBe(true);
    expect(bars.meets(one, plays(one, { write: 306 }) as AnyState)).toBe(false);
    const shares = read(moved({}, { goal: { shifted: { of: "shares" } } }));
    expect(bars.meets(shares, plays(shares, { mark: 9 }) as AnyState)).toBe(true);
    expect(bars.meets(shares, plays(shares, { mark: 10 }) as AnyState)).toBe(false);
  });

  test("lets the number written go as one is supposed, so that one tap writes it again", () => {
    const scene = read(moved({}, { operations: { write: { numbers: [34, 306] }, suppose: {} } }));
    const supposed = plays(scene, { write: 34 }, { suppose: { asked: 1 } });
    expect(supposed).toEqual({ written: null, supposed: { asked: 1 } });
    expect(plays(scene, { write: 34 }, { suppose: { asked: 1 } }, { write: 34 })).toEqual({
      written: 34,
      supposed: null,
    });
  });

  test("reads from outside what the moves reach alone", () => {
    const scene = read(moved());
    for (const marked of [11, -1, 1.5, "9"]) expect(markedOf(scene, { marked })).toBe(0);
    for (const written of [35, "34"]) expect(writtenOf(scene, { written })).toBeNull();
    expect(shiftSupposed(scene, { supposed: { asked: 34 } } as TenfoldState)).toBeNull();
    for (const state of [null, {}, 3]) {
      expect([markedOf(scene, state), writtenOf(scene, state)]).toEqual([0, null]);
    }
  });

  test("makes a graph of at most 588 states, with every share, number and option", () => {
    const options = [34, 1, 2, 3, 4, 5].map((n) => ({ id: `${n}` }));
    const most = {
      tenfold: { names: ["A", "B"], places: 1, both: 374, options },
      operations: { mark: {}, write: { numbers: [1, 2, 3, 4, 5, 34] }, suppose: {} },
      goal: { shifted: { of: "one" } },
    };
    expect(graphOf(most)).toBe(12 * 7 * 7);
  });

  test("names its parts, less what a step hides", () => {
    const scene = read(moved({ options: [{ id: "34" }, { id: "306" }] }));
    const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map(({ id }) => id);
    expect(ids()).toEqual([
      ...["one", "ten"],
      ...Array.from({ length: 10 }, (_, i) => `ten-${i + 1}`),
      ...["told", "marked", "asked", "number-34", "number-306", "option-34", "option-306"],
    ]);
    const hidden = ["told", "marked", "asked", "number-34", "option-306"];
    expect(ids(hidden)).toEqual(ids().filter((id) => !hidden.includes(id)));
    expect(ids(["one", "ten-3"])).toEqual(ids());
  });
});
