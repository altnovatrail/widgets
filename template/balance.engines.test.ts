// The handles and the lesson of balance, in the engines, as the platform's host plays them: the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's part, the
// state step 4 of the key expects the very JSON the lesson writes, the fork's options played out as
// things supposed, and the solver's showings — what the balances tell and the answer —; and a task
// of the stage solved alone a task's scene, its handles refused in child mode and played in
// grown-up mode, a batch taken back by one undo and a reply stopped at its first stale call. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as the box; the key's two
// balances with the row of the chain, which its first three steps hide and step 4 shows; the fork;
// and the task of the stage solved alone.
const riddle = vectorScene("balance", "balance-lesson-riddle");
const key = vectorScene("balance", "balance-lesson-key");
const fork = vectorScene("balance", "balance-lesson-fork");
const own = vectorScene("balance", "balance-lesson-own");
// The row's places, which a step names to hide the row whole, its gaps with them.
const row = ["order-1", "order-2", "order-3"];
// The state step 4 of the key expects, as the lesson writes it.
const chain = '{"chosen":null,"order":{"1":"drum","2":"teddy-bear","3":"bell"}}';

const choose = (option: string): Move => ({ choose: option });
const order = (at: number, thing: string): Move => ({ order: { at, thing } });
const suppose = (thing: string): Move => ({ suppose: { thing } });

describe.each(engines())("the handles and the lesson of balance in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "balance",
    engine,
    "keys",
  );

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, and the state of step 4 as the lesson writes it",
    slow,
    async () => {
      const things = ["car", "tractor", "helicopter"];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: row },
            { scene: "key", moves: [], hidden: row },
            { scene: "key", moves: [], hidden: row },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: things.map((thing, option) => ({ option, move: suppose(thing) })),
            },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "balance", version: 0 });

      // Загадка: the learner guesses the bus, on a lower pan too, by a tap on its option.
      await tapOn("option-bus");

      // Ключ, steps 1 to 3: balance 1, the teddy bear on balance 1, the teddy bear on balance 2;
      // the row is hidden before step 4, so a hint on its place is refused.
      await view({ step: 1 });
      expect(await hint(["b1"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["b1-right-teddy-bear"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      await view({ step: 3 });
      expect(await hint(["order-1"], 2, 3)).toEqual({
        outcome: "refused",
        version: 2,
        reason: "bad-arguments",
      });
      expect(await hint(["b2-right-teddy-bear"], 2, 4)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      // In the lesson's segment the tutor may show what the balances tell: both lower pans ringed,
      // and no chain on the row hidden; the answer of the scene, the chain, it cannot show there.
      const shown = await reply({ version: 2, batch: 5 }, [
        { handle: "show_steps" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "refused", version: 2, reason: "row-hidden" },
      ]);
      expect(await drawn("rect.mark.lower")).toBe(2);
      expect(await drawn("g.thing.told")).toBe(0);
      expect(await drawn("rect.mark.highlight")).toBe(0);

      // Ключ, step 4: the row comes under the options, the panel grown at its bottom, a view that
      // changes no state, and every part above it stays where the pen marked it; a tap on an option
      // with no place chosen plays nothing. The hint rings place 1; the tutor lays the chain faded
      // on the row, which goes once the learner fills a place.
      const before = await parts(tab());
      await view({ step: 4 });
      const after = await parts(tab());
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      for (const id of row) expect(after.has(id), id).toBe(true);
      await tapOn("option-bell");
      expect(await hint(["order-1"], 2, 6)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.lower")).toBe(0);
      const [steps] = await reply({ version: 2, batch: 7 }, [{ handle: "show_steps" }]);
      expect(steps?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("g.thing.told")).toBe(3);
      expect(await drawn("rect.mark.lower")).toBe(2);
      await tapOn("order-1", "option-drum");
      expect(await drawn("g.thing.told")).toBe(0);
      await tapOn("order-2", "option-teddy-bear", "order-3", "option-bell");
      const filled = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(filled?.state)).toBe(chain);

      // Развилка: the hint rings balance 1; each option supposes a toy, the car broken by both
      // balances, the tractor and the helicopter by none; the tutor's answer rings "It cannot be
      // told".
      await view({ step: 5 });
      expect(await hint(["b1"], 6, 8)).toEqual({ outcome: "done", version: 6 });
      for (const [option, breaks] of [
        [0, 2],
        [1, 0],
        [2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.mark.supposed"), String(option)).toBe(1);
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
      }
      const [untold] = await reply({ version: 9, batch: 9 }, [{ handle: "show_answer" }]);
      expect(untold?.result).toEqual({ outcome: "done", version: 9 });
      expect(await drawn("rect.mark.answer")).toBe(1);

      // Шкатулка: the riddle again, its hint the bus on balance 1; the learner taps the ship.
      await view({ step: 6 });
      expect(await hint(["b1-right-bus"], 10, 10)).toEqual({ outcome: "done", version: 10 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("option-ship");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const guess = sceneOf(balance, riddle);
      const laid = sceneOf(balance, key);
      const tried = sceneOf(balance, fork);
      const learner = (move: Move) => ({ by: "learner", move });
      const fills = [order(1, "drum"), order(2, "teddy-bear"), order(3, "bell")];
      const filledStates = statesOf(balance, laid, fills);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(balance, guess, balance.start(guess), choose("bus"), at(0)),
          event: learner(choose("bus")),
        },
        { version: 2, state: balance.start(laid), event: walk(1) },
        ...fills.map((move, i) => ({
          version: 3 + i,
          state: filledStates[i],
          event: learner(move),
        })),
        { version: 6, state: balance.start(tried), event: walk(5) },
        ...things.map((thing, option) => ({
          version: 7 + option,
          state: played(balance, tried, balance.start(tried), suppose(thing), at(6)),
          event: { ...walk(5), option },
        })),
        { version: 10, state: balance.start(guess), event: walk(6) },
        {
          version: 11,
          state: played(balance, guess, balance.start(guess), choose("ship"), at(10)),
          event: learner(choose("ship")),
        },
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on a task of the stage solved alone, plays and shows them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(balance, own);
      await open({ scene: own, mode: "child" });
      expect(await hint(["b2-left-robot"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      for (const [i, call] of [
        { handle: "choose", arguments: { option: "robot" } },
        { handle: "order", arguments: { at: 1, thing: "robot" } },
        { handle: "show_steps" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner puts the robot on place 1 by taps.
      await tapOn("order-1", "option-robot");

      await mode("grown_up");
      const shown = await reply({ version: 1, batch: 6 }, [
        { handle: "show_steps" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
      ]);
      // The robot stands where the chain puts it already: the basketball and the teddy bear alone
      // are laid on the row.
      expect(await drawn("g.thing.told")).toBe(2);
      expect(await drawn("rect.mark.lower")).toBe(2);
      expect(await drawn("rect.mark.answer")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("g.thing.told")).toBe(0);
      expect(await drawn("rect.mark.lower")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);

      await mode("grown_up");
      const moves = [order(2, "basketball"), order(3, "teddy-bear"), choose("robot")];
      const answers = await reply({ version: 1, batch: 7 }, [
        { handle: "order", arguments: { at: 2, thing: "basketball" } },
        { handle: "highlight", arguments: { parts: ["option-robot"] } },
        { handle: "order", arguments: { at: 3, thing: "teddy-bear" } },
        { handle: "choose", arguments: { option: "robot" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 4 },
      ]);
      await undo();
      // The learner chooses the basketball: a reply to the version before it is stale at its move.
      await tapOn("option-basketball");
      const stale = await reply({ version: 5, batch: 8 }, [
        { handle: "highlight", arguments: { parts: ["b1"] } },
        { handle: "choose", arguments: { option: "robot" } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([
        { outcome: "done", version: 6 },
        { outcome: "stale", version: 6 },
      ]);
      const first = played(balance, scene, balance.start(scene), order(1, "robot"), at(0));
      let state = first;
      const tutor = moves.map((move, i) => {
        state = played(balance, scene, state, move, at(1 + i));
        return { version: 2 + i, state, event: { by: "tutor", move } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: order(1, "robot") } },
        ...tutor,
        { version: 5, state: first, event: { by: "learner", rewind: "undo" } },
        {
          version: 6,
          state: played(balance, scene, first, choose("basketball"), at(5)),
          event: { by: "learner", move: choose("basketball") },
        },
      ]);
    },
  );
});
