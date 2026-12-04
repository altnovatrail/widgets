// What just look shoots, but for the browsers it drives: the moments of the fold and of the eye's
// move fall within them, each screenshot's name tells it apart, and the index lists them.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { MOVE } from "../drawing/cells/table.ts";
import {
  CAMERA_MOMENTS,
  ending,
  FOLD_MOMENTS,
  gallery,
  lookWords,
  MOVING,
  shotFile,
  TURN,
  VIEWS,
  wanted,
} from "./look-gallery.ts";
import { FRAME_MS, FRAMES } from "./prototype-difference.ts";

describe("the moments in motion", () => {
  test("are the fold's frames the comparison reads, but the sheet at rest, in their order", () => {
    expect(FOLD_MOMENTS.map((m) => m.moment)).toEqual([
      "fold-0128-flight",
      "fold-0192-upright",
      "fold-0336-touch",
      "fold-0896-paint",
      "fold-1344-opening",
      "fold-1472-open",
    ]);
    for (const m of FOLD_MOMENTS) {
      expect(FRAMES.some((f) => f.frame * FRAME_MS === m.ms)).toBe(true);
    }
  });

  test("take the eye's move within it, a fifth, half and four fifths of the way", () => {
    expect(CAMERA_MOMENTS).toEqual([
      { moment: "camera-0100", ms: 100 },
      { moment: "camera-0250", ms: 250 },
      { moment: "camera-0400", ms: 400 },
    ]);
    for (const m of CAMERA_MOMENTS) expect(m.ms).toBeLessThan(MOVE);
  });

  test("are shot on a vector the kind takes, which folds along its line", () => {
    const file = new URL(`../kinds/cells/vectors/${MOVING.vector}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as {
      scene: { operations: Record<string, unknown> };
    };
    expect(Object.keys(vector.scene.operations)).toContain("fold");
    expect(MOVING.line).toMatch(/^[vh]\d+$/);
    expect(VIEWS).toEqual(["table", "above"]);
  });
});

describe("a screenshot", () => {
  test("is named by vector, moment, place, engine and theme", () => {
    const shot = { vector: "hole", view: "above", engine: "webkit", theme: "dark" };
    expect(shotFile({ ...shot, moment: "" })).toBe("hole-above-webkit-dark.png");
    expect(shotFile({ ...shot, moment: "end" })).toBe("hole+end-above-webkit-dark.png");
    expect(shotFile({ ...shot, moment: "camera-0250" })).toBe(
      "hole+camera-0250-above-webkit-dark.png",
    );
    // A drawing with no eye has no place to name.
    expect(shotFile({ ...shot, view: "", moment: "end" })).toBe("hole+end-webkit-dark.png");
  });

  test("turned is taken by a drag from the canvas's lower left corner, right and up", () => {
    expect(TURN.from({ x: 10, y: 20, height: 300 })).toEqual([13, 317]);
    expect(TURN.by[0]).toBeGreaterThan(0);
    expect(TURN.by[1]).toBeLessThan(0);
    expect(gallery([])).toContain("`-turned`");
  });

  test("is of the vectors named, or of all where none is", () => {
    expect(wanted([], "hole")).toBe(true);
    expect(wanted(["hole"], "hole")).toBe(true);
    expect(wanted(["limit"], "hole")).toBe(false);
  });

  test("of a vector's end resumes at the last state of its first sequence, counted by its moves", () => {
    expect(ending({})).toBeUndefined();
    expect(ending({ sequences: [[{}]] })).toBeUndefined();
    expect(ending({ sequences: [[{ state: 1 }, {}, { state: 2 }], [{ state: 3 }]] })).toEqual({
      state: 2,
      version: 2,
    });
  });
});

describe("the words just look is run with", () => {
  test("are the folder, then the vectors, a phone's width and the kind anywhere among them", () => {
    expect(lookWords(["out"])).toEqual({ folder: "out", names: [], phone: false, kind: "cells" });
    expect(lookWords(["--phone", "out", "ring-jump", "--kind=line"])).toEqual({
      folder: "out",
      names: ["ring-jump"],
      phone: true,
      kind: "line",
    });
  });

  test("are refused with no folder, a kind named twice, no kind's name, or another switch", () => {
    expect(lookWords([])).toBeUndefined();
    expect(lookWords(["--phone"])).toBeUndefined();
    expect(lookWords(["out", "--kind=line", "--kind=cells"])).toBeUndefined();
    expect(lookWords(["out", "--kind=../x"])).toBeUndefined();
    expect(lookWords(["out", "--kind", "line"])).toBeUndefined();
    expect(lookWords(["--fast", "out"])).toBeUndefined();
  });
});

test("the index of a kind with no eye says how to take it again with its kind", () => {
  const index = gallery(["a-chromium-light.png"], true, "line");
  expect(index.startsWith("# Screenshots of the drawing of line\n")).toBe(true);
  expect(index).toContain("`kinds/line/vectors/`");
  expect(index).toContain("`just look <folder> --phone --kind=line`");
  expect(index).not.toContain("`-turned`");
  expect(index).toContain("- [a-chromium-light.png](a-chromium-light.png)");
});

test("the index lists each screenshot by its link", () => {
  const index = gallery(["a-table-chromium-light.png", "a+end-above-firefox-dark.png"]);
  expect(index.startsWith("# Screenshots of the drawing of cells\n")).toBe(true);
  expect(index).toContain("`just look <folder>`");
  expect(index).toContain("at the test host's width");
  const phone = gallery([], true);
  expect(phone).toContain("`just look <folder> --phone`");
  expect(phone).toContain("at a phone's width");
  expect(index).toContain(`\`${MOVING.vector}\``);
  expect(index.trimEnd().split("\n").slice(-2)).toEqual([
    "- [a-table-chromium-light.png](a-table-chromium-light.png)",
    "- [a+end-above-firefox-dark.png](a+end-above-firefox-dark.png)",
  ]);
});
