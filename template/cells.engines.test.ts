// The handles and a lesson on cells, in the engines, as the platform's host plays them: a reply's
// calls in order, each change the tutor's, a batch taken back by one undo, a reply stopped at its
// first stale call, a solve handle refused in child mode on a task's scene, and a lesson's steps
// laid by view. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import { engines, played, quiet } from "./harness.ts";
import type { Page } from "./host.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const vector = { scene: vectorScene("cells", "fold-4x4-a1") };
const scene = sceneOf(cells, vector.scene);
const fold = (line: string) => ({ fold: { line } });

describe.each(engines())("the handles and the lesson of cells in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode } = scenarios("cells", engine);

  test(
    "runs a reply's calls in order, each change the tutor's, and takes the batch back by one undo",
    slow,
    async () => {
      await open({ scene: vector.scene, mode: "grown_up" });
      const answers = await reply({ version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["A1"] } },
        { handle: "fold", arguments: { line: "v1" } },
        { handle: "fold", arguments: { line: "h1" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
      ]);
      const first = played(cells, scene, cells.start(scene), fold("v1"), at(0));
      const second = played(cells, scene, first, fold("h1"), at(1));
      await quiet(tab());
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "tutor", move: fold("v1") } },
        { version: 2, state: second, event: { by: "tutor", move: fold("h1") } },
      ]);

      await undo();
      expect((await states()).at(-1)?.params).toEqual({
        version: 3,
        state: cells.start(scene),
        event: { by: "learner", rewind: "undo" },
      });
    },
  );

  test(
    "stops a reply at its first stale call, once the learner has moved since the version it answers",
    slow,
    async () => {
      await open({ scene: vector.scene, mode: "grown_up" });
      await reply({ version: 0, batch: 1 }, [{ handle: "fold", arguments: { line: "v1" } }]);
      await quiet(tab());
      await undo();
      const sent = (await tab().evaluate(
        () => (globalThis as unknown as Page).host.sessions.at(-1)?.sent.length,
      )) as number;
      const answers = await reply({ version: 1, batch: 2 }, [
        { handle: "highlight", arguments: { parts: ["A1"] } },
        { handle: "fold", arguments: { line: "v2" } },
        { handle: "fold", arguments: { line: "h1" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "stale", version: 2 },
      ]);
      expect(
        await tab().evaluate(
          () => (globalThis as unknown as Page).host.sessions.at(-1)?.sent.length,
        ),
      ).toBe(sent + 2);
      await quiet(tab());
      expect((await states()).map((m) => m.params?.version)).toEqual([1, 2]);
    },
  );

  test(
    "refuses a solve handle in child mode on a task's scene, and runs it once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: vector.scene, mode: "child" });
      const refused = await reply({ version: 0, batch: 1 }, [
        { handle: "show_names" },
        { handle: "fold", arguments: { line: "v1" } },
        { handle: "show_distance" },
      ]);
      expect(refused.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-allowed" },
      ]);
      await quiet(tab());
      expect(await states()).toEqual([]);

      await mode("grown_up");
      const done = await reply({ version: 0, batch: 2 }, [
        { handle: "fold", arguments: { line: "v1" } },
      ]);
      expect(done.map((a) => a.result)).toEqual([{ outcome: "done", version: 1 }]);
      await quiet(tab());
    },
  );

  test(
    "lays a lesson's steps by view, a fork's option played from its step's position",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { square: vector.scene },
          steps: [
            { scene: "square", moves: [] },
            {
              scene: "square",
              moves: [fold("v1")],
              fork: [
                { option: 0, move: fold("v2") },
                { option: 2, move: fold("h1") },
              ],
              solver: ["distance"],
            },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      const position = played(cells, scene, cells.start(scene), fold("v1"), at(0));
      const option = played(cells, scene, position, fold("h1"), at(1));

      await view({ step: 1 });
      await view({ step: 1, option: 2 });
      // An option with no move in the step's fork is dropped.
      await view({ step: 1, option: 1 });
      // The history starts again at the view: the learner's undo reaches no further back.
      await undo();
      // In a lesson's segment the tutor may solve in child mode: its scenes are no task's.
      const answers = await reply({ version: 2, batch: 1 }, [
        { handle: "fold", arguments: { line: "v2" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([{ outcome: "done", version: 3 }]);
      await view({ step: 0 });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: position, event: { by: "walkthrough", step: 1 } },
        { version: 2, state: option, event: { by: "walkthrough", step: 1, option: 2 } },
        {
          version: 3,
          state: played(cells, scene, option, fold("v2"), at(2)),
          event: { by: "tutor", move: fold("v2") },
        },
        { version: 4, state: cells.start(scene), event: { by: "walkthrough", step: 0 } },
      ]);
    },
  );
});
