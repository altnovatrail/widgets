// The fourth year's lesson of working backwards on the panel of expr, in the engines, as the
// platform's host plays it at a phone's width, in Russian: the riddle guessed by a tap; the key's
// five steps on four scenes, a round of the story each two, the chain, the turned row and the row
// of options standing where they stood from step to step; the states its steps answer with words of
// their own, put by taps before the ones they expect; the fork's three numbers run through the
// story, and the step after it on the one that fits; the four tasks of Сам, a box hidden by "×12"
// and "×6" among them; and the riddle again as Шкатулка. Every state is held to what the kind's
// rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { expr } from "../kinds/expr/index.ts";
import type { Move, State } from "../kinds/expr/kind.ts";
import { engines, parts, played, quiet, widgetFrame } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("expr", `working-backwards-4-${name}`);
const given = {
  riddle: scene("riddle"),
  dog_turn: scene("key-dog-turn"),
  dog_back: scene("key-dog-back"),
  door_turn: scene("key-door-turn"),
  door_back: scene("key-door-back"),
  fork: scene("fork"),
  rui: scene("machine-rui"),
  sand: scene("sand-lorry"),
  coats: scene("coats"),
  idris: scene("machine-idris"),
};
type Name = keyof typeof given;

// What the key's first step hides, its question asked in words.
const turning = [
  "turn-op-1",
  "turn-op-2",
  "box-add-1",
  "box-divide-2",
  "box-times-2",
  "box-take-1",
];

const fill = (place: string, card: number | string): Move => ({ fill: { at: place, card } });
const choose = (card: number | string): Move => ({ choose: card });
const suppose = (number: number): Move => ({ suppose: { number } });
const picks = [24, 12, 28].map(suppose);

// The state steps 2 and 4 expect, as the lesson writes it, by what the last box of the round took.
const undone = (n: number) => `{"filled":{"turn-op-1":"×2","turn-op-2":"+${n}"},"chosen":null}`;

describe.each(engines())(
  "the fourth year's lesson of working backwards on expr in %s",
  (engine) => {
    const { tab, open, states, view, hint, drawn, tapOn } = scenarios("expr", engine, "keys");
    const seen = async () => (await states()).map((m) => m.params as { state: State });
    const last = async () => JSON.stringify((await seen()).at(-1)?.state);
    const done = (version: number) => ({ outcome: "done", version });
    const tall = async () =>
      (await tab().locator("#widget iframe").boundingBox())?.height ?? Number.NaN;
    const written = async (selector: string) =>
      (await widgetFrame(tab())).locator(selector).allTextContents();

    /** Opens the lesson's steps on the panel of a phone, 298 CSS px wide. */
    const opened = async (steps: readonly unknown[]) => {
      await open({ mode: "child", language: "ru", segment: { scenes: given, steps } });
      await frameWidth(tab(), "298px");
      await quiet(tab());
    };

    const start = (name: Name) => expr.start(sceneOf(expr, given[name]));
    const from = (name: Name, version: number, moves: readonly Move[], state = start(name)) =>
      reports(expr, sceneOf(expr, given[name]), state, version, moves);
    const laid = (name: Name, version: number, step: number) => ({
      version,
      state: start(name),
      event: { by: "walkthrough", step },
    });

    test("plays its riddle and its key, two rounds undone, the last one first", slow, async () => {
      await opened([
        { scene: "riddle", moves: [] },
        { scene: "dog_turn", moves: [], hidden: turning },
        { scene: "dog_turn", moves: [] },
        { scene: "dog_back", moves: [] },
        { scene: "door_turn", moves: [] },
        { scene: "door_back", moves: [] },
      ]);
      expect(await hint(["op-1", "op-2"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(2);
      await tapOn("box-16");

      // Step 1 lays the chain alone and the room of all it hides.
      await view({ step: 1 });
      const chain = await parts(tab());
      expect([...chain.keys()]).toEqual(["tile-1", "op-1", "tile-2", "op-2", "tile-3"]);
      expect(await written("text.given")).toEqual(["÷2", "−1", "5"]);
      expect(await hint(["op-2"], 2, 2)).toEqual(done(2));
      const height = await tall();

      // Every later step keeps the chain where it stood and the panel as tall.
      const stands = async (step: number) => {
        expect(await tall(), `step ${step}`).toBe(height);
        const now = await parts(tab());
        for (const [id, part] of chain)
          expect(now.get(id), `${id} at step ${step}`).toMatchObject({ x: part.x, y: part.y });
        for (const id of [...now.keys()].filter((id) => /^(turn-op|box)-/.test(id))) {
          expect(now.get(id)?.width, id).toBeGreaterThanOrEqual(24);
          expect(now.get(id)?.height, id).toBeGreaterThanOrEqual(24);
        }
      };

      // Step 2: the two under each other's box, the trap; the boxes themselves again; one of them
      // mended, then the other; and one more card chosen and let go.
      await view({ step: 2 });
      await stands(2);
      await tapOn("turn-op-1", "box-add-1", "turn-op-2", "box-times-2");
      await tapOn("turn-op-1", "box-divide-2", "turn-op-2", "box-take-1");
      await tapOn("turn-op-2", "box-add-1", "turn-op-1", "box-times-2");
      expect(await last()).toBe(undone(1));
      await tapOn("box-take-1");
      expect(await drawn("rect.mark.chosen")).toBe(1);
      await tapOn("box-take-1");
      expect(await last()).toBe(undone(1));
      expect(await written("text.filled")).toEqual(["×2", "+1"]);

      // Step 3: the turned boxes are the scene's, and the row holds numbers.
      await view({ step: 3 });
      await stands(3);
      expect(await written("text.given")).toEqual(["÷2", "−1", "5", "×2", "+1"]);
      await tapOn("box-11", "box-12");

      // Steps 4 and 5: the round before, the same way.
      await view({ step: 4 });
      await stands(4);
      expect(await written("text.asked")).toEqual(["?"]);
      await tapOn("turn-op-2", "box-add-3", "turn-op-1", "box-times-2");
      expect(await last()).toBe(undone(3));
      await view({ step: 5 });
      await stands(5);
      await tapOn("box-27", "box-30");

      expect(await seen()).toEqual([
        ...from("riddle", 0, [choose(16)]),
        laid("dog_turn", 2, 1),
        ...from("dog_turn", 2, [
          fill("turn-op-1", "+1"),
          fill("turn-op-2", "×2"),
          fill("turn-op-1", "÷2"),
          fill("turn-op-2", "-1"),
          fill("turn-op-2", "+1"),
          fill("turn-op-1", "×2"),
          choose("-1"),
          choose("-1"),
        ]),
        laid("dog_back", 11, 3),
        ...from("dog_back", 11, [choose(11), choose(12)]),
        laid("door_turn", 14, 4),
        ...from("door_turn", 14, [fill("turn-op-2", "+3"), fill("turn-op-1", "×2")]),
        laid("door_back", 17, 5),
        ...from("door_back", 17, [choose(27), choose(30)]),
      ]);
    });

    test(
      "runs the fork's numbers through the story and takes the answers of Сам and Шкатулка by a tap",
      slow,
      async () => {
        await opened([
          { scene: "fork", moves: [], fork: picks.map((move, option) => ({ option, move })) },
          { scene: "fork", moves: [suppose(28)] },
          { scene: "rui", moves: [] },
          { scene: "sand", moves: [] },
          { scene: "coats", moves: [] },
          { scene: "idris", moves: [] },
          { scene: "riddle", moves: [] },
        ]);
        // 24 comes out as 8 and 12 as 2, the tile out ringed; 28 fits, and stands on the step after,
        // whose view lays the state shown, so no version grows.
        for (const [option, run, breaks] of [
          [0, ["24", "12"], 1],
          [1, ["12", "6"], 1],
          [2, ["28", "14"], 0],
        ] as const) {
          await view({ step: 0, option });
          expect(await written("text.supposed"), String(option)).toEqual(run);
          expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
        }
        await view({ step: 1 });
        expect(await written("text.supposed")).toEqual(["28", "14"]);
        expect(await drawn("rect.mark.break")).toBe(0);
        expect(await hint(["tile-3"], 3, 1)).toEqual(done(3));

        for (const [step, ...cards] of [
          [2, "box-5800"],
          [3, "box-1900"],
          [4, "box-50"],
          [5, "box-times-12", "box-times-6"],
          [6, "box-18"],
        ] as const) {
          await view({ step });
          await tapOn(...cards);
          expect(await drawn("rect.mark.chosen"), cards.at(-1)).toBe(1);
        }

        const fork = sceneOf(expr, given.fork);
        expect(await seen()).toEqual([
          ...picks.map((move, option) => ({
            version: option + 1,
            state: played(expr, fork, expr.start(fork), move, at(option)),
            event: { by: "walkthrough", step: 0, option },
          })),
          laid("rui", 4, 2),
          ...from("rui", 4, [choose(5800)]),
          laid("sand", 6, 3),
          ...from("sand", 6, [choose(1900)]),
          laid("coats", 8, 4),
          ...from("coats", 8, [choose(50)]),
          laid("idris", 10, 5),
          ...from("idris", 10, [choose("×12"), choose("×6")]),
          laid("riddle", 13, 6),
          ...from("riddle", 13, [choose(18)]),
        ]);
      },
    );
  },
);
