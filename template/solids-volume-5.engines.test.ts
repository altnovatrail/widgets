// Grade 5's lesson of volume on the panel of solids, in the engines, as the platform's host plays it:
// the stone let down by its button on one step and a layer of the water lifted out on another, no
// part of the tank moving but those two; the cube of twice the edge filled by the cubes each number
// counts, and whole again for a number that lays none; the riddle's tank asked again; and the tasks
// of Сам whole on a phone's sheet, in both languages. Every message the widget sends is held to the
// protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { Move, State } from "../kinds/solids/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("solids", `volume-5-${name}`);
const sink: Move = { sink: true };
const layer: Move = { layer: true };
const copies = (n: number): Move => ({ suppose: { copies: n } });
const rest = { painted: {}, chosen: null, eye: null };
const buttons = ["sink", "lift-out"];

describe.each(engines())("grade 5's lesson of volume on solids in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("solids", engine, "keys");
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const boxes = async () => new Map(await parts(tab()));
  const frame = () => tab().locator("#widget iframe").boundingBox();

  test(
    "lets the stone down, lifts one layer out, and fills the larger cube with what a number counts",
    longest,
    async () => {
      const hidden = ["box", ...buttons];
      const fork = (numbers: readonly number[]) =>
        numbers.map((n, option) => ({ option, move: copies(n) }));
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: lesson("riddle"),
            key: lesson("key-layer"),
            stone: lesson("key-stone"),
            fork: lesson("fork"),
            fits: lesson("fork-fits"),
          },
          steps: [
            { scene: "riddle", moves: [sink], hidden: buttons },
            { scene: "key", moves: [], hidden: ["box", "lift-out"] },
            { scene: "key", moves: [sink], hidden },
            { scene: "key", moves: [sink], hidden: ["box", "sink"] },
            { scene: "key", moves: [sink, layer], hidden },
            { scene: "stone", moves: [sink, layer], hidden },
            { scene: "fork", moves: [], hidden: ["box"], fork: fork([2, 4]) },
            { scene: "fits", moves: [], hidden: ["box"], fork: fork([2, 4, 6, 8]) },
            { scene: "riddle", moves: [sink], hidden },
            { scene: "riddle", moves: [sink, layer], hidden },
          ],
        },
      });
      let batch = 0;
      const hinted = async (id: string) => {
        const { version } = await last();
        batch += 1;
        expect(await hint([id], version, batch), id).toEqual({ outcome: "done", version });
        expect(await drawn(".mark.highlight"), id).toBeGreaterThan(0);
      };

      // Загадка: a guess with the stone down, and no layer whose words would give it away.
      const riddle = await boxes();
      expect([riddle.has("stone"), riddle.has("sink"), riddle.has("lift-out")]).toEqual([
        ...[true, false, false],
      ]);
      await tapOn("box-100");
      expect((await last()).state).toEqual({ ...rest, chosen: "100", sunk: true, out: false });

      // Ключ: the stone dry beside the tank and one button, a second tap taking it out again.
      await view({ step: 1 });
      await hinted("stone");
      const room = await frame();
      const dry = await boxes();
      expect([dry.has("sink"), dry.has("lift-out"), dry.has("box")]).toEqual([true, false, false]);
      await tapOn("sink");
      expect((await last()).state).toEqual({ ...rest, sunk: true, out: false });
      expect(await drawn(".water-was")).toBe(1);
      await tapOn("sink");
      expect((await last()).state).toEqual({ ...rest, sunk: false, out: false });

      // How far it rose, asked with nothing to press; then the layer, its one button.
      await view({ step: 2 });
      const risen = await boxes();
      expect(risen.get("tank")).toEqual(dry.get("tank"));
      expect([risen.has("sink"), risen.has("lift-out")]).toEqual([false, false]);
      await view({ step: 3 });
      await hinted("lift-out");
      expect((await boxes()).has("sink")).toBe(false);
      await tapOn("lift-out");
      expect((await last()).state).toEqual({ ...rest, sunk: true, out: true });
      for (const step of [4, 5]) {
        await view({ step });
        const out = await boxes();
        expect(out.has("water-layer"), String(step)).toBe(true);
        expect(out.get("tank"), String(step)).toEqual(dry.get("tank"));
        expect(await frame(), String(step)).toEqual(room);
      }
      await hinted("stone");

      // Развилка: copies of the first cube laid in the second, none where a number lays none.
      await view({ step: 6 });
      await hinted("block-second");
      const whole = await boxes();
      for (const option of [0, 1]) {
        await view({ step: 6, option });
        expect((await last()).state).toMatchObject({ supposed: { copies: 2 * (option + 1) } });
        expect(await drawn(".copy-top"), String(option)).toBe(2 * (option + 1));
      }
      await view({ step: 6 });
      expect((await last()).state).toEqual({ ...rest, supposed: null, apart: [] });
      expect(await drawn(".copy-top")).toBe(0);
      for (const [id, part] of whole) expect((await boxes()).get(id), id).toEqual(part);
      for (const option of [0, 1, 2, 3]) {
        await view({ step: 7, option });
        expect((await last()).state).toMatchObject({ supposed: { copies: 2 * (option + 1) } });
      }

      // Шкатулка: the riddle's tank again, then its one layer beside it, in one room.
      await view({ step: 8 });
      const again = await frame();
      await view({ step: 9 });
      expect((await last()).state).toEqual({ ...rest, sunk: true, out: true });
      expect(await frame()).toEqual(again);
    },
  );

  test("keeps each scene within a phone's sheet, a finger's targets on it", longest, async () => {
    for (const [name, hidden, moves] of [
      ["riddle", buttons, [sink]],
      ["key-layer", ["box"], []],
      ["key-stone", ["box"], [sink, layer]],
      ["fork", ["box"], []],
      ["fork-fits", ["box"], []],
      ["play-cubes-in-chest", ["box", "lay", "lay-off"], []],
      ["water-rises-by", ["box", ...buttons], []],
      ["pour-into-narrow-tank", ["box", "lift-out"], []],
      ["pour-onto-water", ["box", "lift-out"], []],
    ] as const) {
      for (const language of ["en", "ru"]) {
        const at = `${name} ${language}`;
        await open({
          mode: "child",
          language,
          segment: { scenes: { it: lesson(name) }, steps: [{ scene: "it", moves, hidden }] },
        });
        const before = await frame();
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const now = await frame();
        if (before === null || now === null) throw new Error(`${at}: no frame`);
        // The host lays the height at its own width, by the ratio of the size the widget sends.
        expect((now.height * now.width) / before.width, at).toBeLessThanOrEqual(350);
        for (const [id, { x, width, height }] of await parts(tab())) {
          expect(x, `${at} ${id}`).toBeGreaterThanOrEqual(now.x);
          expect(x + width, `${at} ${id}`).toBeLessThanOrEqual(now.x + now.width);
          if (/^box-|^sink$|^lift-out$/.test(id)) {
            expect(Math.min(width, height), `${at} ${id}`).toBeGreaterThanOrEqual(24);
          }
        }
      }
    }
  });
});
