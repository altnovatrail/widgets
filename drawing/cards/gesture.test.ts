// What a touch and the keys mean on the panel: a tap begun and ended on one card or option a tap
// chooses, the cursor's steps along what a tap chooses, and Enter or Space at the cursor.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Scene } from "../../kinds/cards/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { cursorStep, keyMove, tap } from "./gesture.ts";
import { layout, partBoxes } from "./layout.ts";

const riddle = (() => {
  const vector = JSON.parse(
    readFileSync(new URL("../../kinds/cards/vectors/riddle.json", import.meta.url), "utf8"),
  ) as { scene: unknown };
  const r = cards.read(vector.scene);
  if (!r.ok) throw new Error("the riddle is no scene");
  return r.scene;
})();

const centre = (b: Box | undefined) => ({
  x: (b?.x ?? 0) + (b?.width ?? 0) / 2,
  y: (b?.y ?? 0) + (b?.height ?? 0) / 2,
});

describe("a tap", () => {
  const l = layout(riddle, PAGE_WIDTH);
  const boxes = partBoxes(l);

  test("chooses the card or the option it begins and ends on", () => {
    expect(tap(l, centre(boxes.get("C")), centre(boxes.get("C")))).toEqual({ choose: "C" });
    expect(tap(l, centre(boxes.get("unsure")), centre(boxes.get("unsure")))).toEqual({
      choose: "unsure",
    });
  });

  test("is no move where it slides to another card, or lies on one a tap does not choose", () => {
    expect(tap(l, centre(boxes.get("B")), centre(boxes.get("C")))).toBeUndefined();
    expect(tap(l, centre(boxes.get("b1")), centre(boxes.get("b1")))).toBeUndefined();
  });
});

describe("the keys", () => {
  test("move the cursor along what a tap chooses, stopping at its ends", () => {
    expect(cursorStep(6, 0, "ArrowRight")).toBe(1);
    expect(cursorStep(6, 0, "ArrowDown")).toBe(1);
    expect(cursorStep(6, 5, "ArrowRight")).toBe(5);
    expect(cursorStep(6, 3, "ArrowLeft")).toBe(2);
    expect(cursorStep(6, 0, "ArrowUp")).toBe(0);
    expect(cursorStep(6, 3, "Home")).toBe(0);
    expect(cursorStep(6, 3, "End")).toBe(5);
    expect(cursorStep(6, 3, "a")).toBeUndefined();
    expect(cursorStep(0, 0, "ArrowRight")).toBeUndefined();
  });

  test("tap at the cursor with Enter or Space, in the scene's order of what a tap chooses", () => {
    expect(riddle.choosable).toEqual(["A", "B", "C", "D", "E", "unsure"]);
    expect(keyMove(riddle, 2)).toEqual({ choose: "C" });
    expect(keyMove(riddle, 5)).toEqual({ choose: "unsure" });
    expect(keyMove({ ...riddle, choosable: [] } as Scene, 0)).toBeUndefined();
  });
});
