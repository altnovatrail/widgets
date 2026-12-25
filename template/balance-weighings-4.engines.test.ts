// Grade 4's lesson of weighings on the panel of balance, in the engines, as the platform's host plays
// it: the key, one scene for its five steps, whose nine rings the learner lays three against three by
// their letters, its button hidden till they lie there, then sees weighed and weighs one against one of
// those left, nothing on the panel moving but the rings, through the steps where the host takes the
// touches too; the fork's options, each played as its weighing at once, and those of its second step; the
// riddle's three rings again; and the two tasks of Сам the panel lays, on a phone. Every state is held
// to what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("balance", `weighings-4-${name}`);
const [key, fork, box] = [scene("key"), scene("fork"), scene("box")];

const weigh: Move = { weigh: true };
const lay = (left: number[], right: number[]): Move => ({ weigh: { left, right } });
/** Rings put by taps, each on the pan with fewer, from empty pans or pans just weighed. */
const taps = (...ns: readonly number[]): Move[] =>
  ns.map((put, i) => ({ put, on: i % 2 === 0 ? "left" : "right" }));
const things = (...ns: readonly number[]) => ns.map((n) => `thing-${n}`);
const three = lay([1, 3, 5], [2, 4, 6]);
const firsts = [lay([1, 2, 3, 4], [5, 6, 7, 8]), lay([1, 2, 3], [4, 5, 6]), lay([1], [2])];
const seconds = [lay([4], [5]), lay([1], [2]), lay([7], [8])];
const picks = (moves: readonly Move[]) => moves.map((move, option) => ({ option, move }));

describe.each(engines())("grade 4's lesson of weighings on balance in %s", (engine) => {
  const { tab, open, reply, states, view, hint, drawn, tapOn, words, undo, learnerMoves } =
    scenarios("balance", engine);

  // What stands still whatever is weighed: the things' room, the balance and the log.
  const still = async () =>
    [...(await parts(tab()))].filter(([id]) => /^(beside|b1|log-\d)$/.test(id));
  const sentLast = async () => (await states()).at(-1)?.params as { version: number } | undefined;

  test(
    "lays rings on the pans by taps and weighs them by the button, the balance answering against the learner",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { key, fork, box },
          steps: [
            { scene: "key", moves: [], hidden: ["weigh"] },
            { scene: "key", moves: [three] },
            { scene: "key", moves: [three, lay([7], [8])] },
            { scene: "fork", moves: [], fork: picks(firsts) },
            { scene: "fork", moves: [firsts[1]], fork: picks(seconds) },
            { scene: "box", moves: [] },
          ],
        },
      });
      const done = async (ids: readonly string[], batch: number) => {
        const version = (await sentLast())?.version ?? 0;
        expect(await hint(ids, version, batch)).toEqual({ outcome: "done", version });
      };
      // Ключ, step 1: the rings tapped by their letters, one pan too full on the way and mended.
      expect((await parts(tab())).has("weigh")).toBe(false);
      expect(await drawn("rect.pill")).toBe(0);
      const empty = new Map(await still());
      await done(["thing-1"], 1);
      await tapOn(...things(1, 2, 3, 4, 5, 6, 7, 8, 8, 7));
      expect(await drawn("rect.place")).toBe(6);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Steps 2 and 3: weighed, the touches the host's, and every ring where step 4 has it.
      await view({ step: 1 });
      await learnerMoves(false);
      expect(await words("text.log-words")).toBe("Level");
      expect(await drawn("rect.place")).toBe(6);
      await done(["b1"], 2);
      const crossed = await parts(tab());
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
        const at = crossed.get(`thing-${n}`);
        expect(Math.min(at?.width ?? 0, at?.height ?? 0), `thing-${n}`).toBeGreaterThanOrEqual(24);
      }

      // Step 4: the next ring empties the pans, and one against another finds the light one.
      await learnerMoves(true);
      const back = await parts(tab());
      for (const [id, place] of crossed) expect(back.get(id), id).toEqual(place);
      await done(["beside"], 3);
      await tapOn(...things(7, 8), "weigh");
      expect(await words(".status")).toBe("Level.");
      expect(await drawn("rect.place")).toBe(2);
      expect(await drawn("rect.pill.halve.cannot")).toBe(1);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 5, a pick beside the panel, on the state that stands: both lines of the log ringed.
      await view({ step: 2 });
      expect(await drawn("text.log-words")).toBe(2);
      await done(["log-1", "log-2"], 4);

      // Развилка: four against four and three against three tip, one against one is level; then two of
      // the higher pan's rings find the light one.
      await view({ step: 3 });
      for (const [option, answer] of [
        "The left pan is lower",
        "The left pan is lower",
        "Level",
      ].entries()) {
        await view({ step: 3, option });
        expect(await words("text.log-words"), String(option)).toBe(answer);
      }
      await view({ step: 4 });
      for (const option of [2, 1, 0]) {
        await view({ step: 4, option });
        expect(await drawn("text.log-words"), String(option)).toBe(2);
      }

      // Шкатулка: the riddle's rings, one against one, and the third is the light one.
      await view({ step: 5 });
      await tapOn(...things(1, 2), "weigh");
      expect(await words("text.log-words")).toBe("Level");

      const [whole, tried, last] = [key, fork, box].map((s) => sceneOf(balance, s));
      if (!whole || !tried || !last) throw new Error("a scene is missing");
      const end = (of: typeof whole, ...moves: readonly Move[]) =>
        statesOf(balance, of, moves).at(-1) ?? balance.start(of);
      const mended: Move[] = [
        ...taps(1, 2, 3, 4, 5, 6, 7, 8),
        { put: 8, on: "beside" },
        { put: 7, on: "beside" },
      ];
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        ...statesOf(balance, whole, mended),
        ...statesOf(balance, whole, [three, ...taps(7, 8), weigh]),
        balance.start(tried),
        ...firsts.map((move) => end(tried, move)),
        end(tried, firsts[1] as Move),
        ...[2, 1, 0].map((n) => end(tried, firsts[1] as Move, seconds[n] as Move)),
        balance.start(last),
        ...statesOf(balance, last, [...taps(1, 2), weigh]),
      ]);
    },
  );

  test(
    "lays the tasks of Сам on a phone's panel, every thing a target that weighs by taps",
    slow,
    async () => {
      for (const [name, tapped] of [
        ["four-loaves", [1, 2]],
        ["pots-of-honey", [1, 2, 3, 4]],
      ] as const) {
        const given = scene(name);
        await open({ scene: given, mode: "child", language: "ru" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const laid = await parts(tab());
        const panel = await tab().locator("#widget iframe").boundingBox();
        const { x: from, width: wide } = panel ?? { x: 0, width: 0 };
        expect(wide).toBe(298);
        for (const [id, { x, width, height }] of laid) {
          expect(x, id).toBeGreaterThanOrEqual(from);
          expect(x + width, id).toBeLessThanOrEqual(from + wide);
          if (/^thing-|^weigh$/.test(id)) {
            expect(Math.min(width, height), id).toBeGreaterThanOrEqual(24);
          }
        }
        expect(
          [...laid.keys()].filter((id) => /^log-/.test(id)),
          name,
        ).toHaveLength(4);
        await tapOn(...things(...tapped), "weigh");
        expect(await words("text.log-words"), name).toBe("Поровну");
        const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
        expect(sent, name).toEqual(
          statesOf(balance, sceneOf(balance, given), [...taps(...tapped), weigh]),
        );
      }
    },
  );

  test(
    "says in Russian why a weighing is refused, plays the tutor's handles, and gives the button up to the host",
    slow,
    async () => {
      await open({ mode: "grown_up", language: "ru", scene: key });
      expect(await words("text.halve-words")).toBe("Взвесить");
      const { height } = (await parts(tab())).get("b1") ?? { height: 0 };
      await tapOn("weigh");
      expect(await words(".bar-said")).toContain("Чаши пусты");
      await tapOn("thing-9", "weigh");
      expect(await words(".bar-said")).toContain("не поровну");
      await undo();
      const [laid, bad] = await reply({ version: 2, batch: 1 }, [
        { handle: "weigh", arguments: { left: [1, 2, 3], right: [4, 5, 6] } },
        { handle: "weigh" },
      ]);
      expect(laid?.result).toEqual({ outcome: "done", version: 3 });
      expect(bad?.result).toEqual({ outcome: "refused", version: 3, reason: "weighed-already" });
      expect(await words("text.log-words")).toBe("Поровну");
      expect((await parts(tab())).get("b1")?.height).toBe(height);
      await learnerMoves(false);
      const button = async () =>
        (await tab().frameLocator("#widget iframe").locator("rect.pill.halve")).isVisible();
      expect(await button()).toBe(false);
      await learnerMoves(true);
      expect(await button()).toBe(true);
    },
  );
});
