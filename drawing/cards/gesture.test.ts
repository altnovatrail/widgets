// What a touch and the keys mean on the panel: a tap begun and ended on one card or option a tap
// acts on — the choice of it, or the count an option names —, the cursor's steps along what a tap
// acts on, and Enter or Space at the cursor; a tile among the options a lesson's step hides takes none.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { things as cards } from "../../kinds/cards/index.ts";
import type { Scene, State } from "../../kinds/cards/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { type Acted, act, aimed, tapOn, targets } from "./gesture.ts";
import { layout, partBoxes } from "./layout.ts";

const scene = (file: string, more: object = {}): Scene => {
  const vector = JSON.parse(
    readFileSync(new URL(`../../kinds/cards/vectors/${file}`, import.meta.url), "utf8"),
  ) as { scene: object };
  const r = cards.read({ ...vector.scene, ...more });
  if (!r.ok) throw new Error(`${file} is no scene`);
  return r.scene;
};
const riddle = scene("riddle.json");
/** The riddle with an option a tap chooses beside its cards. */
const withOption = scene("riddle.json", { options: [{ id: "unsure", label: "Not sure yet" }] });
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
  const id = tapOn(s, l, from, to);
  return id === undefined ? undefined : act(s, none, undefined, id).move;
};
/** What Enter does with the keys' cursor at a place among the targets, with a gap chosen or none. */
const keyAct = (s: Scene, gap: string | undefined, focus: number): Acted | undefined => {
  const id = targets(s)[focus];
  return id === undefined ? undefined : act(s, none, gap, id);
};
const keyMove = (s: Scene, focus: number) => keyAct(s, undefined, focus)?.move;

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
    expect(on(withOption, "unsure")).toEqual({ choose: "unsure" });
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
  test("tap at the cursor with Enter or Space, in the scene's order of what a tap acts on", () => {
    expect(targets(riddle)).toEqual(["A", "B", "C", "D", "E"]);
    expect(keyMove(riddle, 2)).toEqual({ choose: "C" });
    expect(targets(withOption)).toEqual(["A", "B", "C", "D", "E", "unsure"]);
    expect(keyMove(withOption, 5)).toEqual({ choose: "unsure" });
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
  const choosing = scene("tiles-place-and-choose.json");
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
    expect(act(choosing, none, undefined, "C")).toEqual({ move: { choose: "C" } });
    // The lesson's key chooses no tile, so the state its step 4 expects holds no choice.
    expect(act(dominoes, none, undefined, "C")).toEqual({ gapFirst: true });
    expect(act(solo, none, undefined, "D")).toEqual({ gapFirst: true });
  });

  test("tries the tile an option names", () => {
    expect(act(tries, none, undefined, "try-b")).toEqual({ move: { try: { card: "B" } } });
    expect(targets(tries)).toEqual(["try-a", "try-b", "try-c"]);
  });

  test("goes by keys along the gap and the box's tiles, in the scene's order", () => {
    expect(targets(dominoes)).toEqual(["gap", "A", "B", "C", "D", "E"]);
    expect(keyAct(dominoes, undefined, 0)).toEqual({ gap: "gap" });
    expect(keyAct(dominoes, "gap", 3)).toEqual({
      move: { place: { at: "gap", card: "C" } },
      gap: "gap",
    });
    expect(keyAct(dominoes, undefined, 9)).toBeUndefined();
  });

  test("takes no tap or cursor on a tile among the options a step hides, the box whole or the tile", () => {
    const all = layout(dominoes, PAGE_WIDTH);
    const at = centre(partBoxes(all).get("C"));
    expect(tapOn(dominoes, all, at, at)).toBe("C");
    const whole = layout(dominoes, PAGE_WIDTH, ["box"]);
    expect(tapOn(dominoes, whole, at, at)).toBeUndefined();
    expect(aimed(dominoes, whole).map((a) => a.id)).toEqual(["gap"]);
    const one = layout(dominoes, PAGE_WIDTH, ["C"]);
    expect(tapOn(dominoes, one, at, at)).toBeUndefined();
    expect(aimed(dominoes, one).map((a) => a.id)).toEqual(["gap", "A", "B", "D", "E"]);
  });
});
