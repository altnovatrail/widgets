// Grade 2's lesson of patterns on line, in the engines, as the platform's host plays it: its stages
// laid by view — the riddle's row that goes on, the key's row and then the same row a copy a line
// with its middle lines left out, a line of it a part a hint names, the fork's options a place
// supposed each —, and the state the key's last step expects the very JSON the lesson writes. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol. A file apart from the other scenarios of line, so that Vitest's workers play it beside
// them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);

const riddle = vectorScene("line", "patterns-2-riddle");
const key = vectorScene("line", "patterns-2-key");
const lines = vectorScene("line", "patterns-2-key-lines");
const fork = vectorScene("line", "patterns-2-fork");
const box = vectorScene("line", "patterns-2-box");
const hidden = ["box-five", "box-one", "box-seven"];
// The state the key's last step expects, as the lesson writes it.
const expected =
  '{"posts":[],"filled":{"22":"five","23":"one","24":"seven","25":"five","26":"one","27":"seven"}}';

const fill = (place: number, thing: string): Move => ({ fill: { at: place, thing } });
const suppose = (place: number): Move => ({ suppose: { at: place } });

describe.each(engines())("grade 2's lesson of patterns on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("line", engine);

  test(
    "lays its stages by view, a hint on a line of the row, the state as the lesson writes it and the fork's options as places supposed",
    slow,
    async () => {
      const tried = [2, 52, 53];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, lines, fork, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden },
            { scene: "lines", moves: [], hidden },
            { scene: "lines", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: tried.map((place, option) => ({ option, move: suppose(place) })),
            },
            { scene: "fork", moves: [suppose(52)] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the row goes on past its last bead; the guess is a tap on a bead of the options.
      expect(await drawn("circle.onward")).toBe(3);
      await tapOn("box-red");

      // Ключ, step 1: the row of six cards goes on, its options hidden.
      await view({ step: 1 });
      expect(await drawn("circle.onward")).toBe(3);
      const ringed = await parts(tab());
      for (const id of ["1", "2", "3"]) expect(ringed.has(id), id).toBe(true);
      for (const id of hidden) expect(ringed.has(id), id).toBe(false);

      // Steps 2 and 3: the same row a copy a line. The places ringed are parts of it still, the
      // places of the lines left out none, and a hint outlines a whole line.
      await view({ step: 2 });
      expect(await drawn("circle.onward")).toBe(0);
      const laid = await parts(tab());
      for (const id of ["1", "2", "3", "line-4-6", "line-25-27"]) {
        expect(laid.has(id), id).toBe(true);
      }
      for (const id of ["7", "21", "line-7-9", ...hidden]) expect(laid.has(id), id).toBe(false);
      expect(await hint(["line-4-6"], 3, 1)).toEqual({ outcome: "done", version: 3 });
      expect(await hint(["12"], 3, 2)).toMatchObject({
        outcome: "refused",
        reason: "bad-arguments",
      });

      // Step 4: the options show, and the learner fills the last two lines by taps.
      await view({ step: 3 });
      const fills: [number, string][] = [
        [22, "five"],
        [23, "one"],
        [24, "seven"],
        [25, "five"],
        [26, "one"],
        [27, "seven"],
      ];
      await tapOn(...fills.flatMap(([place, thing]) => [String(place), `box-${thing}`]));
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(expected);

      // Развилка: each option rings its place and lays the part on the empty places before it.
      await view({ step: 4 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      for (const [option, things] of [0, 3, 4].entries()) {
        await view({ step: 4, option });
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(1);
        expect(await drawn("g.thing.tried"), String(option)).toBe(things);
      }
      // The sticker of place 52 is asked with that place supposed, and left to the learner.
      await view({ step: 5 });
      expect(await drawn("circle.supposed-ring")).toBe(1);
      expect(await drawn("g.thing.tried")).toBe(3);

      // Шкатулка: the riddle's row again.
      await view({ step: 6 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      expect(await drawn("circle.onward")).toBe(3);

      const guess = read(riddle);
      const row = read(lines);
      const strip = read(fork);
      const moves = fills.map(([place, thing]) => fill(place, thing));
      const filled = statesOf(line, row, moves);
      const walk = (step: number) => ({ by: "walkthrough", step });
      const placed = (place: number) =>
        played(line, strip, line.start(strip), suppose(place), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(line, guess, line.start(guess), { choose: "red" }, at(0)),
          event: { by: "learner", move: { choose: "red" } },
        },
        { version: 2, state: line.start(read(key)), event: walk(1) },
        { version: 3, state: line.start(row), event: walk(2) },
        ...moves.map((move, i) => ({
          version: 4 + i,
          state: filled[i],
          event: { by: "learner", move },
        })),
        { version: 10, state: line.start(strip), event: walk(4) },
        ...tried.map((place, option) => ({
          version: 11 + option,
          state: placed(place),
          event: { ...walk(4), option },
        })),
        { version: 14, state: placed(52), event: walk(5) },
        { version: 15, state: line.start(read(box)), event: walk(6) },
      ]);
    },
  );
});
