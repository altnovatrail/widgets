// The lessons of grade 6 on the rectangle as a product on the flat panel of cells, played by touch in
// the platform's host: a bed with a path whose corner is put on and whose strips come off, the
// fork's beds tried; a slanting square framed, its triangles moved, and the fork's counts round a
// hole; and a square pulled by percents, one way and then the other. Every scene stands still
// while its state changes, and the buttons are gone while the host takes every touch.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { longest, scenarios, sceneOf, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("cells", name);
const bed = scene("into-a-product-6-key");
const path = scene("into-a-product-6-fork");
const slant = scene("right-triangle-6-key");
const hole = scene("right-triangle-6-fork");
const square = scene("percents-6-key");
const price = scene("percents-6-fork");

const CORNER: Move = { strips: { corner: "on" } };
const SIDES: Move = { strips: { sides: [7, 11] } };
const FRAME: Move = { pinwheel: { lay: "on" } };
const tried = (...suppose: number[]): Move => ({ strips: { suppose } });
const counted = (suppose: string): Move => ({ pinwheel: { suppose } });
const pulled = (...suppose: number[]): Move => ({ pull: { suppose } });

describe.each(engines())("the lessons of products of grade 6 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });
  const at = (given: unknown, moves: readonly Move[]) =>
    statesOf(cells, sceneOf(cells, given), moves).at(-1);
  const lines = async () => {
    await quiet(tab());
    return (await widgetFrame(tab())).locator(".pic-line").allTextContents();
  };
  const sent = async () => (await states()).map((m) => (m.params as { state: unknown }).state);

  test(
    "puts the corner on a bed with a path, takes its sides and its strips off, and tries the fork's beds",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { bed, path },
          steps: [
            { scene: "bed", moves: [] },
            { scene: "bed", moves: [CORNER, SIDES] },
            {
              scene: "path",
              moves: [],
              fork: [
                { option: 0, move: tried(7, 13) },
                { option: 1, move: tried(6, 9) },
                { option: 2, move: tried(5, 11) },
              ],
            },
          ],
        },
      });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      expect(await hint(["corner"], 0, 1)).toEqual(done(0));
      const before = await parts(tab());
      // The strips stay while no side is told, and the panel says what comes first.
      await tapOn("turn-strip");
      expect(await words("p.bar-said")).toBe("Put the corner on first.");
      await tapOn("corner");
      expect(await lines()).toContain("76 + 1 = 77");
      await view({ step: 1 });
      await tapOn("turn-strip");
      expect(await drawn(".pic-strip.off")).toBe(2);
      const after = await parts(tab());
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);

      await view({ step: 2 });
      await view({ step: 2, option: 1 });
      expect(await lines()).toContain("6 × 9 + 2 × 6 + 2 × 9 = 84");
      await view({ step: 2, option: 2 });
      expect(await lines()).toContain("5 × 11 + 2 × 5 + 2 × 11 = 87");
      expect(await sent()).toContainEqual(at(bed, [CORNER, SIDES, { strips: { strip: "off" } }]));
      expect((await sent()).at(-1)).toEqual(at(path, [tried(5, 11)]));
    },
  );

  test(
    "frames a slanting square, moves its triangles, and counts what the fork's options count",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { slant, hole },
          steps: [
            { scene: "slant", moves: [] },
            {
              scene: "hole",
              moves: [],
              fork: [
                { option: 0, move: counted("frame") },
                { option: 1, move: counted("triangles") },
                { option: 2, move: counted("slant") },
              ],
            },
          ],
        },
      });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn("move-triangles");
      expect(await words("p.bar-said")).toBe("Lay the triangles first.");
      await tapOn("lay-triangles");
      expect(await drawn(".pic-triangle")).toBe(4);
      expect(await drawn(".pic-square")).toBe(0);
      const framed = await parts(tab());
      await tapOn("move-triangles");
      expect(await drawn(".pic-square")).toBe(2);
      const moved = await parts(tab());
      for (const id of ["slant", "leg-short", "leg-long", "move-triangles", "triangle-3"]) {
        expect(moved.get(id), id).toEqual(framed.get(id));
      }
      expect(moved.get("triangle-1")).not.toEqual(framed.get("triangle-1"));
      expect(await sent()).toContainEqual(at(slant, [FRAME, { pinwheel: { move: "on" } }]));

      const said: string[][] = [];
      for (const option of [0, 1, 2]) {
        await view({ step: 1, option });
        said.push(await lines());
      }
      expect(said).toEqual([["9 × 9 = 81"], ["4 × 7 = 28"], ["28 + 25 = 53"]]);
      expect((await sent()).at(-1)).toEqual(at(hole, [counted("slant")]));
    },
  );

  test(
    "pulls a square by percents one way and then the other, and tries the fork's price",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { square, price },
          steps: [
            { scene: "square", moves: [] },
            {
              scene: "price",
              moves: [],
              fork: [
                { option: 0, move: pulled(20, 60) },
                { option: 1, move: pulled(20, 50) },
              ],
            },
          ],
        },
      });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const before = await parts(tab());
      await tapOn(...Array<string>(5).fill("across-more"));
      expect(await lines()).toEqual(["Covers 150 of 100"]);
      await tapOn(...Array<string>(4).fill("up-less"));
      expect(await lines()).toEqual(["Covers 90 of 100"]);
      await tapOn("up-less", "up-less");
      expect(await words("p.bar-said")).toBe("The side goes no shorter.");
      const after = await parts(tab());
      for (const id of ["outline", "across-more", "up-less"]) {
        expect(after.get(id), id).toEqual(before.get(id));
      }

      await view({ step: 1, option: 0 });
      expect(await lines()).toEqual(["Covers 192 of 100"]);
      await view({ step: 1, option: 1 });
      expect(await lines()).toEqual(["Covers 180 of 100"]);
      expect((await sent()).at(-1)).toEqual(at(price, [pulled(20, 50)]));
    },
  );

  test("glides the triangles and the sides to where they stand still", longest, async () => {
    const still = (given: unknown) => open({ scene: given, mode: "child", reduced_motion: true });
    const gliding = (given: unknown) =>
      open({ scene: given, mode: "child", reduced_motion: false });
    const played = [
      [slant, ["lay-triangles", "move-triangles"]],
      [square, ["across-more", "up-less"]],
    ] as const;
    for (const [given, taps] of played) {
      await still(given);
      await tapOn(...taps);
      const stands = await parts(tab());
      await gliding(given);
      await tapOn(...taps);
      await expect.poll(() => parts(tab())).toEqual(stands);
      await expect.poll(() => lines()).toEqual(given === slant ? [] : ["Covers 99 of 100"]);
    }
  });
});
