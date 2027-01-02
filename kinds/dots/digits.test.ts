import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  countedSticks,
  type Digits,
  digitPlaces,
  given,
  layStick,
  maxSymbols,
  moveStick,
  oneMoves,
  placePart,
  readsAs,
  readTarget,
  readText,
  sameLayout,
  sumHolds,
  sumPattern,
  symbolPattern,
  symbolPlacePattern,
  textAt,
  textPattern,
  towards,
} from "./digits.ts";
import { dots } from "./index.ts";
import {
  chosenOf,
  layoutAt,
  type Move,
  movesOf,
  type Scene,
  type State,
  symbolsAt,
} from "./kind.ts";
import { boxPart } from "./scene.ts";
import { dotsSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = dots.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = dots.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = dots.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = dots.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const text = (value: string): Digits => {
  const errors: SceneError[] = [];
  const digits = readText(value, "/text", errors);
  if (digits === undefined) throw new Error(JSON.stringify(errors));
  return digits;
};

const move = (from: string, to: string): Move => ({ move: { from, to } });
const sums = (...texts: string[]) => texts.map((sum, i) => ({ id: `s${i + 1}`, sum }));
const moveOne = { "move-one": {} };

// The fork of the lesson on matchstick shapes, its two parts.
const fork = { text: "2", operations: { lay: {}, move: {} }, goal: { reach: { text: "3" } } };
const forkFive = { text: "3", operations: { move: {} }, goal: { reach: { text: "5" } } };

// The task zero-new-digit, and the task sum-answer-fix with its options as sums.
const zero = {
  text: "0",
  box: [8, 5, 0, 7, 6],
  operations: { move: {}, choose: {} },
  goal: moveOne,
};
const sum = {
  text: "4+5=6",
  box: sums("1+5=6", "4+5=9", "4+2=6", "3+3=6", "4+5=8"),
  operations: { move: {}, choose: {} },
  goal: moveOne,
};

describe("a text", () => {
  test("is a number, numbers joined by + and -, or two such sides of one =", () => {
    for (const value of ["0", "7", "19", "20", "5+3", "5-3", "4+5=6", "12+8=20", "9=4+5"]) {
      expect(new RegExp(textPattern).test(value), value).toBe(true);
    }
    for (const value of ["", "05", "+5", "5+", "5+=3", "5=3=2", "5 + 3", "5−3", "a", "5*3"]) {
      expect(new RegExp(textPattern).test(value), value).toBe(false);
    }
    expect(new RegExp(sumPattern).test("4+5=9")).toBe(true);
    expect(new RegExp(sumPattern).test("4+5")).toBe(false);
  });

  test("is read into its symbols, each of a number or a sign", () => {
    expect(text("19").symbols).toEqual([
      { id: "s1", char: "1", places: digitPlaces, number: 0 },
      { id: "s2", char: "9", places: digitPlaces, number: 0 },
    ]);
    expect(text("4+15=9").symbols.map(({ id, char, number }) => [id, char, number])).toEqual([
      ["s1", "4", 0],
      ["s2", "+", null],
      ["s3", "1", 1],
      ["s4", "5", 1],
      ["s5", "=", null],
      ["s6", "9", 2],
    ]);
    expect(text("5-3=2").symbols.map((symbol) => symbol.places.length)).toEqual([7, 1, 7, 2, 7]);
    expect(placePart(text("5").symbols[0] as Digits["symbols"][number], "top")).toBe("s1:top");
  });

  test("names each of its symbols by a pattern of one digit", () => {
    // The patterns of a symbol and of its place hold the greatest index as one character of a class.
    expect(maxSymbols).toBeLessThan(10);
    const longest = text("1".repeat(maxSymbols));
    for (const symbol of longest.symbols) {
      expect(symbol.id).toMatch(new RegExp(symbolPattern));
      expect(placePart(symbol, "top")).toMatch(new RegExp(symbolPlacePattern));
    }
    expect(`s${maxSymbols + 1}`).not.toMatch(new RegExp(symbolPattern));
  });

  test("is refused where it is none, at its place", () => {
    const message = `a text of 1 to ${maxSymbols} symbols: a number, or numbers joined by + and - with at most one =, as "5+3=7"`;
    for (const value of [5, null, "", "05", "5+=3", "123456789"]) {
      const errors: SceneError[] = [];
      expect(readText(value, "/text", errors)).toBeUndefined();
      expect(errors).toEqual([{ path: "/text", message }]);
    }
    expect(text("12+8=20").symbols).toHaveLength(7);
  });
});

describe("the digits", () => {
  test("are laid as a digital clock draws them", () => {
    const counts = [6, 2, 5, 5, 4, 5, 6, 3, 7, 6];
    counts.forEach((count, digit) => {
      const digits = text(String(digit));
      expect(given(digits)[0], String(digit)).toHaveLength(count);
      expect(textAt(digits, given(digits))).toBe(String(digit));
    });
    // A 1 is the two right sticks, a 6 has its top, a 7 three sticks and a 9 its bottom.
    expect(given(text("1"))).toEqual([["lower-right", "upper-right"]]);
    expect(given(text("6"))[0]).toContain("top");
    expect(given(text("7"))).toEqual([["lower-right", "top", "upper-right"]]);
    expect(given(text("9"))[0]).toContain("bottom");
  });

  test("are ten of the sets of a digit's places, and any other set is no digit", () => {
    const [symbol] = text("8").symbols as [Digits["symbols"][number]];
    const read: string[] = [];
    for (let set = 0; set < 2 ** digitPlaces.length; set++) {
      const held = digitPlaces.filter((_, i) => Math.floor(set / 2 ** i) % 2 === 1);
      const digit = readsAs(symbol, held);
      if (digit !== null) read.push(digit);
    }
    expect(read.sort()).toEqual(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    expect(readsAs(symbol, [])).toBeNull();
  });

  test("stand beside signs: a plus less its upright stick is a minus", () => {
    const [, plus, , equals] = text("1+1=2").symbols as Digits["symbols"][number][];
    const [, minus] = text("3-1").symbols as Digits["symbols"][number][];
    expect(readsAs(plus as Digits["symbols"][number], ["across", "upright"])).toBe("+");
    expect(readsAs(plus as Digits["symbols"][number], ["across"])).toBe("-");
    expect(readsAs(plus as Digits["symbols"][number], ["upright"])).toBeNull();
    expect(readsAs(equals as Digits["symbols"][number], ["lower", "upper"])).toBe("=");
    expect(readsAs(equals as Digits["symbols"][number], ["upper"])).toBeNull();
    expect(readsAs(minus as Digits["symbols"][number], ["across"])).toBe("-");
    expect(readsAs(minus as Digits["symbols"][number], [])).toBeNull();
  });

  test("read as a text, and as none where a number of several digits begins with 0", () => {
    const digits = text("10");
    expect(textAt(digits, given(digits))).toBe("10");
    expect(textAt(digits, [...given(digits)].reverse())).toBeNull();
    expect(textAt(digits, [["upper-right"], given(digits)[1] as string[]])).toBeNull();
    expect(sameLayout(given(digits), given(text("10")))).toBe(true);
    expect(sameLayout(given(digits), given(text("16")))).toBe(false);
  });

  test("are counted by their sticks, each symbol's in the order a child counts them", () => {
    expect(countedSticks(text("1+7"))).toEqual([
      ["s1:upper-right", "s1:lower-right"],
      ["s2:across", "s2:upright"],
      ["s3:top", "s3:upper-right", "s3:lower-right"],
    ]);
  });
});

describe("the moves of a text", () => {
  const digits = text("10+2");
  const start = given(digits);

  test("lay a stick on a place with none", () => {
    expect(layStick(digits, start, "s1:top")).toEqual({
      ok: true,
      layout: [["lower-right", "top", "upper-right"], ...start.slice(1)],
    });
    expect(layStick(digits, start, "s1:upper-right")).toEqual({ ok: false, reason: "taken" });
    for (const place of ["s3:top", "s5:top", "s1", "top", "2.0-3.0", 1, null]) {
      expect(layStick(digits, start, place), String(place)).toEqual({
        ok: false,
        reason: "no-place",
      });
    }
    expect(new RegExp(symbolPlacePattern).test("s8:lower")).toBe(true);
    expect(new RegExp(symbolPlacePattern).test("s9:top")).toBe(false);
  });

  test("lift a stick and put it on a place with none of its number", () => {
    const moved = moveStick(digits, start, "s2:top", "s1:top");
    expect(moved.ok && moved.layout.slice(0, 2)).toEqual([
      ["lower-right", "top", "upper-right"],
      ["bottom", "lower-left", "lower-right", "upper-left", "upper-right"],
    ]);
    expect(moveStick(digits, start, "s2:top", "s2:middle")).toMatchObject({ ok: true });
    const reasons: readonly (readonly [unknown, unknown, string])[] = [
      ["s1:top", "s1:middle", "no-stick"],
      ["s5:top", "s1:middle", "no-stick"],
      [1, "s1:middle", "no-stick"],
      ["s2:top", "s2:across", "no-place"],
      ["s2:top", null, "no-place"],
      ["s2:top", "s4:middle", "other-number"],
      ["s2:top", "s3:upright", "other-number"],
      ["s3:upright", "s2:middle", "other-number"],
      ["s3:upright", "s3:across", "other-number"],
      ["s2:top", "s2:bottom", "taken"],
      ["s2:top", "s2:top", "taken"],
    ];
    for (const [from, to, reason] of reasons) {
      expect(moveStick(digits, start, from, to), `${from} ${to}`).toEqual({ ok: false, reason });
    }
  });

  test("are played by the kind, each counted", () => {
    const scene = read(fork);
    const start = dots.start(scene);
    expect(start).toEqual({
      symbols: { s1: ["bottom", "lower-left", "middle", "top", "upper-right"] },
      moves: 0,
    });
    const three = play(scene, start, move("s1:lower-left", "s1:lower-right"));
    expect(three).toEqual({
      symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] },
      moves: 1,
    });
    expect(symbolsAt(scene, three)).toEqual([
      { id: "s1", held: ["bottom", "lower-right", "middle", "top", "upper-right"], reads: "3" },
    ]);
    const gone = play(scene, start, move("s1:middle", "s1:lower-right"));
    expect(symbolsAt(scene, gone)[0]?.reads).toBeNull();
    const more = play(scene, start, { lay: "s1:lower-right" });
    expect(more).toMatchObject({ moves: 1 });
    expect(symbolsAt(scene, more)[0]).toMatchObject({ reads: null });
    expect(play(scene, more, move("s1:lower-left", "s1:upper-left"))).toMatchObject({ moves: 2 });
    // A count from outside at the greatest number a state holds stays there.
    const most = { ...start, moves: Number.MAX_SAFE_INTEGER };
    expect(play(scene, most, { lay: "s1:lower-right" })).toMatchObject({
      moves: Number.MAX_SAFE_INTEGER,
    });
  });

  test("are refused with the kind's codes", () => {
    const scene = read(fork);
    const start = dots.start(scene);
    expect(refusal(scene, start, move("s1:upper-left", "s1:lower-right"))).toBe("no-stick");
    expect(refusal(scene, start, move("s1:top", "s2:top"))).toBe("no-place");
    expect(refusal(scene, start, move("s1:top", "s1:bottom"))).toBe("taken");
    expect(refusal(scene, start, { lay: "s1:top" })).toBe("taken");
    expect(refusal(scene, start, { lay: "s2:top" })).toBe("no-place");
    for (const value of [null, "s1:top", ["s1:top", "s1:middle"], { from: "s1:top" }, {}]) {
      expect(refusal(scene, start, { move: value })).toBe("not-a-move");
    }
    expect(refusal(scene, start, { move: { from: "s1:top", to: "s1:upper-left", by: 1 } })).toBe(
      "not-a-move",
    );
    expect(refusal(scene, start, { choose: 3 })).toBe("op-not-in-scene");
    const still = read({ text: "2", box: [1, 2], operations: { choose: {} } });
    expect(refusal(still, dots.start(still), move("s1:top", "s1:upper-left"))).toBe(
      "op-not-in-scene",
    );
    expect(refusal(still, dots.start(still), { lay: "s1:upper-left" })).toBe("op-not-in-scene");
    expect(dots.start(still)).toEqual({ chosen: null });
  });

  test("read a state from outside the kind", () => {
    const scene = read(fork);
    const start = given(text("2"));
    expect(layoutAt(scene, {})).toEqual(start);
    expect(layoutAt(scene, { symbols: 1 } as unknown as State)).toEqual(start);
    expect(layoutAt(scene, { symbols: { s2: ["top"] } })).toEqual(start);
    expect(layoutAt(scene, { symbols: { s1: "top" } } as unknown as State)).toEqual(start);
    expect(
      layoutAt(scene, { symbols: { s1: ["top", "across", "top", "middle", 1] } } as never),
    ).toEqual([["middle", "top"]]);
    expect(layoutAt(scene, { symbols: { s1: [] } })).toEqual([[]]);
    expect(movesOf(scene, { moves: 2 })).toBe(2);
    for (const moves of [-1, 1.5, "1", null, 2 ** 53]) {
      expect(movesOf(scene, { moves } as unknown as State)).toBe(0);
    }
    // A scene that moves and lays no stick holds its text as given, whatever a state says.
    const still = read({ text: "2", box: [1, 2], operations: { choose: {} } });
    expect(layoutAt(still, { symbols: { s1: [] }, moves: 3 })).toEqual(start);
    expect(movesOf(still, { moves: 3 })).toBe(0);
    // And a scene of no text has no symbol.
    const drawing = read({ paper: { across: 1, down: 1 } });
    expect(layoutAt(drawing, { symbols: { s1: [] } })).toEqual([]);
    expect(symbolsAt(drawing, {})).toEqual([]);
  });
});

describe("one stick moved", () => {
  const texts = (value: string, within = true) => [
    ...new Set(
      oneMoves(text(value))
        .filter((one) => one.within || !within)
        .map((one) => one.text),
    ),
  ];

  test("makes every text a stick put on an empty place reads as", () => {
    expect(texts("5")).toEqual(["3"]);
    expect(texts("0").sort()).toEqual(["6", "9"]);
    expect(texts("3").sort()).toEqual(["2", "5"]);
    expect(texts("8")).toEqual([]);
    expect(texts("13").sort()).toEqual(["12", "15"]);
    // A stick of the 9 put on the top of the 1 is a move within the number 19.
    expect(texts("19").sort()).toEqual(["10", "16", "73", "75"]);
    expect(oneMoves(text("0"))).toEqual([
      { from: "s1:upper-right", to: "s1:middle", text: "6", within: true },
      { from: "s1:lower-left", to: "s1:middle", text: "9", within: true },
    ]);
  });

  test("is tried between numbers and from a sign too, and told apart", () => {
    expect(oneMoves(text("0+3=8")).filter((one) => sumHolds(one.text))).toEqual([
      { from: "s5:lower-left", to: "s3:upper-left", text: "0+9=9", within: false },
    ]);
    // The upright stick of the plus put on the top of the 1: 7 - 1 = 6.
    expect(oneMoves(text("1+1=6")).filter((one) => sumHolds(one.text))).toEqual([
      { from: "s2:upright", to: "s1:top", text: "7-1=6", within: false },
    ]);
    expect(texts("4+5=6").filter(sumHolds)).toEqual(["4+5=9"]);
    expect(texts("2+5=8").filter(sumHolds)).toEqual(["3+5=8"]);
  });

  test("makes a sum that is true where both its sides come to one number", () => {
    for (const value of ["4+5=9", "9=4+5", "7-1=6", "10-2-3=5", "12+8=20", "3=3", "2+3=6-1"]) {
      expect(sumHolds(value), value).toBe(true);
    }
    for (const value of ["4+5=6", "4+5", "9", "1-2=1"]) {
      expect(sumHolds(value), value).toBe(false);
    }
  });

  test("gives the key, the part of the box it makes, with the move as its witness", () => {
    expect(proofJson(prove(dots, zero, "0"))).toEqual({
      key: [boxPart(6)],
      asks: "parts",
      witness: { move: { from: "s1:upper-right", to: "s1:middle" }, text: "6" },
    });
    expect(proofJson(prove(dots, sum, "0"))).toEqual({
      key: ["box-s2"],
      asks: "parts",
      witness: { move: { from: "s5:lower-left", to: "s5:upper-right" }, text: "4+5=9" },
    });
    expect(read(zero).made?.thing).toBe(6);
    expect(read(sum).made?.thing).toBe("s2");
    // The key stands whatever the scene plays.
    const { operations: _, ...bare } = zero;
    expect(proofJson(prove(dots, bare, "0"))).toMatchObject({ key: ["box-6"] });
  });

  test("is met by the thing chosen, whatever stick is moved", () => {
    const scene = read(zero);
    const start = dots.start(scene);
    const six = play(scene, start, move("s1:upper-right", "s1:middle"));
    expect(symbolsAt(scene, six)[0]?.reads).toBe("6");
    expect(dots.meets(scene, six)).toBe(false);
    expect(dots.meets(scene, play(scene, six, { choose: 6 }))).toBe(true);
    expect(dots.meets(scene, play(scene, start, { choose: 6 }))).toBe(true);
    expect(dots.meets(scene, play(scene, start, { choose: 8 }))).toBe(false);
    expect(refusal(scene, start, { choose: 9 })).toBe("not-in-box");
    const fix = read(sum);
    const chosen = play(fix, dots.start(fix), { choose: "s2" });
    expect(chosen).toMatchObject({ chosen: "s2", moves: 0 });
    expect(dots.meets(fix, chosen)).toBe(true);
    expect(play(fix, chosen, { choose: "s2" })).toMatchObject({ chosen: null });
    expect(dots.meets(fix, play(fix, chosen, { choose: "s5" }))).toBe(false);
    expect(refusal(fix, chosen, { choose: "s6" })).toBe("not-in-box");
    expect(refusal(fix, chosen, { choose: 9 })).toBe("not-in-box");
    expect(chosenOf(fix, { chosen: "s9" })).toBeNull();
    expect(chosenOf(fix, { chosen: "s5" })).toBe("s5");
  });

  test("is not tried by the solver: the graph holds the choice alone", () => {
    for (const scene of [zero, sum]) {
      const graph = stateGraph(dots, scene, "0");
      expect(graph.ok && graph.graph.nodes.length).toBe(6);
      expect(graph.ok && graph.graph.nodes.filter((node) => node.goal)).toHaveLength(1);
    }
    const scene = read(zero);
    expect(dots.moves(scene, dots.start(scene))).toEqual(zero.box.map((choose) => ({ choose })));
    const fix = read(sum);
    expect(dots.moves(fix, dots.start(fix))).toEqual(sum.box.map(({ id }) => ({ choose: id })));
  });

  test("refuses a box that holds no thing made, or two", () => {
    expect(errorsOf({ ...zero, box: [5, 8] })).toEqual([
      { path: "/box", message: "a box that holds what one stick moved makes" },
    ]);
    expect(errorsOf({ ...zero, box: [6, 9] })).toEqual([
      { path: "/box", message: "a box that holds one thing a stick moved makes: it makes 6 and 9" },
    ]);
    // A sum that one stick moved makes and that is not true is no thing made.
    expect(errorsOf({ ...sum, text: "4+5=9", box: sums("4+5=6", "4+5=8") })).toEqual([
      { path: "/box", message: "a box that holds what one stick moved makes" },
    ]);
  });

  test("refuses a key only a stick carried to another number makes", () => {
    const message = (made: string) =>
      `a thing a stick moved within one number makes: only a stick carried to another number makes ${made}`;
    expect(errorsOf({ ...sum, text: "0+3=8", box: sums("0+9=9", "0+3=3") })).toEqual([
      { path: "/goal/move-one", message: message("0+9=9") },
    ]);
    expect(errorsOf({ ...sum, text: "1+1=6", box: sums("7-1=6", "1+1=2") })).toEqual([
      { path: "/goal/move-one", message: message("7-1=6") },
    ]);
  });

  test("refuses a text that is neither digits alone nor a sum, no box, and numbers beside a sum", () => {
    expect(errorsOf({ text: "4+5", box: [8, 9], goal: moveOne })).toEqual([
      {
        path: "/goal/move-one",
        message:
          "a text of digits alone, or a sum with its =: one stick moved makes one of the two",
      },
    ]);
    expect(errorsOf({ text: "5", goal: moveOne })).toEqual([
      {
        path: "/goal/move-one",
        message: "the scene's box, a thing of which one stick moved makes",
      },
    ]);
    expect(errorsOf({ ...sum, box: [8, 9] })).toEqual([
      { path: "/box", message: 'sums, each {"id", "sum"}: one stick moved makes a sum' },
    ]);
    expect(errorsOf({ ...zero, goal: { "move-one": { by: 1 } } })).toEqual([
      { path: "/goal/move-one/by", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...zero, goal: { "move-one": null } })).toEqual([
      { path: "/goal/move-one", message: "an object" },
    ]);
  });
});

describe("the tasks of digits", () => {
  // Each task's key as its answer slot writes it in the module.
  const tasks: readonly (readonly [string, string])[] = [
    ["matchsticks-five-to-new-digit", "3"],
    ["matchsticks-nineteen-new-number", "10"],
    ["matchsticks-thirteen-new-number", "15"],
    ["matchsticks-zero-new-digit", "6"],
    ["matchsticks-sum-answer-fix", "4 + 5 = 9"],
    ["matchsticks-two-plus-five-fix", "3 + 5 = 8"],
    ["matchsticks-shirt-number", "9"],
    ["matchsticks-twenty-count", "11"],
  ];

  test.each(tasks)("%s proves the key of its task, %s", (name, key) => {
    const file = new URL(`./vectors/${name}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    const scene = read(vector.scene);
    const proof = proofJson(prove(dots, vector.scene, "0")) as { key: Json };
    if (typeof proof.key === "number") {
      expect(String(proof.key)).toBe(key);
      return;
    }
    // The key is a part of the box: the thing it holds is the task's key, a sum's spaces left out.
    const things = [
      ...scene.box.map((number) => [boxPart(number), String(number)]),
      ...scene.sums.map(({ id, sum: made }) => [boxPart(id), made]),
    ];
    expect(proof.key).toHaveLength(1);
    const made = things.find(([part]) => part === (proof.key as string[])[0]);
    expect(made?.[1]).toBe(key.replaceAll(" ", ""));
  });
});

describe("a text to reach", () => {
  test("is another text of the scene's symbols", () => {
    const digits = text("4+5=6");
    const errors: SceneError[] = [];
    expect(readTarget(digits, "4+5=9", "/goal/reach/text", errors)).toEqual(given(text("4+5=9")));
    expect(errors).toEqual([]);
    const message =
      "another text of the scene's symbols: a digit for each digit and each sign as it is, which no move changes";
    for (const target of ["4+5=6", "4-5=9", "45=19", "4+5=19", "9"]) {
      const refused: SceneError[] = [];
      expect(readTarget(digits, target, "/goal/reach/text", refused), target).toBeUndefined();
      expect(refused).toEqual([{ path: "/goal/reach/text", message }]);
    }
    expect(errorsOf({ ...forkFive, goal: { reach: { text: "3" } } })).toEqual([
      { path: "/goal/reach/text", message },
    ]);
    expect(errorsOf({ ...forkFive, goal: { reach: { text: "x" } } })[0]?.path).toBe(
      "/goal/reach/text",
    );
    expect(errorsOf({ ...forkFive, goal: { reach: {} } })).toEqual([
      { path: "/goal/reach", message: 'the member "text" is missing' },
    ]);
  });

  test("is reached in the fewest moves, which the search finds: the fork of the lesson", () => {
    expect(proofJson(prove(dots, fork, "0"))).toEqual({
      key: 1,
      witness: { path: [move("s1:lower-left", "s1:lower-right")] },
      ends: [
        { symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] }, moves: 1 },
      ],
    });
    // The state the lesson's step compares, as its brief gives it.
    expect(proofJson(prove(dots, forkFive, "0"))).toEqual({
      key: 1,
      witness: { path: [move("s1:upper-right", "s1:upper-left")] },
      ends: [
        { symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-left"] }, moves: 1 },
      ],
    });
  });

  test("is met where the sticks read as it, however many were moved", () => {
    const scene = read(forkFive);
    const start = dots.start(scene);
    expect(dots.meets(scene, start)).toBe(false);
    const two = play(scene, start, move("s1:lower-right", "s1:lower-left"));
    expect(symbolsAt(scene, two)[0]?.reads).toBe("2");
    expect(dots.meets(scene, two)).toBe(false);
    const roundabout = play(
      scene,
      start,
      move("s1:upper-right", "s1:lower-left"),
      move("s1:lower-left", "s1:upper-left"),
    );
    expect(roundabout).toMatchObject({ moves: 2 });
    expect(dots.meets(scene, roundabout)).toBe(true);
    // A state reached by a longer way than the fewest is outside the scene's graph.
    const graph = stateGraph(dots, forkFive, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2);
    expect(graph.ok && graph.graph.at(roundabout)).toBeUndefined();
  });

  test("has the solver move a stick nearer alone, and lay one where a number holds too few", () => {
    const one = text("1");
    const both = { move: true, lay: true };
    expect(towards(one, given(one), given(text("2")), both)).toEqual([
      move("s1:lower-right", "s1:top"),
      move("s1:lower-right", "s1:middle"),
      move("s1:lower-right", "s1:lower-left"),
      move("s1:lower-right", "s1:bottom"),
      { lay: "s1:top" },
      { lay: "s1:middle" },
      { lay: "s1:lower-left" },
      { lay: "s1:bottom" },
    ]);
    expect(towards(one, given(one), given(text("2")), { move: true, lay: false })).toHaveLength(4);
    expect(towards(one, given(one), given(text("2")), { move: false, lay: true })).toHaveLength(4);
    // A 3 holds as many sticks as a 5: no stick is laid, and one move is listed.
    const three = text("3");
    expect(towards(three, given(three), given(text("5")), both)).toEqual([
      move("s1:upper-right", "s1:upper-left"),
    ]);
    expect(towards(three, given(text("5")), given(text("5")), both)).toEqual([]);
    // A stick moves within its number: of two digits apart, each has its own.
    const pair = text("2+5");
    expect(towards(pair, given(pair), given(text("3+3")), both)).toEqual([
      move("s1:lower-left", "s1:lower-right"),
      move("s3:upper-left", "s3:upper-right"),
    ]);
    // A sign that a state from outside holds with a stick gone is laid anew.
    expect(
      towards(
        pair,
        [given(pair)[0] as string[], ["across"], given(pair)[2] as string[]],
        given(pair),
        both,
      ),
    ).toEqual([{ lay: "s2:upright" }]);
  });

  test("is reached by sticks laid and moved together, or is unreachable", () => {
    const grow = { text: "1", operations: { lay: {}, move: {} }, goal: { reach: { text: "2" } } };
    expect(proofJson(prove(dots, grow, "0"))).toMatchObject({
      key: 4,
      witness: {
        path: [
          move("s1:lower-right", "s1:top"),
          { lay: "s1:middle" },
          { lay: "s1:lower-left" },
          { lay: "s1:bottom" },
        ],
      },
    });
    const laid = { ...grow, operations: { lay: {} }, goal: { reach: { text: "7" } } };
    expect(proofJson(prove(dots, laid, "0"))).toMatchObject({ key: 1 });
    const moved = { ...grow, operations: { move: {} } };
    expect(proofJson(prove(dots, moved, "0"))).toMatchObject({ key: "unreachable" });
    // With no stick to move or lay the scene is refused, not proved out of reach.
    expect(proofJson(prove(dots, { ...grow, operations: {} }, "0"))).toMatchObject({
      undecided: "invalid",
    });
  });

  test("keeps within the kind's limits a number whose four sticks move, and not two such", () => {
    const swap = { text: "25", operations: { move: {} }, goal: { reach: { text: "52" } } };
    const graph = stateGraph(dots, swap, "0");
    // A state for each set of the four sticks moved onto as many of the four places.
    expect(graph.ok && graph.graph.nodes.length).toBe(70);
    expect(graph.ok && graph.graph.work).toBeLessThan(dots.workLimit / 20);
    expect(proofJson(prove(dots, swap, "0"))).toMatchObject({ key: 4 });
    // A sum each number of which is laid anew: the fork of a lesson changes one digit.
    const sum = { ...swap, text: "2+5=7", goal: { reach: { text: "5+2=1" } } };
    expect(proofJson(prove(dots, sum, "0"))).toMatchObject({ key: "unreachable" });
    const two = { ...swap, text: "25+52=77", goal: { reach: { text: "52+25=77" } } };
    expect(proofJson(prove(dots, two, "0"))).toEqual({ undecided: "limit" });
    // The search runs to the limit of work, which takes seconds beside the other tests.
  }, 30_000);
});

describe("a scene of digits", () => {
  test("counts its sticks, each symbol's as its witness", () => {
    const shirt = { text: "18", box: [18, 7, 2, 8, 9], goal: { count: { of: "sticks" } } };
    expect(proofJson(prove(dots, shirt, "0"))).toEqual({
      key: 9,
      asks: "value",
      witness: { symbols: countedSticks(text("18")) },
    });
    const chosen = read({ ...shirt, operations: { choose: {} } });
    expect(dots.meets(chosen, { chosen: 9 })).toBe(true);
    expect(dots.meets(chosen, { chosen: 18 })).toBe(false);
    expect(read({ text: "2+5=8", goal: { count: { of: "sticks" } } }).stickCount?.value).toBe(21);
  });

  test("holds its box to the count", () => {
    const counted = { text: "18", goal: { count: { of: "sticks" } } };
    expect(errorsOf({ ...counted, box: [7, 8] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);
    expect(errorsOf({ ...counted, text: "8+8=16", box: [20, 19] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);

    expect(errorsOf({ ...counted, text: "1+1=2", box: sums("1+1=2", "1+1=3") })).toEqual([
      { path: "/box", message: "numbers: a count is a number of the box" },
    ]);
  });

  test("stands in place of every other way to draw", () => {
    const beside = "no member beside a text";
    expect(errorsOf({ text: "5", points: { A: [0, 0] }, lines: [], paper: {} })).toEqual([
      { path: "/points", message: beside },
      { path: "/lines", message: beside },
      { path: "/paper", message: beside },
    ]);
    expect(errorsOf({ text: "5", lattice: { across: 2, down: 2 } })).toEqual([
      { path: "/text", message: "no member beside a lattice and its bands or sticks" },
      { path: "", message: 'the member "bands" or "sticks" is missing' },
    ]);
    expect(errorsOf({ text: "5", lattice: { across: 2, down: 2 }, sticks: ["0.0-1.0"] })).toEqual([
      { path: "/text", message: "no member beside a lattice and its sticks" },
    ]);
    expect(errorsOf({ text: "5", lattice: {}, bands: [] })[0]).toEqual({
      path: "/text",
      message: "no member beside a lattice and its bands",
    });
  });

  test("holds the operations and the goal to what it draws", () => {
    const none = "the pieces of a drawing or of a sheet of paper: a scene of digits has none";
    expect(errorsOf({ text: "5", operations: { pick: {}, keep: {}, check: {} } })).toEqual([
      { path: "/operations/pick", message: none },
      { path: "/operations/keep", message: none },
      {
        path: "/operations/check",
        message: "the scene's bands, whose sides and corners the operation lays",
      },
    ]);
    const lattice = { lattice: { across: 2, down: 2 }, sticks: ["0.0-1.0"] };
    expect(errorsOf({ ...lattice, operations: { move: {} } })).toEqual([
      {
        path: "/operations/move",
        message: "the scene's text, a stick of whose digits the operation moves",
      },
    ]);
    expect(errorsOf({ ...lattice, operations: { lay: {} } })).toEqual([
      {
        path: "/operations/lay",
        message: "the scene's empty places or its text, on a place of which the operation lays",
      },
    ]);
    expect(errorsOf({ text: "8", goal: { count: { of: "square" } } })).toEqual([
      { path: "/goal/count/of", message: "sticks: the symbols of a text make no figure" },
    ]);
    expect(errorsOf({ text: "8", goal: { count: { of: "sticks", row: 2 } } })).toEqual([
      { path: "/goal/count/row", message: "a lattice, whose squares make a row" },
    ]);
    expect(errorsOf({ text: "8", goal: { count: { of: "sticks", in: "bands" } } })).toEqual([
      { path: "/goal/count/in", message: "the scene's bands, which a lattice holds" },
    ]);
    const text = "the scene's text, a stick of which the goal moves";
    expect(errorsOf({ ...lattice, box: [1, 2], goal: moveOne })).toEqual([
      { path: "/goal/move-one", message: text },
    ]);
    expect(errorsOf({ ...lattice, goal: { reach: { text: "5" } } })).toEqual([
      { path: "/goal/reach", message: text },
    ]);
    const one =
      'one member: "count", "move-one", "move-two", "reach", "perimeter", "side-length", "shorts", "round", "rectangle", "area", "pairs", "one-stroke", "ends", "odd", "strokes", "perimeters", "cut", "whole", "lines", "possible", "wanted", "angle", "side", "equal-sides", "prolong", "carry", "difference", "times", "parallel", "tip", "drawn-line", "compare", "fitted", "way", "pieces", "written"';
    expect(errorsOf({ text: "8", goal: {} })).toEqual([{ path: "/goal", message: one }]);
    expect(errorsOf({ ...zero, goal: { ...moveOne, reach: { text: "6" } } })).toEqual([
      { path: "/goal", message: one },
    ]);
    // A text to reach with no stick to move or lay is a goal no tap meets.
    const moved = "the operation move or lay, by which the sticks come to read as the text";
    for (const operations of [undefined, {}, { choose: {} }]) {
      const still = { text: "2", box: [2, 3], operations, goal: { reach: { text: "3" } } };
      expect(errorsOf(still)).toEqual([{ path: "/goal/reach", message: moved }]);
    }
    const laid = { text: "2", operations: { lay: {} }, goal: { reach: { text: "8" } } };
    expect(errorsOf(laid)).toEqual([]);
    // A text that is not read leaves its goal unread, and is told alone.
    expect(errorsOf({ text: "05", goal: { reach: { text: "5" } } })).toHaveLength(1);
  });

  test("reads a box of sums beside a sum alone, each of an ID and a sum of its own", () => {
    expect(read(sum).sums).toEqual(sum.box);
    expect(read(sum).box).toEqual([]);
    expect(errorsOf({ text: "19", box: sums("4+5=9", "4+5=8") })).toEqual([
      { path: "/box", message: "numbers: sums stand beside a text that is a sum" },
    ]);
    expect(errorsOf({ paper: { across: 1, down: 1 }, box: sums("4+5=9", "4+5=8") })).toEqual([
      { path: "/box", message: "numbers: sums stand beside a text that is a sum" },
    ]);
    const boxed = (...box: unknown[]) => errorsOf({ ...sum, box });
    const both = [{ path: "/box", message: 'numbers, or sums each {"id", "sum"}, never both' }];
    expect(boxed({ id: "a", sum: "4+5=9" }, 9)).toEqual(both);
    expect(errorsOf({ text: "5", box: [3, {}] })).toEqual(both);
    expect(errorsOf({ ...sum, goal: { count: { of: "sticks" } } })).toEqual([
      { path: "/box", message: "numbers: a count is a number of the box" },
    ]);
    expect(boxed({ id: "a" }, { id: "b", sum: "4+5=9" })).toEqual([
      { path: "/box/0", message: 'the member "sum" is missing' },
    ]);
    expect(boxed({ id: "A", sum: "4+5" }, { id: "b", sum: "4+5=9" })).toEqual([
      { path: "/box/0/id", message: "an ID in kebab-case, at most 12 characters" },
      { path: "/box/0/sum", message: 'a sum of at most 8 symbols with its =, as "5+2=7"' },
    ]);
    expect(
      boxed({ id: "a-very-long-id", sum: "12+13=1425" }, { id: "b", sum: "4+5=9" }),
    ).toHaveLength(2);
    expect(boxed({ id: "a", sum: "4+5=9" }, { id: "a", sum: "4+5=8" })).toEqual([
      { path: "/box/1/id", message: "id the box holds once" },
    ]);
    expect(boxed({ id: "a", sum: "4+5=9" }, { id: "b", sum: "4+5=9" })).toEqual([
      { path: "/box/1/sum", message: "sum the box holds once" },
    ]);
  });
});

describe("the schema of digits", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(dotsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });
  const lattice = { lattice: { across: 2, down: 2 }, sticks: ["0.0-1.0"] };

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some
  // that the schema takes, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a text alone", { text: "2" }, true, true],
    ["the fork of the lesson", fork, true, true],
    ["its second part", forkFive, true, true],
    ["a task of one stick moved", zero, true, true],
    ["a task of a sum", sum, true, true],
    ["a count of a text's sticks", { text: "18", goal: { count: { of: "sticks" } } }, true, true],
    ["a text of eight symbols", { text: "12+13=25" }, true, true],
    ["a text of nine symbols", { text: "12+13=250" }, false, false],
    ["a text that begins with 0", { text: "05" }, false, false],
    ["two signs side by side", { text: "5+=3" }, false, false],
    ["a text of the minus sign", { text: "5−3" }, false, false],
    ["a text of no string", { text: 5 }, false, false],
    ["a text beside a sheet", { text: "5", paper: { across: 1, down: 1 } }, false, false],
    ["a text beside sticks", { text: "5", ...lattice }, false, false],
    ["a pick on a text", { text: "5", operations: { pick: {} } }, false, false],
    ["a check on a text", { text: "5", operations: { check: {} } }, false, false],
    ["a move with no text", { ...lattice, operations: { move: {} } }, false, false],
    ["a move's parameter", { text: "5", operations: { move: { from: "s1:top" } } }, false, false],
    ["a stick laid with no empty place", { ...lattice, operations: { lay: {} } }, false, false],
    [
      "a count of squares on a text",
      { text: "8", goal: { count: { of: "square" } } },
      false,
      false,
    ],
    ["a row on a text", { text: "8", goal: { count: { of: "sticks", row: 1 } } }, false, false],
    ["one stick moved with no text", { ...lattice, box: [1, 2], goal: moveOne }, false, false],
    ["a text to reach with no text", { ...lattice, goal: { reach: { text: "5" } } }, false, false],
    ["one stick moved with no box", { text: "5", goal: moveOne }, false, false],
    ["one stick moved in no sum", { text: "4+5", box: [8, 9], goal: moveOne }, false, false],
    ["one stick moved with a member", { ...zero, goal: { "move-one": { by: 1 } } }, false, false],
    ["a text to reach of no text", { ...forkFive, goal: { reach: {} } }, false, false],
    ["two goals", { ...zero, goal: { ...moveOne, reach: { text: "6" } } }, false, false],
    ["a box of a number and a sum", { ...sum, box: [9, { id: "a", sum: "4+5=9" }] }, false, false],
    ["a sum with no =", { ...sum, box: [...sum.box, { id: "a", sum: "4+5" }] }, false, false],
    [
      "a sum's ID in capitals",
      { ...sum, box: [...sum.box, { id: "A", sum: "1+1=2" }] },
      false,
      false,
    ],
    [
      "a sum's member more",
      {
        ...sum,
        box: [
          { id: "a", sum: "1+1=2", more: 1 },
          { id: "b", sum: "4+5=9" },
        ],
      },
      false,
      false,
    ],
    ["a sum twice by two IDs", { ...sum, box: sums("4+5=9", "4+5=9") }, true, false],
    ["sums beside a number", { text: "19", box: sums("4+5=9", "4+5=8") }, false, false],
    ["sums beside no text", { ...lattice, box: sums("4+5=9", "4+5=8") }, false, false],
    ["sums beside a count", { ...sum, goal: { count: { of: "sticks" } } }, false, false],
    ["numbers beside a sum", { text: "4+5=6", box: [8, 9] }, true, true],
    ["one stick moved in a sum beside numbers", { ...sum, box: [8, 9] }, false, false],
    ["a text to reach with no move", { text: "2", goal: { reach: { text: "3" } } }, false, false],
    [
      "a text to reach by a choice alone",
      { text: "2", box: [2, 3], operations: { choose: {} }, goal: { reach: { text: "3" } } },
      false,
      false,
    ],
    [
      "a text to reach by sticks laid",
      { text: "2", operations: { lay: {} }, goal: { reach: { text: "8" } } },
      true,
      true,
    ],
    ["a box that holds two things made", { ...zero, box: [6, 9] }, true, false],
    ["the scene's own text to reach", { ...forkFive, goal: { reach: { text: "3" } } }, true, false],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(dots.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of a text, and no other", () => {
    for (const played of [
      move("s1:top", "s1:middle"),
      move("s8:lower-left", "s1:bottom"),
      { lay: "s1:lower-right" },
      { lay: "s2:upright" },
      { choose: "s2" },
      { choose: "top-left" },
    ]) {
      expect(moveValid(played), JSON.stringify(played)).toBe(true);
    }
    for (const played of [
      { move: "s1:top" },
      { move: { from: "s1:top" } },
      { move: { from: "s1:top", to: "s1:middle", by: 1 } },
      { move: { from: "s9:top", to: "s1:middle" } },
      { move: { from: "s1:top", to: "s1:side" } },
      { move: { from: "top", to: "middle" } },
      { lay: "s1" },
      { lay: "s0:top" },
      { choose: "S2" },
      { choose: 1.5 },
    ]) {
      expect(moveValid(played), JSON.stringify(played)).toBe(false);
    }
    for (const state of [
      { symbols: { s1: [] }, moves: 0 },
      { symbols: { s1: ["bottom", "top"], s2: ["across", "upright"] }, moves: 3, chosen: "s2" },
      { symbols: {}, moves: 1, chosen: null },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { symbols: { s9: [] } },
      { symbols: { s1: ["side"] } },
      { symbols: { s1: ["top", "top"] } },
      { symbols: { s1: "top" } },
      { symbols: [] },
      { moves: -1 },
      { moves: 1.5 },
      { chosen: "S2" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const key of [
      1,
      "unreachable",
      ["box-9"],
      ["box-0"],
      ["box-20"],
      ["box-47"],
      ["box-100"],
      ["box-s2"],
    ] as Json[]) {
      expect(keyValid(key), JSON.stringify(key)).toBe(true);
    }
    for (const key of [
      ["box-10001"],
      ["box-01"],
      ["s2"],
      ["box-9", "box-6"],
      [],
      ["box-S2"],
    ] as Json[]) {
      expect(keyValid(key), JSON.stringify(key)).toBe(false);
    }
  });
});

describe("a stick that goes across the text", () => {
  const across = { move: { across: true } };
  const key = { text: "9-4=7", operations: across, goal: { reach: { text: "3+4=7" } } };
  const scene = read(key);
  const start = dots.start(scene);

  test("goes from a digit to a minus, which it makes a plus, and back", () => {
    const made = play(scene, start, move("s1:upper-left", "s2:upright"));
    expect(symbolsAt(scene, made).map((symbol) => symbol.reads)).toEqual(["3", "+", "4", "=", "7"]);
    expect(dots.meets(scene, made)).toBe(true);
    expect(dots.meets(scene, play(scene, made, move("s2:upright", "s1:upper-left")))).toBe(false);
  });

  test("never leaves a symbol without a stick, nor an equals with one", () => {
    expect(refusal(scene, start, move("s4:upper", "s2:upright"))).toBe("equals-stays");
    expect(refusal(scene, start, move("s2:across", "s1:lower-left"))).toBe("last-stick");
    expect(refusal(scene, start, move("s1:top", "s4:upper"))).toBe("taken");
    // A stick turned within the minus is still in it, though it reads as no sign.
    const turned = play(scene, start, move("s2:across", "s2:upright"));
    expect(symbolsAt(scene, turned)[1]?.reads).toBeNull();
  });

  test("is read by the solver over the whole text, in the fewest moves", () => {
    expect(proofJson(prove(dots, key, "0"))).toMatchObject({ key: 1 });
    const two = { ...key, text: "0-2=7", goal: { reach: { text: "5+2=7" } } };
    expect(proofJson(prove(dots, two, "0"))).toMatchObject({ key: 2 });
  });

  test("reaches a text whose plus is a minus, and none whose equals is another symbol", () => {
    const reach = (value: string) => ({ ...key, goal: { reach: { text: value } } });
    expect(errorsOf(reach("3+4=7"))).toEqual([]);
    expect(errorsOf(reach("3+4+7")).map((e) => e.path)).toEqual(["/goal/reach/text"]);
    expect(errorsOf(reach("93+4=7"))).toHaveLength(1);
  });

  test("makes the sums of the options, one of them true, by any one stick", () => {
    const fix = {
      text: "5+3=3",
      box: sums("6-3=3", "5+3=8"),
      operations: { ...across, choose: {} },
      goal: { "move-one": { across: true } },
    };
    expect(proofJson(prove(dots, fix, "0"))).toMatchObject({
      key: ["box-s1"],
      witness: { move: { from: "s2:upright", to: "s1:lower-left" } },
    });
    const within = { ...fix, operations: { move: {}, choose: {} }, goal: moveOne };
    expect(errorsOf(within)).toHaveLength(1);
    const said = { ...fix, goal: { "move-one": { across: "yes" } } };
    expect(errorsOf(said).map((e) => e.message)).toContain("true, or left out");
    expect(
      errorsOf({ ...fix, operations: { ...fix.operations, move: { across: false } } }),
    ).not.toEqual([]);
  });
});
