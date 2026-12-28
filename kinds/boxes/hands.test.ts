// Left and right balls of a colour in a bag: a row, a box and a count of each hand's own, a pair
// wanted of any colour or of one, its keys against every handful of small bags, and what a scene
// may not say of them.
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { bag } from "./index.ts";
import { holds, type Move, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { ballName, namedBall, type Scene } from "./scene.ts";

const ball = (color: string, hand: string | null, count: number) => ({
  color,
  ...(hand === null ? {} : { hand }),
  count,
});
const pairs = (...counts: [string, number, number][]) =>
  counts.flatMap(([color, left, right]) => [
    ...(left > 0 ? [ball(color, "left", left)] : []),
    ...(right > 0 ? [ball(color, "right", right)] : []),
  ]);
const sceneWith = (balls: object[], more: object = {}) => ({
  bag: { look: "box", balls },
  moves: ["out"],
  ...more,
});
const read = (input: unknown): Scene => {
  const r = bag.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = bag.read(input);
  return r.ok ? [] : r.errors;
};
const gloves = pairs(["black", 3, 3], ["white", 2, 2]);
const any = { goal: { sure: { pair: true } } };

describe("the balls of a hand", () => {
  test("have a name of their own, which says their colour and their hand", () => {
    expect(ballName({ color: "black", hand: "left" })).toBe("black-left");
    expect(namedBall("black-left")).toEqual({ color: "black", hand: "left" });
    expect(namedBall("black")).toEqual({ color: "black" });
  });

  test("have a row and a box of their own among the parts", () => {
    const ids = parts(read(sceneWith(gloves))).map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining(["in-black-left", "in-black-right.3", "box-white-right.2"]),
    );
    expect(parts(read(sceneWith(gloves)))).toContainEqual({
      id: "in-black-left.1",
      of: "ball",
      color: "black",
      hand: "left",
      place: 1,
    });
  });

  test("are taken out by their name, and not by the colour alone", () => {
    const scene = read(sceneWith(gloves));
    const play = (state: State, out: string) =>
      bag.play(scene, state, { out } as Move, { version: 0, seed: "0" });
    expect(play({ out: {} }, "black-left")).toEqual({
      ok: true,
      state: { out: { "black-left": 1 } },
    });
    expect(play({ out: {} }, "black")).toEqual({ ok: false, reason: "no-colour" });
    expect(play({ out: { "white-left": 2 } }, "white-left")).toEqual({
      ok: false,
      reason: "none-left",
    });
  });
});

describe("a pair wanted", () => {
  test("is a left and a right one of one colour, and k of a colour counts both hands", () => {
    const table = (counts: Record<string, number>) =>
      new Map(Object.entries(counts)) as Parameters<typeof holds>[1];
    expect(holds({ pair: null }, table({ "black-left": 3, "white-right": 1 }))).toBe(false);
    expect(holds({ pair: null }, table({ "black-left": 1, "black-right": 1 }))).toBe(true);
    const black = table({ "black-left": 1, "black-right": 1 });
    expect(holds({ pair: "black" }, black)).toBe(true);
    expect(holds({ pair: "white" }, black)).toBe(false);
    expect(holds({ k: 2, of: "black" }, black)).toBe(true);
    // A ball of neither hand makes no pair.
    expect(holds({ pair: null }, table({ red: 2, "black-left": 1 }))).toBe(false);
  });

  test("is sure past every one of the more of each colour's hands, by the bag's game and by trying", () => {
    expect(proofJson(prove(bag, sceneWith(gloves, any), "0"))).toMatchObject({ key: 6 });
    for (let a = 1; a <= 3; a++) {
      for (let b = 1; b <= 3; b++) {
        for (let c = 0; c <= 2; c++) {
          const balls = pairs(["red", a, b], ["blue", c, 1]);
          const key = Math.max(a, b) + Math.max(c, 1) + 1;
          const name = `${a} ${b} ${c}`;
          expect(proofJson(prove(bag, sceneWith(balls, any), "0")), name).toMatchObject({ key });
          const unlucky = sceneWith(balls, { goal: { unlucky: { pair: true } } });
          expect(proofJson(prove(bag, unlucky, "0")), name).toMatchObject({ key: key - 1 });
        }
      }
    }
  });

  test("of one colour waits for every ball of the others, and never comes of one hand alone", () => {
    const red = { goal: { sure: { pair: "red" } } };
    const balls = pairs(["red", 2, 1], ["blue", 2, 1]);
    expect(proofJson(prove(bag, sceneWith(balls, red), "0"))).toMatchObject({ key: 6 });
    expect(
      proofJson(prove(bag, sceneWith(pairs(["red", 2, 0], ["blue", 1, 1]), red), "0")),
    ).toMatchObject({ key: "unreachable" });
  });
});

test("a colour with a left and a right row is wanted once where each colour is", () => {
  const scene = read(
    sceneWith(pairs(["black", 1, 1], ["white", 0, 1]), { goal: { sure: { each: true } } }),
  );
  expect(scene.goal).toMatchObject({
    want: {
      all: [
        { k: 1, of: "black" },
        { k: 1, of: "white" },
      ],
    },
  });
});

test("a scene is refused with a path for each error", () => {
  expect(errorsOf(sceneWith([ball("red", "up", 1)]))).toEqual([
    { path: "/bag/balls/0/hand", message: "one of left, right" },
  ]);
  expect(errorsOf(sceneWith([ball("red", "left", 1), ball("red", "left", 2)]))).toEqual([
    { path: "/bag/balls/1/color", message: "a colour no other balls have" },
  ]);
  expect(errorsOf(sceneWith(gloves, { goal: { sure: { pair: "red" } } }))).toEqual([
    { path: "/goal/sure/pair", message: "a colour of the bag" },
  ]);
  expect(errorsOf(sceneWith(gloves, { goal: { sure: { pair: 2 } } }))).toEqual([
    { path: "/goal/sure/pair", message: "true, or a colour of the bag" },
  ]);
  expect(errorsOf(sceneWith(gloves, { goal: { sure: { pair: true, k: 2 } } }))).toEqual([
    { path: "/goal/sure", message: "each, all or pair alone, or k with an optional of" },
  ]);
});
