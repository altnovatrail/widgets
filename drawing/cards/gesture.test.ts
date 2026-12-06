// What a touch and the keys mean on the panel: a tap begun and ended on one card or option a tap
// acts on — the choice of it, or the count an option names —, the cursor's steps along what a tap
// acts on, and Enter or Space at the cursor.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Scene, State } from "../../kinds/cards/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { act, cursorStep, keyAct, tapOn, targets } from "./gesture.ts";
import { layout, partBoxes } from "./layout.ts";

const scene = (file: string): Scene => {
  const vector = JSON.parse(
    readFileSync(new URL(`../../kinds/cards/vectors/${file}`, import.meta.url), "utf8"),
  ) as { scene: unknown };
  const r = cards.read(vector.scene);
  if (!r.ok) throw new Error(`${file} is no scene`);
  return r.scene;
};
const riddle = scene("riddle.json");
const fork = scene("lesson-count-fork.json");
const key = scene("lesson-count-key.json");

const centre = (b: Box | undefined) => ({
  x: (b?.x ?? 0) + (b?.width ?? 0) / 2,
  y: (b?.y ?? 0) + (b?.height ?? 0) / 2,
});

const none: State = { chosen: [] };

/** The move of a touch pressed at one point and lifted at another, with no gap chosen. */
const tap = (
  s: Scene,
  l: ReturnType<typeof layout>,
  from: { x: number; y: number },
  to: { x: number; y: number },
) => {
  const id = tapOn(l, from, to);
  return id === undefined ? undefined : act(s, none, undefined, id).move;
};
const keyMove = (s: Scene, focus: number) => keyAct(s, none, undefined, focus)?.move;

describe("a tap", () => {
  const l = layout(riddle, PAGE_WIDTH);
  const boxes = partBoxes(l);
  const on = (s: Scene, id: string) => {
    const at = partBoxes(layout(s, PAGE_WIDTH)).get(id);
    return tap(s, layout(s, PAGE_WIDTH), centre(at), centre(at));
  };

  test("chooses the card or the option it begins and ends on", () => {
    expect(tap(riddle, l, centre(boxes.get("C")), centre(boxes.get("C")))).toEqual({
      choose: "C",
    });
    expect(on(riddle, "unsure")).toEqual({ choose: "unsure" });
    expect(on(key, "A-banana-1")).toEqual({ choose: "A-banana-1" });
  });

  test("lays the count an option names, and chooses no number left to the pen", () => {
    expect(on(fork, "kinds")).toEqual({
      count: { by: "kinds", sign: "kind", of: { sign: "family", is: "fruit" } },
    });
    expect(on(fork, "n3")).toBeUndefined();
    expect(on(key, "n7")).toBeUndefined();
  });

  test("is no move where it slides to another card, or lies on one a tap does not choose", () => {
    expect(tap(riddle, l, centre(boxes.get("B")), centre(boxes.get("C")))).toBeUndefined();
    expect(tap(riddle, l, centre(boxes.get("b1")), centre(boxes.get("b1")))).toBeUndefined();
  });
});

describe("the keys", () => {
  test("move the cursor along what a tap acts on, stopping at its ends", () => {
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

  test("tap at the cursor with Enter or Space, in the scene's order of what a tap acts on", () => {
    expect(targets(riddle)).toEqual(["A", "B", "C", "D", "E", "unsure"]);
    expect(keyMove(riddle, 2)).toEqual({ choose: "C" });
    expect(keyMove(riddle, 5)).toEqual({ choose: "unsure" });
    expect(keyMove({ ...riddle, choosable: [] } as Scene, 0)).toBeUndefined();
    expect(targets(fork)).toEqual(["every", "strawberries", "kinds"]);
    expect(keyMove(fork, 1)).toEqual({
      count: { by: "things", of: { sign: "kind", is: "strawberry" } },
    });
  });
});

describe("a tap on tiles", () => {
  const dominoes = scene("lesson-dominoes-key.json");
  const solo = scene("lesson-dominoes-solo.json");
  const tries = scene("lesson-dominoes-fork.json");
  const laid: State = { chosen: [], laid: { gap: { card: "C", turned: false } } };

  test("chooses the gap, lays a tile of the box in it, and keeps it chosen for another", () => {
    expect(act(dominoes, none, undefined, "gap")).toEqual({ gap: "gap" });
    expect(act(dominoes, none, "gap", "C")).toEqual({
      move: { place: { at: "gap", card: "C" } },
      gap: "gap",
    });
    expect(act(dominoes, laid, "gap", "B")).toEqual({
      move: { place: { at: "gap", card: "B" } },
      gap: "gap",
    });
    // The tile lying there already, tapped in its row, is no move: a turn stays.
    expect(act(dominoes, laid, "gap", "C")).toEqual({ gap: "gap" });
  });

  test("turns the tile in the gap chosen, and lets an empty gap go", () => {
    expect(act(dominoes, laid, "gap", "gap")).toEqual({
      move: { turn: { at: "gap" } },
      gap: "gap",
    });
    expect(act(dominoes, laid, undefined, "gap")).toEqual({ gap: "gap" });
    expect(act(dominoes, none, "gap", "gap")).toEqual({ gap: null });
  });

  test("chooses a tile of the box with no gap chosen, or says to tap the gap first", () => {
    expect(act(dominoes, none, undefined, "C")).toEqual({ move: { choose: "C" } });
    expect(act(solo, none, undefined, "D")).toEqual({ gapFirst: true });
  });

  test("tries the tile an option names", () => {
    expect(act(tries, none, undefined, "try-b")).toEqual({ move: { try: { card: "B" } } });
    expect(targets(tries)).toEqual(["try-a", "try-b", "try-c"]);
  });

  test("goes by keys along the gap and the box's tiles, in the scene's order", () => {
    expect(targets(dominoes)).toEqual(["gap", "A", "B", "C", "D", "E"]);
    expect(keyAct(dominoes, none, undefined, 0)).toEqual({ gap: "gap" });
    expect(keyAct(dominoes, none, "gap", 3)).toEqual({
      move: { place: { at: "gap", card: "C" } },
      gap: "gap",
    });
    expect(keyAct(dominoes, none, undefined, 9)).toBeUndefined();
  });
});
