// Grade 4's lesson of patterns on line, in the engines, as the platform's host plays it: its stages
// laid by view — the riddle's row, the key's eight cards that a learner joins in pairs by two taps
// each, first with the options hidden and then with them, the fork's options a count of pairs
// each —, no card moving as an arc is laid or between the steps. Every message the widget sends is
// held to the protocol. A file apart from the other scenarios of line, so that Vitest's workers
// play it beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const vector = (name: string) => vectorScene("line", `patterns-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  fork_next: vector("fork-next"),
};
const hidden = ["box"];
const tried: readonly Move[] = [
  { suppose: { pairs: 2 } },
  { suppose: { pairs: 3 } },
  { suppose: { pairs: 2, alone: true } },
];

describe.each(engines())("grade 4's lesson of patterns on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const boxesOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[]) =>
    ids.map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      return part;
    });
  const row = (places: number) => Array.from({ length: places }, (_, i) => String(i + 1));

  test("joins the key's cards in pairs by touch, the row still under the arcs", slow, async () => {
    const ready = await open({
      mode: "child",
      segment: {
        scenes,
        steps: [
          { scene: "riddle", moves: [] },
          { scene: "key", moves: [], hidden },
          { scene: "key", moves: [{ pair: [1, 8] }] },
          { scene: "fork", moves: [], fork: tried.map((move, option) => ({ option, move })) },
          { scene: "fork_next", moves: [] },
        ],
      },
    });
    expect(ready.result).toMatchObject({ kind: "line", version: 0 });

    // The riddle: the guess is a tap on a number.
    await tapOn("box-n96");

    // The key: two taps join a pair, a tap on either parts it.
    await view({ step: 1 });
    const first = await parts(tab());
    expect(first.has("box-n116")).toBe(false);
    for (const { width, height } of boxesOf(first, row(8))) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
    await tapOn("2");
    await tapOn("7");
    expect(await drawn("path.arc")).toBe(1);
    const joined = await parts(tab());
    expect(joined.has("pair-2-7")).toBe(true);
    expect(boxesOf(joined, row(8))).toEqual(boxesOf(first, row(8)));
    await tapOn("7");
    expect(await drawn("path.arc")).toBe(0);

    // The program's pair, and the options under the same row.
    await learnerMoves(false);
    await view({ step: 2 });
    const second = await parts(tab());
    expect(second.has("pair-1-8")).toBe(true);
    expect(boxesOf(second, row(8))).toEqual(boxesOf(first, row(8)));
    const reported = (await states()).length;
    expect(await hint(["1", "8"], reported, 1)).toMatchObject({ outcome: "done" });

    // The fork: each option its count of pairs, dashed; the card left out or doubled ringed.
    await view({ step: 3 });
    const bare = await parts(tab());
    for (const [option, [arcs, rings]] of (
      [
        [2, 1],
        [3, 1],
        [3, 0],
      ] as const
    ).entries()) {
      await view({ step: 3, option });
      expect(await drawn("path.arc.supposed"), String(option)).toBe(arcs);
      expect(await drawn("circle.break"), String(option)).toBe(rings);
      expect(boxesOf(await parts(tab()), row(5))).toEqual(boxesOf(bare, row(5)));
    }
    await view({ step: 4 });
    expect(await drawn("path.arc")).toBe(0);

    const key = read(scenes.key);
    const told = (await states()).map((m) => m.params as { state: unknown; event: unknown });
    const pair = { pair: [2, 7] };
    expect(told).toContainEqual(
      expect.objectContaining({
        state: played(line, key, line.start(key), pair, at(0)),
        event: { by: "learner", move: pair },
      }),
    );
  });
});
