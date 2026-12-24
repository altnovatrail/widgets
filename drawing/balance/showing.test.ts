// What the panel of balance shows of the state: what a state holds, what each part shows of it, the
// marks on parts in their order and at their distances, and the things the row's places hold.
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene, State } from "../../kinds/balance/kind.ts";
import { cursorSaid } from "../panel.ts";
import { layout } from "./layout.ts";
import {
  heldOf,
  markBox,
  panelMarks,
  partBoxes,
  rowThings,
  shownParts,
  tapped,
} from "./showing.ts";
import { tapSaid } from "./text.ts";

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const pic = (picture: string, name: string) => ({ picture, name });
// The fork of the lesson, with a row beside it.
const forkInput = {
  things: {
    car: pic("car", "car"),
    tractor: pic("tractor", "tractor"),
    helicopter: pic("helicopter", "helicopter"),
  },
  balances: [
    { left: [{ thing: "car" }], right: [{ thing: "tractor" }], tilt: "right" },
    { left: [{ thing: "helicopter" }], right: [{ thing: "car" }], tilt: "left" },
  ],
  options: ["car", "tractor", "helicopter", "same", "untold"],
  words: { same: "They weigh the same", untold: "It cannot be told" },
  order: { places: 3 },
  suppose: true,
  goal: { which: "heaviest" },
};
const scene = read(forkInput);
const state: State = { chosen: "untold", order: { 1: "tractor", 3: "car" }, supposed: "car" };

describe("what a state holds", () => {
  test("is the option chosen, the row, the thing supposed and the balances that break it", () => {
    expect(heldOf(scene, state)).toEqual({
      chosen: "untold",
      number: null,
      row: new Map([
        [1, "tractor"],
        [3, "car"],
      ]),
      supposed: "car",
      breaks: [1, 2],
    });
  });

  test("is nothing chosen where the state names no option of the scene, nor on a scene of moves", () => {
    expect(heldOf(scene, { chosen: "plane" }).chosen).toBeNull();
    expect(heldOf(scene, { chosen: null, supposed: "tractor" }).breaks).toEqual([]);
    expect(heldOf(scene, { balances: [] } as unknown as State)).toEqual({
      chosen: null,
      number: null,
      row: new Map(),
      supposed: null,
      breaks: [],
    });
  });
});

describe("the parts", () => {
  const l = layout(scene, 306, "en");

  test("show the option chosen and supposed, the places' things and the breaking balances", () => {
    const looks = Object.fromEntries(
      shownParts(scene, state, l, "en")
        .filter((p) => p.look !== "")
        .map((p) => [p.id, p.look]),
    );
    expect(looks).toEqual({
      b1: "breaks the supposition",
      b2: "breaks the supposition",
      "option-car": "supposed",
      "option-untold": "chosen",
      "order-1": "holds tractor",
      "order-2": "empty",
      "order-3": "holds car",
    });
    const both = shownParts(scene, { chosen: "car", supposed: "car" }, l, "ru");
    expect(both.find((p) => p.id === "option-car")?.look).toBe("выбрано, предположено");
  });

  test("are told to a screen reader by their label and look", () => {
    const parts = shownParts(scene, state, l, "en");
    expect(cursorSaid(parts.find((p) => p.id === "order-1"))).toBe("Place 1, holds tractor");
    expect(cursorSaid(parts.find((p) => p.id === "order-2"))).toBe("Place 2, empty");
    expect(cursorSaid(undefined)).toBe("");
  });

  test("give their boxes by their IDs", () => {
    const boxes = partBoxes(scene, l, "en");
    expect(boxes.get("order-2")).toEqual(l.row?.places[1]?.box);
    expect(boxes.get("option-car")).toEqual(l.options[0]?.box);
  });
});

describe("the marks", () => {
  test("lie in order: breaks, the choice, the supposition, the place, the lesson, the tutor, the cursor", () => {
    const marks = panelMarks(
      scene,
      heldOf(scene, state),
      2,
      {
        step: 0,
        scene: "fork",
        position: state,
        path: [],
        fork: [],
        parts: ["b1"],
        hidden: [],
        solver: {
          shows: ["best_path"],
          asks: "parts",
          distance: 1,
          nearest: 1,
          next: [],
          best: [{ move: { order: { at: 2, thing: "car" } }, state }],
          layers: [],
        },
      },
      ["option-tractor"],
      "order-3",
    );
    expect(marks).toEqual([
      { id: "b1", kind: "break" },
      { id: "b2", kind: "break" },
      { id: "option-untold", kind: "chosen" },
      { id: "option-car", kind: "supposed" },
      { id: "order-2", kind: "picked" },
      { id: "b1", kind: "lesson" },
      { id: "order-2", kind: "hint" },
      { id: "option-tractor", kind: "highlight" },
      { id: "order-3", kind: "cursor" },
    ]);
    expect(
      panelMarks(scene, heldOf(scene, { chosen: null }), null, undefined, [], undefined),
    ).toEqual([]);
  });

  test("name the parts a move acts on as a tap makes it, a thing chosen on a fork none, a move on the balances its pans, balances or pill", () => {
    const of = tapped(scene);
    expect(of({ move: { choose: "same" } })).toEqual(["option-same"]);
    expect(of({ move: { choose: "car" } })).toEqual([]);
    expect(of({ move: { order: { at: 3, thing: "car" } } })).toEqual(["order-3"]);
    expect(of({ move: { suppose: { thing: "car" } } })).toEqual(["option-car"]);
    expect(of({ move: { off: "car", balance: 1 } })).toEqual(["b1-left", "b1-right"]);
    expect(of({ move: { swap: "car", balance: "?", by: 2 } })).toEqual(["asked", "b2"]);
    expect(of({ move: { swap: "car", balance: 1, by: 2 } })).toEqual(["b1", "b2"]);
    expect(of({ move: { share: 2, balance: 2 } })).toEqual(["b2-share"]);
    const plain = read({ ...forkInput, suppose: false });
    expect(tapped(plain)({ move: { choose: "car" } })).toEqual(["option-car"]);
  });

  test("leave the next tap unmarked where it is a choice of a thing on a fork", () => {
    const marks = panelMarks(
      scene,
      heldOf(scene, { chosen: null }),
      null,
      {
        step: 0,
        scene: "fork",
        position: { chosen: null },
        path: [],
        fork: [],
        parts: [],
        hidden: [],
        solver: {
          shows: ["best_path"],
          asks: "parts",
          distance: 1,
          nearest: 1,
          next: [],
          best: [{ move: { choose: "car" }, state: { chosen: "car" } }],
          layers: [],
        },
      },
      [],
      undefined,
    );
    expect(marks).toEqual([]);
  });

  test("stand round their part, each kind at its own distance, a pill's round at its ends", () => {
    const box = { x: 10, y: 20, width: 80, height: 36 };
    expect(markBox("option-car", box, "chosen")).toEqual({
      x: 8,
      y: 18,
      width: 84,
      height: 40,
      r: 20,
    });
    expect(markBox("order-1", box, "highlight")).toEqual({
      x: -1,
      y: 9,
      width: 102,
      height: 58,
      r: 17,
    });
    expect(markBox("b1", box, "other").r).toBe(12);
  });
});

describe("what the panel says after a tap", () => {
  test("is the place chosen, a word on no place, a place first, a shape first, a refusal, or nothing", () => {
    expect(tapSaid({ place: 2, said: "picked" }, true, "en")).toBe(
      "Place 2: tap a thing's option to put it there.",
    );
    expect(tapSaid({ place: 2, said: "word" }, true, "ru")).toBe(
      "На место ставят вещь: нажми на вещь среди вариантов.",
    );
    expect(tapSaid({ place: null, said: "place" }, true, "en")).toBe(
      "Tap a place first, then a thing's option.",
    );
    expect(tapSaid({ place: null, said: "place" }, true, "ru")).toBe(
      "Сначала нажми на место, потом на вещь среди вариантов.",
    );
    expect(tapSaid({ place: null, said: "shapeFirst" }, true, "en")).toBe(
      "Tap a shape first, then its number.",
    );
    expect(tapSaid({ place: null, said: "shapeFirst" }, true, "ru")).toBe(
      "Сначала нажми на фигуру, потом на число.",
    );
    expect(tapSaid({ place: null }, false, "en")).toBe("That tap is not allowed.");
    expect(tapSaid({ place: null }, true, "en")).toBe("");
  });
});

describe("the row", () => {
  test("draws each thing a place holds inset within its place", () => {
    const l = layout(scene, 306, "en");
    const things = rowThings(scene, heldOf(scene, state), l);
    expect(things.map((t) => t.id)).toEqual(["order-1", "order-3"]);
    const place = l.row?.places[0]?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(things[0]?.box).toEqual({
      x: place.x + place.width / 8,
      y: place.y + place.width / 8,
      width: (place.width * 3) / 4,
      height: (place.height * 3) / 4,
    });
    expect(things[0]?.shown).toEqual({ picture: "tractor", name: "tractor" });
  });
});
