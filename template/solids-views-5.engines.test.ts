// Grade 5's lesson of views on the panel of solids, in the engines, as the platform's host plays it:
// the layer laid round the bare cubes by its button on one step alone, no part of the key moving
// before the whole is sawn; the cubes each number counts, tinted; a house of the fewest cubes built
// by taps on its floor after two of too many are supposed; the riddle's cube asked again; and the
// tasks of Сам whole on a phone's sheet, in both languages. Every message the widget sends is held to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { Move, State } from "../kinds/solids/kind.ts";
import { engines, type Placed, parts, quiet, tap } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("solids", `views-5-${name}`);
const wrap: Move = { wrap: true };
const saw: Move = { saw: true };
const suppose = (what: object) => ({ suppose: what });
const rest = { painted: {}, chosen: null, eye: null };
const bare = { ...rest, supposed: null, sawn: false, wrapped: false };
const fewest = [
  [0, 0, 2],
  [3, 0, 0],
  [0, 1, 0],
];
const tinted = ".cube-top.tinted, .cube-front.tinted, .cube-right.tinted";

describe.each(engines())("grade 5's lesson of views on solids in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios(
    "solids",
    engine,
    "keys",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const boxes = async () => new Map(await parts(tab()));

  test(
    "lays the layer on one step alone, tints what a number counts, and has the smallest house built",
    longest,
    async () => {
      const hidden = ["box", "wrap", "saw"];
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: lesson("riddle"),
            key: lesson("key"),
            whole: lesson("key-whole"),
            painted: lesson("key-sawn"),
            fork: lesson("fork"),
            box: lesson("box"),
          },
          steps: [
            { scene: "riddle", moves: [], hidden: ["wrap"] },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: [], hidden: ["box", "saw"] },
            { scene: "whole", moves: [wrap], hidden },
            { scene: "whole", moves: [wrap], hidden },
            {
              scene: "painted",
              moves: [wrap, saw],
              hidden,
              fork: [
                { option: 1, move: suppose({ painted: [2] }) },
                { option: 2, move: suppose({ painted: [2, 3] }) },
                { option: 3, move: suppose({ edges: true }) },
              ],
            },
            {
              scene: "fork",
              moves: [],
              hidden: ["box", "take-off"],
              fork: [
                {
                  option: 0,
                  move: suppose({
                    stands: [
                      [2, 1, 2],
                      [3, 1, 1],
                      [1, 1, 0],
                    ],
                  }),
                },
                {
                  option: 1,
                  move: suppose({
                    stands: [
                      [2, 1, 2],
                      [3, 1, 2],
                      [1, 1, 1],
                    ],
                  }),
                },
              ],
            },
            { scene: "fork", moves: [], hidden: ["box"] },
            { scene: "box", moves: [], hidden },
            { scene: "box", moves: [wrap, saw], hidden },
          ],
        },
      });
      let batch = 0;
      const hinted = async (step: number, ...ids: readonly string[]) => {
        await view({ step });
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch), `step ${step}`).toEqual({
          outcome: "done",
          version,
        });
        expect(await drawn(".mark.highlight"), `step ${step}`).toBeGreaterThan(0);
      };
      const frame = () => tab().locator("#widget iframe").boundingBox();

      // Загадка: a guess, with no button to open the answer by.
      expect((await boxes()).has("wrap")).toBe(false);
      await tapOn("box-26");
      expect((await last()).state).toEqual({ ...rest, chosen: "26", wrapped: false });

      // Ключ: the bare cubes, then the button beside them, with nothing moved and nothing said of the
      // whole.
      await hinted(1, "cube-2-3-2");
      const first = await boxes();
      const room = await frame();
      expect([first.has("box"), first.has("wrap"), first.has("cube-1-4-1")]).toEqual([
        false,
        false,
        false,
      ]);
      await hinted(2, "wrap");
      expect(await words(".button-face")).toBe("Put a layer round");
      const second = await boxes();
      for (const [id, part] of first) expect(second.get(id), id).toEqual(part);
      const button = second.get("wrap") as Placed;
      await tapOn("wrap");
      expect((await last()).state).toEqual({ ...bare, wrapped: true });

      // The whole with its layer on, no button left to take it off by.
      await hinted(3, "cube-1-4-1", "cube-4-4-1");
      const third = await boxes();
      expect([third.has("wrap"), third.has("layer-4")]).toEqual([false, true]);
      const { version } = await last();
      await tap(tab(), button);
      await quiet(tab());
      expect((await last()).version).toBe(version);
      await hinted(4, "cube-4-4-1");
      const fourth = await boxes();
      for (const [id, part] of third) expect(fourth.get(id), id).toEqual(part);
      expect(await frame()).toEqual(room);

      // Sawn: 24 cubes, 32 with the corners, and the corners marked for each edge they lie on.
      await hinted(5, "layer-4");
      for (const [option, cubes, marks] of [
        [1, 24, 0],
        [2, 32, 0],
        [3, 32, 8],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn(".tint-edge"), String(option)).toBe(cubes);
        expect(await drawn(".times"), String(option)).toBe(marks);
      }

      // Развилка: 12 and 14 cubes give both views too; then the child's own house of 6.
      await hinted(6, "view-front", "view-left");
      for (const option of [0, 1]) {
        await view({ step: 6, option });
        expect(await drawn(".tick"), String(option)).toBe(2);
      }
      await hinted(7, "place-1-2");
      expect((await last()).state).toMatchObject({ stands: fewest.map((row) => row.map(() => 0)) });
      const step = ["place-1-2", "place-1-2", "place-1-2", "place-3-1", "place-3-1", "place-2-3"];
      await tapOn(...step);
      expect((await last()).state).toEqual({ ...rest, supposed: null, stands: fewest });
      expect(await drawn(".tick")).toBe(2);

      // Шкатулка: the riddle's cube bare, then sawn, in one room.
      await hinted(8, "cube-2-2-2");
      const whole = await frame();
      await view({ step: 9 });
      expect((await last()).state).toEqual({ ...rest, sawn: true, wrapped: true });
      expect(await drawn(tinted)).toBe(0);
      expect(await frame()).toEqual(whole);
    },
  );

  test("keeps each scene within a phone's sheet, a finger's targets on it", longest, async () => {
    const frame = async () =>
      (await tab().locator("#widget iframe").boundingBox()) ?? { x: 0, width: 0, height: 0 };
    for (const name of [
      "riddle",
      "key",
      "key-sawn",
      "fork",
      "box",
      "clay-cube-white-inside",
      "corn-bread-two-crusts",
      "stone-fort-in-a-book",
      "sugar-castle-photos",
    ]) {
      for (const language of ["en", "ru"]) {
        const at = `${name} ${language}`;
        // The host draws the numbers itself but in the riddle, whose own are tapped.
        const hidden = name === "riddle" ? ["wrap"] : ["box"];
        await open({
          mode: "child",
          language,
          segment: { scenes: { it: lesson(name) }, steps: [{ scene: "it", moves: [], hidden }] },
        });
        const { width: laid } = await frame();
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const { x: from, width: wide, height } = await frame();
        // The host lays the height at its own width, by the ratio of the size the widget sends.
        expect((height * wide) / laid, at).toBeLessThanOrEqual(350);
        for (const [id, { x, width, height: high }] of await parts(tab())) {
          expect(x, `${at} ${id}`).toBeGreaterThanOrEqual(from);
          expect(x + width, `${at} ${id}`).toBeLessThanOrEqual(from + wide);
          if (/^box-|^place-|^wrap$|^saw$|^take-off$/.test(id)) {
            expect(Math.min(width, high), `${at} ${id}`).toBeGreaterThanOrEqual(24);
          }
        }
      }
    }
  });
});
