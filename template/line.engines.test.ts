// The handles and a lesson on line, in the engines, as the platform's host plays them: a reply's
// calls in order, stopped at the first not done, in child mode and in grown-up mode; a batch taken
// back by one undo; and the steps of a lesson on counting gaps, a fence on the open line and a
// flowerbed on the ring, laid by view. Every state is held to what the kind's rules give in Node,
// and every message the widget sends to the protocol.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import type { At } from "../cores/kind.ts";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { bundle } from "../scripts/bundle.ts";
import {
  type Call,
  conformance,
  engines,
  launch,
  messages,
  parts,
  played,
  quiet,
  reply,
  type TestHost,
  tap,
  widgetFrame,
} from "./harness.ts";
import type { Page } from "./host.ts";

const slow = { timeout: 60_000 };

const vector = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;

const read = (given: unknown): Scene => {
  const result = line.read(given);
  if (!result.ok) {
    throw new Error(
      `no scene of line: ${JSON.stringify(result.errors)} in ${JSON.stringify(given)}`,
    );
  }
  return result.scene;
};

// A fence of eight posts two metres apart, and eight bushes round a flowerbed: the course's tasks
// of the open row and of the closed line.
const fence = vector("gaps-12-d2-1");
const flowerbed = vector("gaps-12-d3-2");
// A line that takes each operation's move, with no goal.
const every = {
  line: { places: 8, first: 1 },
  operations: { post: {}, cut: {}, jump: { from: 1, step: 2 } },
};

const at = (version: number): At => ({ version, seed: "0" });
const post = (place: number): Move => ({ post: { at: place } });

/** The states the rules give from a scene's start by the moves in turn, each at its version. */
function statesOf(scene: Scene, moves: readonly Move[]) {
  let state = line.start(scene);
  return moves.map((move, i) => {
    state = played(line, scene, state, move, at(i));
    return state;
  });
}

describe.each(engines())("the handles and the lesson of line in %s", (engine) => {
  let host: TestHost;

  beforeAll(async () => {
    host = await launch(engine, await bundle("line"));
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(host.tab, "line")).toEqual([]);
  });

  const open = async (params: Record<string, unknown>) => {
    const answer = await host.tab.evaluate((p) => (globalThis as unknown as Page).host.open(p), {
      seed: "0",
      language: "en",
      theme: "light",
      reduced_motion: true,
      ...params,
    });
    await quiet(host.tab);
    return answer;
  };
  const states = async () => (await messages(host.tab)).filter((m) => m.method === "state");
  const undo = async () => {
    await (await widgetFrame(host.tab)).locator("button.undo").click();
    await quiet(host.tab);
  };

  test(
    "runs a reply's move of each operation in order, each the tutor's, and takes the batch back by one undo",
    slow,
    async () => {
      await open({ scene: every, mode: "grown_up" });
      const answers = await reply(host.tab, { version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["3"] } },
        { handle: "post", arguments: { at: 3 } },
        { handle: "cut", arguments: { at: 4 } },
        { handle: "jump", arguments: { direction: "forward" } },
        { handle: "show_count", arguments: { of: "gaps" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 3 },
      ]);
      const scene = read(every);
      const moves: Move[] = [post(3), { cut: { at: 4 } }, { jump: "forward" }];
      const laid = statesOf(scene, moves);
      await quiet(host.tab);
      expect((await states()).map((m) => m.params)).toEqual(
        moves.map((move, i) => ({
          version: i + 1,
          state: laid[i],
          event: { by: "tutor", move },
        })),
      );

      await undo();
      expect((await states()).at(-1)?.params).toEqual({
        version: 4,
        state: line.start(scene),
        event: { by: "learner", rewind: "undo" },
      });
    },
  );

  test(
    "lets only the shell's handles and the count pass in child mode on a task's scene, and solves once grown-up mode opens",
    slow,
    async () => {
      const scene = read(fence);
      await open({ scene: fence, mode: "child" });
      const shown = await reply(host.tab, { version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["1"] } },
        { handle: "show_count", arguments: { of: "posts" } },
        { handle: "clear" },
        { handle: "post", arguments: { at: 1 } },
        { handle: "show_distance" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-allowed" },
      ]);
      // Each other move and showing of the solver a reply of its own, as a refusal ends a reply:
      // the rights are the handle's class, whatever operations the scene allows.
      const solving: Call[] = [
        { handle: "cut", arguments: { at: 2 } },
        { handle: "jump", arguments: { direction: "forward" } },
        { handle: "show_best_path" },
        { handle: "show_outcomes" },
        { handle: "show_distance" },
        { handle: "show_graph" },
      ];
      for (const [i, call] of solving.entries()) {
        const [answer] = await reply(host.tab, { version: 0, batch: 2 + i }, [call]);
        expect(answer?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      await quiet(host.tab);
      expect(await states()).toEqual([]);

      await host.tab.evaluate(() =>
        (globalThis as unknown as Page).host.notify("mode", { mode: "grown_up" }),
      );
      const solved = await reply(host.tab, { version: 0, batch: 8 }, [
        { handle: "post", arguments: { at: 1 } },
        { handle: "show_best_path" },
        { handle: "post", arguments: { at: 8 } },
      ]);
      expect(solved.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
      ]);
      await quiet(host.tab);

      // The learner plants a post by touch: a reply to the version before it is stale at its move.
      await tap(host.tab, (await parts(host.tab)).get("4"));
      await quiet(host.tab);
      const stale = await reply(host.tab, { version: 2, batch: 9 }, [
        { handle: "highlight", arguments: { parts: ["4"] } },
        { handle: "post", arguments: { at: 5 } },
        { handle: "post", arguments: { at: 6 } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([
        { outcome: "done", version: 3 },
        { outcome: "stale", version: 3 },
      ]);
      await quiet(host.tab);
      const laid = statesOf(scene, [post(1), post(8), post(4)]);
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: laid[0], event: { by: "tutor", move: post(1) } },
        { version: 2, state: laid[1], event: { by: "tutor", move: post(8) } },
        { version: 3, state: laid[2], event: { by: "learner", move: post(4) } },
      ]);
    },
  );

  test(
    "lays the steps of a lesson on a fence and a flowerbed by view, a fork's option from its step's position",
    slow,
    async () => {
      // Points or gaps: two posts with a gap between them, and the fork's option that plants a post
      // in it, which makes two gaps; its other option is a text, with no move. A line or a ring:
      // the same two posts round a flowerbed, where the gap past the last post closes the ring.
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { fence, flowerbed },
          steps: [
            { scene: "fence", moves: [] },
            {
              scene: "fence",
              moves: [post(1), post(3)],
              fork: [{ option: 1, move: post(2) }],
              solver: ["distance"],
              parts: ["1-3"],
            },
            { scene: "flowerbed", moves: [post(1), post(3)], parts: ["1-3", "3-1"] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });
      const view = async (params: Record<string, unknown>) => {
        await host.tab.evaluate(
          (p) => (globalThis as unknown as Page).host.notify("view", p),
          params,
        );
        await quiet(host.tab);
      };
      const row = read(fence);
      const ring = read(flowerbed);
      const [, position] = statesOf(row, [post(1), post(3)]);
      if (position === undefined) throw new Error("the step's position lays no state");
      const option = played(line, row, position, post(2), at(2));
      const [, round] = statesOf(ring, [post(1), post(3)]);

      // The parts a step highlights, as the stage marks a gap: a band along it.
      const bands = async () =>
        (await widgetFrame(host.tab)).locator("path.mark-band.lesson").count();
      await view({ step: 1 });
      expect(await bands()).toBe(1);
      await view({ step: 1, option: 1 });
      // An option with no move in the step's fork is dropped.
      await view({ step: 1, option: 0 });
      // The history starts again at the view: the learner's undo reaches no further back.
      await undo();
      // In a lesson's segment the tutor may solve in child mode: its scenes are no task's.
      const answers = await reply(host.tab, { version: 2, batch: 1 }, [
        { handle: "post", arguments: { at: 8 } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([{ outcome: "done", version: 3 }]);
      await view({ step: 2 });
      // On another scene every part has changed at the view, the ring's gap past its last post too.
      const sent = await parts(host.tab);
      expect([...sent.keys()]).toEqual(expect.arrayContaining(["1-3", "3-1"]));
      expect(await bands()).toBe(2);
      const last = (await messages(host.tab))
        .filter((m) => m.method === "parts" && Array.isArray(m.params?.parts))
        .at(-1);
      expect(last?.params?.version).toBe(4);
      for (const part of (last?.params?.parts ?? []) as readonly { changed: number }[]) {
        expect(part.changed).toBe(4);
      }
      await view({ step: 0 });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: position, event: { by: "walkthrough", step: 1 } },
        { version: 2, state: option, event: { by: "walkthrough", step: 1, option: 1 } },
        {
          version: 3,
          state: played(line, row, option, post(8), at(2)),
          event: { by: "tutor", move: post(8) },
        },
        { version: 4, state: round, event: { by: "walkthrough", step: 2 } },
        { version: 5, state: line.start(row), event: { by: "walkthrough", step: 0 } },
      ]);
    },
  );
});
