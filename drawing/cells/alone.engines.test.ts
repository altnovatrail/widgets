// The line under the pictures that take the whole flat panel of cells, in each engine: it keeps the
// room of the longest refusal from the start, unseen, and no refusal a tap brings moves the picture
// or the widget's height on a phone's panel.
import { expect, test } from "vitest";
import { quiet, widgetFrame } from "../../template/harness.ts";
import { bundleInEngines, frameWidth, wordsMoveNothing } from "../play.engines.ts";
import { named } from "./play.engines.ts";

const scene = (name: string) => named(`${name}.json`).scene;
const pictures = [
  { name: "strips", scene: scene("into-a-product-6-key"), taps: ["turn-strip"] },
  { name: "a slanting square", scene: scene("right-triangle-6-hole"), taps: ["lay-triangles"] },
  {
    name: "a pulled square",
    scene: scene("percents-6-key"),
    taps: [...Array<string>(6).fill("up-less")],
  },
  { name: "a table with a ball", scene: scene("symmetry-6-key"), taps: ["unfold"] },
  {
    name: "small triangles",
    scene: scene("colourings-6-key-lay"),
    taps: ["side-A1-B2", "side-B1-B2"],
  },
  {
    name: "a board of boxes",
    scene: scene("sure-to-get-6-key-boxes"),
    taps: ["D4"],
  },
] as const;

bundleInEngines("cells", (on) => {
  wordsMoveNothing(on, ".bar-said", pictures);

  test.each(pictures)(
    "keeps the refusals of $name unseen, in the room of two lines",
    async (of) => {
      await on.open(of.scene, { mode: "child" });
      const wide = await frameWidth(on.tab, "298px");
      try {
        await quiet(on.tab);
        const frame = await widgetFrame(on.tab);
        const rooms = frame.locator(".bar-room");
        expect(await rooms.count()).toBeGreaterThan(1);
        for (const room of await rooms.all()) expect(await room.isVisible()).toBe(false);
        const line = await frame.locator(".bar-line").boundingBox();
        expect(line?.height).toBeLessThanOrEqual(45);
      } finally {
        await frameWidth(on.tab, wide);
      }
    },
  );
});
