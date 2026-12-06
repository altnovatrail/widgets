// The lesson of cubes and dice on the panel of solids, in the engines, as the platform's host
// plays it: the stages laid by view, each hint of its data a call of highlight on its step's part,
// the solver's showings — the hidden cube brought out, the cubes counted, the answer on a card and
// on the plan —, the state step 4 of the key expects the very JSON the lesson writes, written by
// taps in any order, no part moving from step 3 to step 4, and the fork's options played out as
// suppositions; a task of Сам, its handles refused in child mode and played in grown-up mode, a
// batch taken back by one undo and a reply stopped at its first stale call; and the plan and a
// wall played by the tutor's handles. Every state is held to what the kind's rules give in Node,
// and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { solids } from "../kinds/solids/index.ts";
import type { Move } from "../kinds/solids/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as Шкатулка; the key's
// building with room kept for the plan, steps 1 to 3; the same with the plan laid, step 4; the
// fork's die; a task of Сам; and a wall of the topic's tasks.
const riddle = vectorScene("solids", "solids-cubes-riddle");
const key = vectorScene("solids", "solids-cubes-key");
const plan = vectorScene("solids", "solids-cubes-plan");
const fork = vectorScene("solids", "solids-dice-fork");
const own = vectorScene("solids", "cubes-and-dice-tower-behind");
const wall = vectorScene("solids", "cubes-and-dice-wall-of-four");
// The state step 4 of the key expects, as the lesson writes it: the squares in the floor's order.
const filled =
  '{"painted":{},"chosen":null,"eye":null,"filled":{"back-1":2,"back-2":2,"back-3":1,"front-2":1,"front-3":1}}';

const choose = (thing: string): Move => ({ choose: thing });
const fill = (square: string, number: number): Move => ({ fill: { at: square, number } });
const suppose = (dots: number): Move => ({ suppose: { face: "bottom", dots } });
const learner = (move: Move) => ({ by: "learner", move });
const call = (move: Move) => {
  const [handle = "", value] = Object.entries(move)[0] ?? [];
  if (handle === "choose") return { handle, arguments: { thing: value } };
  if (handle === "add") return { handle, arguments: { tower: value } };
  return { handle, arguments: value as Record<string, unknown> };
};

// The lesson's longest walk: half a minute alone, past a minute beside the other files' browsers.
const longest = { timeout: 180_000 };

describe.each(engines())("the lesson of cubes and dice on solids in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "solids",
    engine,
    "keys",
  );

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, and the state of step 4 as the lesson writes it",
    longest,
    async () => {
      // The plan written out of the floor's order, each a tap on the square and then on the card.
      const fills = [
        fill("front-3", 1),
        fill("back-2", 2),
        fill("back-1", 2),
        fill("front-2", 1),
        fill("back-3", 1),
      ];
      // The fork's options: 3, which goes with the front; 6, the top's own; 1, the bottom's.
      const options = [3, 6, 1];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, plan, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "plan", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: options.map((dots, option) => ({ option, move: suppose(dots) })),
            },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "solids", version: 0 });

      // Загадка: the learner guesses by a tap on a card of Pip's box, the cubes in sight.
      await tapOn("box-5");

      // Ключ, step 1: the hint rings the back middle tower; the tutor brings the hidden cube out.
      await view({ step: 1 });
      expect(await hint(["back-2"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const [hidden] = await reply({ version: 2, batch: 2 }, [{ handle: "show_hidden" }]);
      expect(hidden?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.hidden-place")).toBe(1);
      expect(await drawn("path.hidden-line")).toBe(1);
      expect(await drawn("path.out")).toBe(3);

      // Step 2: the view lays the state shown, so no version, and takes the showing away; the
      // hint rings the back left tower, and the tutor counts the cubes, the hidden one fourth.
      await view({ step: 2 });
      expect(await drawn("path.out")).toBe(0);
      expect(await hint(["back-1"], 2, 3)).toEqual({ outcome: "done", version: 2 });
      const [count] = await reply({ version: 2, batch: 4 }, [{ handle: "show_count" }]);
      expect(count?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("circle.count-disc")).toBe(7);
      expect(await drawn("path.out")).toBe(3);

      // Step 3: the hint rings the cube on the hidden one; the tutor's three showings of one
      // reply lie together, the answer the card of 7.
      await view({ step: 3 });
      expect(await drawn("circle.count-disc")).toBe(0);
      expect(await hint(["back-2-2"], 2, 5)).toEqual({ outcome: "done", version: 2 });
      const shown = await reply({ version: 2, batch: 6 }, [
        { handle: "show_hidden" },
        { handle: "show_count" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result?.outcome)).toEqual(["done", "done", "done"]);
      expect(await drawn("path.hidden-place")).toBe(1);
      expect(await drawn("circle.count-disc")).toBe(7);
      expect(await drawn("rect.mark.answer")).toBe(1);

      // Step 4: the plan comes where room was kept for it, and every part of step 3 stays where
      // the pen marked it. The hint rings the back middle square; the tutor's answer writes the
      // five numbers, which go at the learner's first; the learner writes the plan by taps.
      const before = await parts(tab());
      await view({ step: 4 });
      const after = await parts(tab());
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      expect(await drawn("rect.mark.answer")).toBe(0);
      expect(await hint(["plan-back-2"], 3, 7)).toEqual({ outcome: "done", version: 3 });
      const [numbers] = await reply({ version: 3, batch: 8 }, [{ handle: "show_answer" }]);
      expect(numbers?.result).toEqual({ outcome: "done", version: 3 });
      expect(await drawn("text.plan-number.answer")).toBe(5);
      for (const [i, move] of fills.entries()) {
        const { at: square, number } = (move as { fill: { at: string; number: number } }).fill;
        await tapOn(`plan-${square}`, `box-${number}`);
        if (i === 0) expect(await drawn("text.plan-number.answer")).toBe(0);
      }
      const written = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(written?.state)).toBe(filled);

      // Развилка: the hint rings the die's top; 3 and 6 on the bottom are rung with the top, 1
      // with nothing; then the tutor supposes 3 again by its handle.
      await view({ step: 5 });
      expect(await hint(["die-top"], 9, 9)).toEqual({ outcome: "done", version: 9 });
      for (const [option, rings] of [
        [0, 2],
        [1, 2],
        [2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn(".ring"), String(option)).toBe(rings);
        expect(await drawn("path.die-dot.faded"), String(option)).toBe(options[option]);
      }
      const [again] = await reply({ version: 12, batch: 10 }, [call(suppose(3))]);
      expect(again?.result).toEqual({ outcome: "done", version: 13 });
      expect(await drawn(".ring")).toBe(2);

      // Шкатулка: the riddle again, its hint the cube on the hidden one; the tutor brings the
      // hidden cube out and counts to 6, and the learner taps the card.
      await view({ step: 6 });
      expect(await hint(["back-1-2"], 14, 11)).toEqual({ outcome: "done", version: 14 });
      const both = await reply({ version: 14, batch: 12 }, [
        { handle: "show_hidden" },
        { handle: "show_count" },
      ]);
      expect(both.map((a) => a.result?.outcome)).toEqual(["done", "done"]);
      expect(await drawn("path.hidden-place")).toBe(1);
      expect(await drawn("circle.count-disc")).toBe(6);
      await tapOn("box-6");
      expect(await drawn("circle.count-disc")).toBe(0);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const guess = sceneOf(solids, riddle);
      const building = sceneOf(solids, key);
      const floor = sceneOf(solids, plan);
      const die = sceneOf(solids, fork);
      const plans = statesOf(solids, floor, fills);
      const supposed = (dots: number, from = solids.start(die)) =>
        played(solids, die, from, suppose(dots), at(9));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(solids, guess, solids.start(guess), choose("5"), at(0)),
          event: learner(choose("5")),
        },
        { version: 2, state: solids.start(building), event: walk(1) },
        { version: 3, state: solids.start(floor), event: walk(4) },
        ...fills.map((move, i) => ({ version: 4 + i, state: plans[i], event: learner(move) })),
        { version: 9, state: solids.start(die), event: walk(5) },
        ...options.map((dots, option) => ({
          version: 10 + option,
          state: supposed(dots),
          event: { ...walk(5), option },
        })),
        {
          version: 13,
          state: supposed(3, supposed(1)),
          event: { by: "tutor", move: suppose(3) },
        },
        { version: 14, state: solids.start(guess), event: walk(6) },
        {
          version: 15,
          state: played(solids, guess, solids.start(guess), choose("6"), at(14)),
          event: learner(choose("6")),
        },
      ]);
    },
  );

  test(
    "refuses the handles of the count and the dice in child mode on a task of Сам, shows and plays them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(solids, own);
      await open({ scene: own, mode: "child" });
      expect(await hint(["back-2"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      for (const [i, asked] of [
        call(choose("6")),
        call(fill("back-2", 3)),
        call({ add: "front-1" }),
        call(suppose(3)),
        { handle: "show_hidden" },
        { handle: "show_count" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [asked]);
        expect(answered?.result, asked.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner counts the squares: a tap on the card of 4.
      await tapOn("box-4");

      await mode("grown_up");
      // Every cube of this building is in sight.
      const [none] = await reply({ version: 1, batch: 9 }, [{ handle: "show_hidden" }]);
      expect(none?.result).toEqual({ outcome: "refused", version: 1, reason: "no-hidden" });
      const shown = await reply({ version: 1, batch: 10 }, [
        { handle: "show_count" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
      ]);
      expect(await drawn("circle.count-disc")).toBe(6);
      expect(await drawn("text.count-number")).toBe(6);
      expect(await drawn("path.out")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("circle.count-disc")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);

      await mode("grown_up");
      const moves = [choose("5"), choose("6")];
      const answers = await reply({ version: 1, batch: 11 }, [
        call(choose("5")),
        { handle: "highlight", arguments: { parts: ["box-6"] } },
        call(choose("6")),
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
      ]);
      await undo();
      // The learner chooses 7: a reply to the version before it is stale at its move.
      await tapOn("box-7");
      const stale = await reply({ version: 4, batch: 12 }, [
        { handle: "highlight", arguments: { parts: ["back-2"] } },
        call(choose("6")),
      ]);
      expect(stale.map((a) => a.result)).toEqual([
        { outcome: "done", version: 5 },
        { outcome: "stale", version: 5 },
      ]);
      const first = played(solids, scene, solids.start(scene), choose("4"), at(0));
      let state = first;
      const tutor = moves.map((move, i) => {
        state = played(solids, scene, state, move, at(1 + i));
        return { version: 2 + i, state, event: { by: "tutor", move } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: learner(choose("4")) },
        ...tutor,
        { version: 4, state: first, event: { by: "learner", rewind: "undo" } },
        {
          version: 5,
          state: played(solids, scene, first, choose("7"), at(4)),
          event: learner(choose("7")),
        },
      ]);
    },
  );

  test(
    "writes the plan and puts cubes on a wall by the tutor's handles, refused as the rules refuse, a batch one undo",
    slow,
    async () => {
      const floor = sceneOf(solids, plan);
      await open({ scene: plan, mode: "grown_up" });
      const fills = [fill("back-1", 2), fill("back-2", 2)];
      const written = await reply({ version: 0, batch: 1 }, [
        ...fills.map(call),
        { handle: "show_answer" },
      ]);
      expect(written.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
      ]);
      // The answer writes the three squares the tutor's numbers left.
      expect(await drawn("text.plan-number.answer")).toBe(3);
      const [off] = await reply({ version: 2, batch: 2 }, [call(fill("front-1", 1))]);
      expect(off?.result).toEqual({ outcome: "refused", version: 2, reason: "not-ground" });
      await undo();
      const plans = statesOf(solids, floor, fills);
      expect((await states()).map((m) => m.params)).toEqual([
        ...fills.map((move, i) => ({
          version: 1 + i,
          state: plans[i],
          event: { by: "tutor", move },
        })),
        { version: 3, state: solids.start(floor), event: { by: "learner", rewind: "undo" } },
      ]);

      const row = sceneOf(solids, wall);
      await open({ scene: wall, mode: "grown_up" });
      const adds: Move[] = [{ add: "front-2" }, { add: "front-2" }];
      const put = await reply({ version: 0, batch: 1 }, [
        ...adds.map(call),
        { handle: "show_count" },
      ]);
      expect(put.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "refused", version: 2, reason: "no-building" },
      ]);
      expect(await drawn("path.added.cube-front")).toBe(2);
      const walls = statesOf(solids, row, adds);
      expect((await states()).map((m) => m.params)).toEqual(
        adds.map((move, i) => ({ version: 1 + i, state: walls[i], event: { by: "tutor", move } })),
      );
    },
  );
});
