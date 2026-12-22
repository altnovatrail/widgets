// What a touch means on a queue that changes: a name chosen, then the one just in front for a pass,
// the button for leaving, the first empty place behind the queue and then a name of the box for a
// joining; and what the drawing shows of the queue a state keeps. Each move made is one the rules
// take or refuse with their code.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { changeMove, chosenName, joinPlace, nameOn } from "./change.ts";
import { enterDoes, keyTap, tapItem } from "./gesture.ts";
import { type Picture, picture, placeLabel } from "./picture.ts";

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

// The bus before the queue, Ama, Bo and Cy in it, one empty place behind; Dee and Eve waiting in
// the row of options beside a card, as the vector of every change has them.
const bus = (operations: Record<string, unknown> = { change: {} }) =>
  scene({
    line: {
      places: 5,
      things: {
        bus: { picture: "bus" },
        ama: { picture: "girl", name: "Ama" },
        bo: { picture: "boy", name: "Bo" },
        cy: { picture: "boy", name: "Cy" },
        dee: { picture: "girl", name: "Dee" },
        eve: { picture: "girl", name: "Eve" },
        n2: { card: 2 },
      },
      holds: ["bus", "ama", "bo", "cy", null],
      box: ["dee", "eve", "n2"],
    },
    operations,
  });

const played = (s: Scene, state: State, move: Move) => {
  const taken = line.play(s, state, move, { version: 0, seed: "0" });
  return taken.ok ? taken.state : taken.reason;
};

// The index of a thing of the box among the keys' items, past the places.
const inBox = (shown: Picture, thing: string) => shown.line.places + shown.box.indexOf(thing);

describe("the queue a state keeps", () => {
  test("stands on the places from the front, the rest empty, and its labels say it", () => {
    const s = bus();
    const shown = picture(s, { posts: [], queue: ["cy", "ama"] });
    expect(shown.queue).toEqual({
      front: 1,
      names: ["cy", "ama"],
      room: 4,
      forms: ["leaves", "joins", "passes"],
    });
    expect(shown.held).toEqual(["bus", "cy", "ama", null, null]);
    expect(placeLabel(shown, 2, "en")).toBe("Place 2: Ama");
    expect(nameOn(shown, 1)).toBe("cy");
    expect(nameOn(shown, 0)).toBeUndefined();
    expect(nameOn(shown, 3)).toBeUndefined();
    expect(joinPlace(shown)).toBe(3);
    expect(chosenName(shown, 2)).toBe("ama");
    expect(chosenName(shown, undefined)).toBeUndefined();
  });

  test("is the scene's at its start, and full with no place to join on", () => {
    const s = bus();
    const shown = picture(s, line.start(s));
    expect(shown.held).toEqual(["bus", "ama", "bo", "cy", null]);
    const full = picture(s, { posts: [], queue: ["ama", "bo", "cy", "dee"] });
    expect(joinPlace(full)).toBeUndefined();
  });

  test("is none on a scene that plays no change, whose row is as the scene lays it", () => {
    const shown = picture(bus({ choose: {} }), { posts: [], chosen: null });
    expect(shown.queue).toBeNull();
    expect(shown.held).toEqual(["bus", "ama", "bo", "cy", null]);
    expect(nameOn(shown, 2)).toBeUndefined();
    expect(joinPlace(shown)).toBeUndefined();
  });

  test("shows a thing a fill put on a place the queue leaves empty", () => {
    const s = bus({ change: {}, fill: {} });
    const shown = picture(s, { posts: [], queue: ["ama", "bo", "cy"], filled: { "4": "eve" } });
    expect(shown.held).toEqual(["bus", "ama", "bo", "cy", "eve"]);
    const joined = picture(s, {
      posts: [],
      queue: ["ama", "bo", "cy", "dee"],
      filled: { "4": "eve" },
    });
    expect(joined.held?.[4]).toBe("dee");
  });
});

describe("a tap on a queue that changes", () => {
  const s = bus();
  const start = line.start(s);
  const shown = picture(s, start);

  test("chooses a name, and then the one just in front of it passes", () => {
    expect(tapItem(shown, 3, undefined)).toEqual({ picked: 3 });
    const passes = tapItem(shown, 2, 3);
    expect(passes).toEqual({ move: changeMove("passes", "cy"), picked: null });
    expect(played(s, start, passes.move as Move)).toMatchObject({ queue: ["ama", "cy", "bo"] });
  });

  test("lets the name go by a tap on it again, or on a place of no change", () => {
    expect(tapItem(shown, 2, 2)).toEqual({ picked: null });
    // The bus stands before Ama, not before Bo: a tap there lets Bo go.
    expect(tapItem(shown, 0, 2)).toEqual({ picked: null });
    expect(tapItem(shown, 0, undefined)).toEqual({});
  });

  test("chooses another name in the stead of the one chosen", () => {
    expect(tapItem(shown, 3, 1)).toEqual({ picked: 3 });
    expect(tapItem(shown, 1, 3)).toEqual({ picked: 1 });
  });

  test("makes the first pass what stands before the queue, which the rules refuse", () => {
    const passes = tapItem(shown, 0, 1);
    expect(passes).toEqual({ move: changeMove("passes", "ama"), picked: null });
    expect(played(s, start, passes.move as Move)).toBe("first");
  });

  test("joins a name of the box on the first empty place behind the queue", () => {
    expect(tapItem(shown, 4, undefined)).toEqual({ picked: 4 });
    const joins = tapItem(shown, inBox(shown, "dee"), 4);
    expect(joins).toEqual({ move: changeMove("joins", "dee"), picked: null });
    expect(played(s, start, joins.move as Move)).toMatchObject({
      queue: ["ama", "bo", "cy", "dee"],
    });
    // A card joining is made, and refused by the rules as no name.
    const card = tapItem(shown, inBox(shown, "n2"), 4);
    expect(played(s, start, card.move as Move)).toBe("not-a-name");
    // Behind the first empty place, nothing is chosen.
    const shorter = picture(s, { posts: [], queue: ["ama"] });
    expect(tapItem(shorter, 3, undefined)).toEqual({});
    expect(tapItem(shorter, 2, undefined)).toEqual({ picked: 2 });
  });

  test("on the box with no place to join chosen, says to tap a place first, or chooses", () => {
    expect(tapItem(shown, inBox(shown, "dee"), undefined)).toEqual({ pickFirst: true });
    // A name chosen is let go.
    expect(tapItem(shown, inBox(shown, "dee"), 2)).toEqual({ pickFirst: true, picked: null });
    // On a full queue the thing joins, and the rules say why it cannot.
    const queue = ["ama", "bo", "cy", "dee"];
    const full = picture(s, { posts: [], queue });
    const joins = tapItem(full, inBox(full, "eve"), 1);
    expect(joins).toEqual({ move: changeMove("joins", "eve"), picked: null });
    expect(played(s, { posts: [], queue }, joins.move as Move)).toBe("full");
    const task = bus({ choose: {}, change: {} });
    const answer = picture(task, line.start(task));
    expect(tapItem(answer, inBox(answer, "eve"), 3)).toEqual({
      move: { choose: "eve" },
      picked: null,
    });
  });

  test("takes the taps of a fill too where the scene allows both, which its handle plays", () => {
    const both = bus({ change: {}, fill: {} });
    const laid = picture(both, line.start(both));
    expect(tapItem(laid, 4, undefined)).toEqual({ picked: 4 });
    expect(tapItem(laid, inBox(laid, "eve"), 4)).toEqual({
      move: changeMove("joins", "eve"),
      picked: null,
    });
  });

  test("is the same by Enter, Shift too", () => {
    expect(keyTap(shown, 3, false, undefined)).toEqual({ picked: 3 });
    expect(keyTap(shown, 2, true, 3)).toEqual({ move: changeMove("passes", "cy"), picked: null });
    // Enter is a change's on a place, though the scene lets the jumper jump too.
    const both = bus({ change: {}, jump: { from: 0, step: 1 } });
    const laid = picture(both, line.start(both));
    expect(enterDoes(laid)).toBeUndefined();
    expect(keyTap(laid, 1, false, undefined)).toEqual({ picked: 1 });
  });

  test("leaves by the button's move", () => {
    expect(played(s, start, changeMove("leaves", "bo"))).toMatchObject({ queue: ["ama", "cy"] });
  });
});
