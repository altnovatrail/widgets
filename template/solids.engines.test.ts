// The handles and the lesson of views of solids, in the engines, as the platform's host plays
// them: the lesson's stages laid by view, each hint of its data a call of highlight on its step's
// part, the states steps 2 and 4 of the key expect the very JSON the lesson writes, painted by
// taps, no part moving from step 3 to step 4, the fork's options played out as looks, and the
// solver's showings — what makes a view and the answer —; and a task of the stage solved alone a
// task's scene, its handles refused in child mode and played in grown-up mode, a batch taken back
// by one undo and a reply stopped at its first stale call. Every state is held to what the kind's
// rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { solids } from "../kinds/solids/index.ts";
import type { Move } from "../kinds/solids/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as the box; the key's
// building with its grid from the front to paint and room kept for the grid from above, steps 1
// to 3; the same with the view from the front given and the grid from above to paint, step 4; the
// fork; and the task of the stage solved alone.
const riddle = vectorScene("solids", "solids-lesson-riddle");
const key = vectorScene("solids", "solids-lesson-key");
const above = vectorScene("solids", "solids-lesson-key-from-above");
const fork = vectorScene("solids", "solids-lesson-fork");
const own = vectorScene("solids", "views-tall-one-at-back");
// The states steps 2 and 4 of the key expect, as the lesson writes them.
const fromFront = '{"painted":{"front":["1-1","1-2","1-3","2-1","3-1"]},"chosen":null,"eye":null}';
const fromAbove = '{"painted":{"top":["1-1","1-2","2-2","3-1"]},"chosen":null,"eye":null}';

const choose = (thing: string): Move => ({ choose: thing });
const paint = (square: string): Move => ({ paint: square });
const look = (side: "front" | "right" | "back"): Move => ({ look: side });

describe.each(engines())("the handles and the lesson of views of solids in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "solids",
    engine,
    "keys",
  );

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, and the states of steps 2 and 4 as the lesson writes them",
    slow,
    async () => {
      // The eye at the front, the column 3, 1 and 1 painted square by square.
      const front = ["1-1", "1-2", "1-3", "2-1", "3-1"].map((s) => paint(`view-front-${s}`));
      // The bird's: the back left and middle, the front left and right, row 1 the front.
      const top = ["1-2", "2-2", "1-1", "3-1"].map((s) => paint(`view-top-${s}`));
      const sides = ["front", "right", "back"] as const;
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, above, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: front },
            { scene: "above", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: sides.map((side, option) => ({ option, move: look(side) })),
            },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "solids", version: 0 });

      // Загадка: the learner guesses Mo's picture by a tap on the row of options.
      await tapOn("box-b");

      // Ключ, step 1: the hint rings the tall tower at the front; the tutor shows what makes the
      // view from the front — the low tower at the back left faded behind the tall one.
      await view({ step: 1 });
      expect(await hint(["front-1"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const [makers] = await reply({ version: 2, batch: 2 }, [
        { handle: "show_makers", arguments: { from: "front" } },
      ]);
      expect(makers?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.maker")).toBeGreaterThanOrEqual(3);
      expect(await drawn("path.faded")).toBeGreaterThan(0);

      // Step 2: the hint rings the column of squares 2; the learner paints the view from the
      // front by taps, the state reported the very JSON the lesson writes.
      await view({ step: 2 });
      expect(await drawn("path.maker")).toBe(0);
      const column = ["view-front-2-1", "view-front-2-2", "view-front-2-3"];
      expect(await hint(column, 2, 3)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(3);
      await tapOn(...front.map((m) => (m as { paint: string }).paint));
      const painted = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(painted?.state)).toBe(fromFront);

      // Step 3: the view lays the state shown, so no version; the hint rings the arrow, and the
      // tutor's answer rings Lia's picture, a, within its cell.
      await view({ step: 3 });
      expect(await hint(["arrow"], 7, 4)).toEqual({ outcome: "done", version: 7 });
      const [answer] = await reply({ version: 7, batch: 5 }, [{ handle: "show_answer" }]);
      expect(answer?.result).toEqual({ outcome: "done", version: 7 });
      expect(await drawn("rect.mark.answer")).toBe(1);

      // Step 4: the grid from above comes where room was kept for it, and every part of step 3
      // stays where the pen marked it. The hint rings the tower at the back left; the learner
      // paints the bird's view, and the tutor's answer paints it faded in its grid.
      const before = await parts(tab());
      await view({ step: 4 });
      const after = await parts(tab());
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      expect(await drawn("rect.mark.answer")).toBe(0);
      expect(await hint(["back-1"], 8, 6)).toEqual({ outcome: "done", version: 8 });
      await tapOn(...top.map((m) => (m as { paint: string }).paint));
      const drawnFromAbove = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(drawnFromAbove?.state)).toBe(fromAbove);
      const [shown] = await reply({ version: 12, batch: 7 }, [{ handle: "show_answer" }]);
      expect(shown?.result).toEqual({ outcome: "done", version: 12 });
      expect(await drawn("rect.answer-square")).toBe(4);
      expect(await drawn("rect.mark.answer")).toBe(1);

      // Развилка: the hint rings Ben's picture; in front rings its first column on both views, at
      // the right side the place of Ben's third, behind nothing; the tutor shows what makes the
      // view from behind, the tower at the back right ringed for Ben's left column.
      await view({ step: 5 });
      expect(await drawn("rect.answer-square")).toBe(0);
      expect(await hint(["view-ben"], 13, 8)).toEqual({ outcome: "done", version: 13 });
      for (const [option, rings] of [
        [0, 2],
        [1, 1],
        [2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.ring"), String(option)).toBe(rings);
      }
      const [behind] = await reply({ version: 16, batch: 9 }, [
        { handle: "show_makers", arguments: { from: "back" } },
      ]);
      expect(behind?.result).toEqual({ outcome: "done", version: 16 });
      expect(await drawn("path.maker")).toBeGreaterThanOrEqual(3);

      // Шкатулка: the riddle again, its hint the arrow; the learner taps Mo's picture.
      await view({ step: 6 });
      expect(await hint(["arrow"], 17, 10)).toEqual({ outcome: "done", version: 17 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("box-b");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const guess = sceneOf(solids, riddle);
      const building = sceneOf(solids, key);
      const bird = sceneOf(solids, above);
      const tried = sceneOf(solids, fork);
      const learner = (move: Move) => ({ by: "learner", move });
      const fronts = statesOf(solids, building, front);
      const tops = statesOf(solids, bird, top);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(solids, guess, solids.start(guess), choose("b"), at(0)),
          event: learner(choose("b")),
        },
        { version: 2, state: solids.start(building), event: walk(1) },
        ...front.map((move, i) => ({ version: 3 + i, state: fronts[i], event: learner(move) })),
        { version: 8, state: solids.start(bird), event: walk(4) },
        ...top.map((move, i) => ({ version: 9 + i, state: tops[i], event: learner(move) })),
        { version: 13, state: solids.start(tried), event: walk(5) },
        ...sides.map((side, option) => ({
          version: 14 + option,
          state: played(solids, tried, solids.start(tried), look(side), at(13)),
          event: { ...walk(5), option },
        })),
        { version: 17, state: solids.start(guess), event: walk(6) },
        {
          version: 18,
          state: played(solids, guess, solids.start(guess), choose("b"), at(17)),
          event: learner(choose("b")),
        },
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on a task of the stage solved alone, plays and shows them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(solids, own);
      await open({ scene: own, mode: "child" });
      expect(await hint(["back-2"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      for (const [i, call] of [
        { handle: "paint", arguments: { at: "view-front-2-1" } },
        { handle: "choose", arguments: { thing: "d" } },
        { handle: "look", arguments: { from: "back" } },
        { handle: "show_answer" },
        { handle: "show_makers" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner paints the foot of the middle column by a tap.
      await tapOn("view-front-2-1");

      await mode("grown_up");
      const shown = await reply({ version: 1, batch: 7 }, [
        { handle: "show_answer" },
        { handle: "show_makers" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
      ]);
      // 1, 3 and 2 painted faded both in the box asked and in the grid to paint.
      expect(await drawn("rect.answer-square")).toBe(12);
      expect(await drawn("rect.mark.answer")).toBe(1);
      expect(await drawn("path.maker")).toBeGreaterThanOrEqual(3);
      expect(await drawn("path.faded")).toBeGreaterThan(0);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("rect.answer-square")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);
      expect(await drawn("path.maker")).toBe(0);
      expect(await drawn("path.faded")).toBe(0);

      await mode("grown_up");
      const moves = [paint("view-front-2-2"), paint("view-front-2-3"), choose("d")];
      const answers = await reply({ version: 1, batch: 8 }, [
        { handle: "paint", arguments: { at: "view-front-2-2" } },
        { handle: "highlight", arguments: { parts: ["box-d"] } },
        { handle: "paint", arguments: { at: "view-front-2-3" } },
        { handle: "choose", arguments: { thing: "d" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 4 },
      ]);
      await undo();
      // The learner chooses A: a reply to the version before it is stale at its move.
      await tapOn("box-a");
      const stale = await reply({ version: 5, batch: 9 }, [
        { handle: "highlight", arguments: { parts: ["back-2"] } },
        { handle: "choose", arguments: { thing: "d" } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([
        { outcome: "done", version: 6 },
        { outcome: "stale", version: 6 },
      ]);
      const first = played(solids, scene, solids.start(scene), paint("view-front-2-1"), at(0));
      let state = first;
      const tutor = moves.map((move, i) => {
        state = played(solids, scene, state, move, at(1 + i));
        return { version: 2 + i, state, event: { by: "tutor", move } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: paint("view-front-2-1") } },
        ...tutor,
        { version: 5, state: first, event: { by: "learner", rewind: "undo" } },
        {
          version: 6,
          state: played(solids, scene, first, choose("a"), at(5)),
          event: { by: "learner", move: choose("a") },
        },
      ]);
    },
  );
});
