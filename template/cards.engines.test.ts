// The handles and a lesson on cards, in the engines, as the platform's host plays them: the
// lesson's stages laid by view, each hint of the lesson's data a call of highlight on its step's
// part; the handles in child mode and in grown-up mode on a task's scene, a batch taken back by one
// undo and a reply stopped at its first stale call; and the tutor's choice and reset in the
// lesson's segment. Every state is held to what the kind's rules give in Node, and every message
// the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cards } from "../kinds/cards/index.ts";
import type { Move } from "../kinds/cards/kind.ts";
import { engines, messages, parts, quiet, tap, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its mockup draws them: the riddle of Bips, the key's five creatures and
// their table of signs, the fork's six, the three tasks to recognise and the box of Bips; and the
// task of the stage the learner solves alone, the odd one out, with the fork's question by taps.
const riddle = vectorScene("cards", "riddle");
const key = vectorScene("cards", "key");
const fork = vectorScene("cards", "fork");
const recog = vectorScene("cards", "recog");
const box = vectorScene("cards", "box");
const solo = vectorScene("cards", "solo");
const forkTaps = vectorScene("cards", "fork-taps");
// The key's four steps stand on its one scene: the first three hide both columns of the table of
// signs, and so the whole table, which the fourth shows.
const table = ["col:horns", "col:no-hat"];

const choose = (part: string): Move => ({ choose: part });
const start = { chosen: [] };

describe.each(engines())("the handles and the lesson of cards in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode } = scenarios("cards", engine, "keys");

  /** The marks of the parts highlighted, and the tags «Pip shows» among them. */
  const highlights = async () => {
    await quiet(tab());
    const frame = await widgetFrame(tab());
    return {
      parts: await frame.locator("rect.mark.highlight").count(),
      tags: await frame.locator("g.tag.pip text").allTextContents(),
    };
  };
  /** A hint of the lesson's data: one call of highlight on a part, a batch of its own, at the version now. */
  const hint = async (part: string, version: number, batch: number) =>
    (await reply({ version, batch }, [{ handle: "highlight", arguments: { parts: [part] } }]))[0]
      ?.result;
  const tapOn = async (part: string) => {
    await tap(tab(), (await parts(tab())).get(part));
    await quiet(tab());
  };

  test(
    "lays the lesson's stages by view, each hint of its data a highlight of its step's part, in child mode",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, recog, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: table },
            { scene: "key", moves: [], hidden: table },
            { scene: "key", moves: [], hidden: table },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [] },
            { scene: "recog", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });

      // The riddle: the hint shows the group of Bips, with no tag, and the learner taps a creature.
      expect(await hint("bips", 0, 1)).toEqual({ outcome: "done", version: 0 });
      expect(await highlights()).toEqual({ parts: 1, tags: [] });
      await tapOn("C");

      // The key: its first three steps with the table hidden, the fourth with it, each hint of the
      // first three a card the tutor shows with its tag; a step's view takes away what the hint
      // before it showed.
      await view({ step: 1 });
      expect(await highlights()).toEqual({ parts: 0, tags: [] });
      await view({ step: 2 });
      expect(await hint("A", 2, 2)).toEqual({ outcome: "done", version: 2 });
      expect(await highlights()).toEqual({ parts: 1, tags: ["Pip shows"] });
      await view({ step: 3 });
      expect(await highlights()).toEqual({ parts: 0, tags: [] });
      // A hint names a part of its own step: the table's row is hidden before the fourth.
      expect(await hint("row:A", 2, 3)).toEqual({
        outcome: "refused",
        version: 2,
        reason: "bad-arguments",
      });
      expect(await hint("A", 2, 4)).toEqual({ outcome: "done", version: 2 });
      expect(await highlights()).toEqual({ parts: 1, tags: ["Pip shows"] });
      expect([...(await parts(tab())).keys()].filter((id) => id.includes(":"))).toEqual([]);
      // The table comes under the creatures, which stay where the pen marked them: no change of
      // the state, the parts sent again with the table's.
      const before = await parts(tab());
      const sent = (await messages(tab())).length;
      await view({ step: 4 });
      const after = await parts(tab());
      for (const card of ["A", "B", "C", "D", "E"]) {
        expect(before.get(card), card).toBeDefined();
        expect(after.get(card), card).toEqual(before.get(card));
      }
      const since = (await messages(tab())).slice(sent);
      expect(since.filter((m) => m.method === "state")).toEqual([]);
      expect(since.some((m) => m.method === "size")).toBe(true);
      const shown = since.filter((m) => m.method === "parts").at(-1)?.params ?? {};
      expect(shown.version).toBe(2);
      expect(((shown.parts ?? []) as readonly { readonly id: string }[]).map((p) => p.id)).toEqual(
        expect.arrayContaining([
          "row:A",
          "col:horns",
          "col:no-hat",
          "cell:A:horns",
          "cell:E:no-hat",
        ]),
      );
      expect(await hint("row:A", 2, 5)).toEqual({ outcome: "done", version: 2 });
      expect(await highlights()).toEqual({ parts: 1, tags: [] });

      // The fork, the tasks to recognise, where the learner taps one, and the box.
      await view({ step: 5 });
      expect(await hint("A", 3, 6)).toEqual({ outcome: "done", version: 3 });
      expect(await highlights()).toEqual({ parts: 1, tags: ["Pip shows"] });
      await view({ step: 6 });
      await tapOn("th1");
      await view({ step: 7 });
      expect(await hint("bips", 6, 7)).toEqual({ outcome: "done", version: 6 });
      expect(await highlights()).toEqual({ parts: 1, tags: [] });

      // A stage opened again from the stages starts afresh.
      await view({ step: 0 });
      const walk = (step: number) => ({ by: "walkthrough", step });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: { chosen: ["C"] }, event: { by: "learner", move: choose("C") } },
        { version: 2, state: start, event: walk(1) },
        { version: 3, state: start, event: walk(5) },
        { version: 4, state: start, event: walk(6) },
        { version: 5, state: { chosen: ["th1"] }, event: { by: "learner", move: choose("th1") } },
        { version: 6, state: start, event: walk(7) },
        { version: 7, state: start, event: walk(0) },
      ]);
    },
  );

  test(
    "lets the shell's handles pass in child mode on a task's scene, refuses the choice and the answer, and shows the answer once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: solo, mode: "child" });
      const shown = await reply({ version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["A"] } },
        { handle: "camera", arguments: { parts: ["A", "E"] } },
        { handle: "clear" },
        { handle: "camera" },
        { handle: "choose", arguments: { part: "D" } },
        { handle: "highlight", arguments: { parts: ["D"] } },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-allowed" },
      ]);
      const [answer] = await reply({ version: 0, batch: 2 }, [{ handle: "show_answer" }]);
      expect(answer?.result).toEqual({ outcome: "refused", version: 0, reason: "not-allowed" });
      const frame = await widgetFrame(tab());
      expect(await frame.locator("rect.mark.answer").count()).toBe(0);

      await mode("grown_up");
      // On a scene only for the pen the answer shows and no tap chooses, the tutor's as little.
      const solved = await reply({ version: 0, batch: 3 }, [
        { handle: "show_answer" },
        { handle: "choose", arguments: { part: "D" } },
      ]);
      expect(solved.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-choosable" },
      ]);
      await quiet(tab());
      expect(await frame.locator("rect.mark.answer").count()).toBe(1);
      // Grown-up mode closed again on a task's scene takes the answer away.
      await mode("child");
      expect(await frame.locator("rect.mark.answer").count()).toBe(0);
      expect(await states()).toEqual([]);
    },
  );

  test(
    "chooses by a reply in grown-up mode, each choice the tutor's, takes the batch back by one undo, and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(cards, forkTaps);
      await open({ scene: forkTaps, mode: "grown_up" });
      const answers = await reply({ version: 0, batch: 1 }, [
        { handle: "choose", arguments: { part: "A" } },
        { handle: "highlight", arguments: { parts: ["B"] } },
        { handle: "choose", arguments: { part: "B" } },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
      ]);
      await undo();
      // The learner taps a creature: a reply to the version before it is stale at its choice.
      await tapOn("C");
      const stale = await reply({ version: 3, batch: 2 }, [
        { handle: "highlight", arguments: { parts: ["C"] } },
        { handle: "choose", arguments: { part: "A" } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([
        { outcome: "done", version: 4 },
        { outcome: "stale", version: 4 },
      ]);
      await quiet(tab());
      const [first, second] = statesOf(cards, scene, [choose("A"), choose("B")]);
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "tutor", move: choose("A") } },
        { version: 2, state: second, event: { by: "tutor", move: choose("B") } },
        { version: 3, state: start, event: { by: "learner", rewind: "undo" } },
        { version: 4, state: { chosen: ["C"] }, event: { by: "learner", move: choose("C") } },
      ]);
    },
  );

  test(
    "lets the tutor choose and reset in child mode in a lesson's segment, the reset the step's view, which the learner undoes",
    slow,
    async () => {
      await open({
        mode: "child",
        segment: { scenes: { riddle }, steps: [{ scene: "riddle", moves: [] }] },
      });
      const chose = await reply({ version: 0, batch: 1 }, [
        { handle: "choose", arguments: { part: "C" } },
      ]);
      expect(chose.map((a) => a.result)).toEqual([{ outcome: "done", version: 1 }]);
      const reset = await reply({ version: 1, batch: 2 }, [{ handle: "reset" }]);
      expect(reset.map((a) => a.result)).toEqual([{ outcome: "done", version: 2 }]);
      await undo();
      await quiet(tab());
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: { chosen: ["C"] }, event: { by: "tutor", move: choose("C") } },
        { version: 2, state: start, event: { by: "tutor", rewind: "reset" } },
        { version: 3, state: { chosen: ["C"] }, event: { by: "learner", rewind: "undo" } },
      ]);
    },
  );
});
