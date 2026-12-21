import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import handles from "./cipher.handles.json" with { type: "json" };
import {
  linesOfCode,
  linesOfLetter,
  noteProblem,
  readsNote,
  signsOf,
  writesWord,
} from "./goals.ts";
import { cipher, limit, workLimit } from "./index.ts";
import { chosenOf, filledOf, type Move, type Scene, type State, supposedOf } from "./kind.ts";
import { parts } from "./parts.ts";
import { cipherSchema, schemaId, version } from "./schema.ts";
import { readSigns } from "./signs.ts";
import { supposition } from "./suppose.ts";

const read = (input: unknown): Scene => {
  const r = cipher.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cipher.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = cipher.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = cipher.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const shape = (shape: string, color: string) => ({ shape, color });
const words = (...texts: string[]) => texts.map((text) => ({ id: text.toLowerCase(), text }));
const fill = (at: string, line: string): Move => ({ fill: { at, line } });

const without = (o: object, ...names: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([name]) => !names.includes(name)));

// The lesson's key of six lines and its note F, I, S, H; the word SHIP; the strips of step 3.
const signs = {
  "heart-red": shape("heart", "red"),
  "circle-blue": shape("circle", "blue"),
  "triangle-green": shape("triangle", "green"),
  "star-yellow": shape("star", "yellow"),
  "moon-orange": shape("moon", "orange"),
  "heart-pink": shape("heart", "pink"),
};
const lines = [
  { value: "F", code: ["heart-red"] },
  { value: "I", code: ["circle-blue"] },
  { value: "S", code: ["triangle-green"] },
  { value: "H", code: ["star-yellow"] },
  { value: "D", code: ["moon-orange"] },
  { value: "P", code: ["heart-pink"] },
];
const note = [["heart-red"], ["circle-blue"], ["triangle-green"], ["star-yellow"]];
const strips = [
  { id: "a", strip: [["moon-orange"], ["circle-blue"], ["triangle-green"], ["star-yellow"]] },
  { id: "b", strip: [["star-yellow"], ["triangle-green"], ["circle-blue"], ["moon-orange"]] },
];
const key = {
  signs,
  key: lines,
  note,
  read: true,
  word: "SHIP",
  write: true,
  box: strips,
};
const keyRead = { signs, key: lines, note, read: true, goal: { read: true } };
const keyWrite = { ...key, goal: { write: true } };
// Step 3: DISH written back by the strip of moon, circle, triangle, star; b is it from the end.
const encodeGoal = {
  signs,
  key: lines,
  note,
  read: true,
  word: "DISH",
  box: strips,
  goal: { encode: true },
};

// Counts of signs: W three hearts, E a circle and a heart, B a heart.
const counted = {
  signs: { "heart-red": shape("heart", "red"), "circle-blue": shape("circle", "blue") },
  key: [
    { value: "W", code: ["heart-red", "heart-red", "heart-red"] },
    { value: "E", code: ["circle-blue", "heart-red"] },
    { value: "B", code: ["heart-red"] },
  ],
  word: "WEB",
};
const countAll = { ...counted, goal: { length: true } };
const countOf = { ...counted, goal: { length: { of: "heart-red" } } };

// The riddle: a key of four lines, the note S, U, N, the row of options of three words.
const riddle = {
  signs: {
    "circle-red": shape("circle", "red"),
    "triangle-green": shape("triangle", "green"),
    "square-blue": shape("square", "blue"),
    "star-yellow": shape("star", "yellow"),
  },
  key: [
    { value: "S", code: ["circle-red"] },
    { value: "U", code: ["triangle-green"] },
    { value: "N", code: ["square-blue"] },
    { value: "B", code: ["star-yellow"] },
  ],
  note: [["circle-red"], ["triangle-green"], ["square-blue"]],
  box: words("SUN", "NUS", "BUN"),
  goal: { decode: true },
};

describe("the signs", () => {
  test("are the line's shapes of a colour, arrows, digits, dots and dashes, by their IDs", () => {
    const errors: { path: string; message: string }[] = [];
    const read = readSigns(
      {
        "heart-red": shape("heart", "red"),
        left: { arrow: "left" },
        three: { digit: 3 },
        dot: { mark: "dot" },
        dash: { mark: "dash" },
      },
      errors,
    );
    expect(errors).toEqual([]);
    expect([...(read ?? new Map())]).toEqual([
      ["heart-red", { shape: "heart", color: "red" }],
      ["left", { arrow: "left" }],
      ["three", { digit: 3 }],
      ["dot", { mark: "dot" }],
      ["dash", { mark: "dash" }],
    ]);
  });

  test("refuse a form of none, a member too many, two alike and a count past 2 to 8", () => {
    const errors: { path: string; message: string }[] = [];
    readSigns(
      {
        a: { arrow: "back" },
        b: { digit: 10 },
        c: { mark: "line" },
        d: { arrow: "up", color: "red" },
        e: shape("heart", "grey"),
        f: shape("heart", "red"),
        g: { color: "red", shape: "heart" },
        h: { bead: "red" },
        "triangle-purple-x": { mark: "dot" },
      },
      errors,
    );
    expect(errors).toEqual([
      { path: "/signs", message: "2 to 8 signs" },
      { path: "/signs/a/arrow", message: "left, right, up, down" },
      { path: "/signs/b/digit", message: "a whole number from 0 to 9" },
      { path: "/signs/c/mark", message: "dot or dash" },
      { path: "/signs/d/color", message: "no member of this name is allowed here" },
      {
        path: "/signs/e/color",
        message: "one of red, orange, yellow, green, blue, purple, pink, white",
      },
      { path: "/signs/g", message: "a sign that looks like no sign before it" },
      { path: "/signs/h", message: "a sign: a shape of a colour, an arrow, a digit or a mark" },
      { path: "/signs/triangle-purple-x", message: "an ID in kebab-case, at most 16 characters" },
    ]);
    expect(readSigns([], [])).toBeUndefined();
  });
});

describe("the scene", () => {
  test("reads the key, the note, the word, the slots and the box", () => {
    const scene = read(key);
    expect(scene.key).toEqual(lines);
    expect(scene.note).toEqual(note);
    expect(scene.word).toEqual(["S", "H", "I", "P"]);
    expect([scene.read, scene.write]).toEqual([true, true]);
    expect(scene.box).toEqual(strips);
    expect(scene.goal).toBeNull();
    const bare = read({ signs, key: lines });
    expect([bare.note, bare.word, bare.read, bare.write, bare.box, bare.choose]).toEqual([
      null,
      null,
      false,
      false,
      null,
      true,
    ]);
    expect(read({ ...key, choose: false }).choose).toBe(false);
  });

  test("refuses with a path for each error", () => {
    expect(errorsOf(1)).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({ signs })).toEqual([{ path: "", message: 'the member "key" is missing' }]);
    expect(errorsOf({ signs: {}, key: lines })).toEqual([
      { path: "/signs", message: "2 to 8 signs" },
    ]);
    expect(errorsOf({ signs: 1, key: lines })).toEqual([{ path: "/signs", message: "an object" }]);
    expect(errorsOf({ ...key, key: [], note: [], word: "", read: 1, write: "yes" })).toEqual([
      { path: "/key", message: "an array of 1 to 6 items" },
      { path: "/note", message: "an array of 1 to 4 items" },
      { path: "/word", message: "a word of 1 to 4 letters" },
      { path: "/read", message: "true or false" },
      { path: "/write", message: "true or false" },
    ]);
    expect(errorsOf({ ...key, word: "SHIPS" })).toEqual([
      { path: "/word", message: "a word of 1 to 4 letters" },
    ]);
    expect(errorsOf({ ...key, word: 1 })).toEqual([
      { path: "/word", message: "a word of 1 to 4 letters" },
    ]);
    expect(errorsOf({ signs, key: [{ value: " ", code: ["dot"] }, 1] })).toEqual([
      { path: "/key/0/code/0", message: "the ID of a sign of the scene's signs" },
      { path: "/key/0/value", message: "one character, not a space" },
      { path: "/key/1", message: "an object" },
    ]);
    expect(errorsOf({ ...key, read: true, note: undefined })).toEqual([
      { path: "/read", message: "slots only beside the note" },
    ]);
    expect(
      errorsOf({
        ...key,
        box: [{ id: "A", text: "  " }, { id: "b", text: "TOOLONGWORD" }, { id: "c", strip: [] }, 1],
      }),
    ).toEqual([
      { path: "/box/0/id", message: "an ID in kebab-case, at most 12 characters" },
      { path: "/box/0/text", message: "a word of 1 to 8 characters, not only spaces" },
      { path: "/box/1/text", message: "a word of 1 to 8 characters, not only spaces" },
      { path: "/box/2/strip", message: "an array of 1 to 4 items" },
      { path: "/box/3", message: "an object" },
    ]);
    expect(errorsOf({ ...key, choose: true })).toEqual([
      { path: "/choose", message: "false, its one value: a thing takes no choice" },
    ]);
    expect(errorsOf({ ...keyRead, choose: false })).toEqual([
      { path: "/choose", message: "false only beside the row of options" },
    ]);
    expect(errorsOf({ ...countAll, box: words("WEB"), choose: false })).toEqual([
      { path: "/choose", message: "false only beside slots under the note or the word" },
    ]);
    for (const goal of [{ ...riddle, read: true }, encodeGoal]) {
      expect(errorsOf({ ...goal, choose: false })).toEqual([
        { path: "/choose", message: "left out beside a goal a thing of the box answers" },
      ]);
    }
    expect(errorsOf({ ...key, box: [strips[0], strips[0]] })).toEqual([
      { path: "/box/1/id", message: "an ID no thing before has" },
    ]);
    expect(errorsOf({ ...key, box: [strips[0], { ...strips[0], id: "c" }] })).toEqual([
      { path: "/box/1", message: "a thing like no thing before it" },
    ]);
  });
});

describe("the parts", () => {
  test("are the key and its lines, the note, its codes and signs, the slots, the word, the box", () => {
    const ids = (input: unknown) => parts(read(input)).map((part) => part.id);
    expect(ids({ ...key, note: [["heart-red", "heart-pink"], ["circle-blue"]] })).toEqual([
      ...["key", "key-1", "key-2", "key-3", "key-4", "key-5", "key-6"],
      ...["note", "note-1", "note-1-1", "note-1-2", "note-2", "note-2-1", "read-1", "read-2"],
      ...["word", "word-1", "word-2", "word-3", "word-4"],
      ...["write-1", "write-2", "write-3", "write-4", "box", "box-a", "box-b"],
    ]);
    expect(ids({ signs, key: lines, note, word: "HI" })).toEqual([
      ...["key", "key-1", "key-2", "key-3", "key-4", "key-5", "key-6", "note"],
      ...["note-1", "note-1-1", "note-2", "note-2-1", "note-3", "note-3-1", "note-4", "note-4-1"],
      ...["word", "word-1", "word-2"],
    ]);
    expect(parts(read({ ...key, note: [["heart-red", "heart-pink"]] })).slice(8, 12)).toEqual([
      { id: "note-1", of: "code", code: 1 },
      { id: "note-1-1", of: "sign", code: 1, sign: 1 },
      { id: "note-1-2", of: "sign", code: 1, sign: 2 },
      { id: "read-1", of: "read", code: 1 },
    ]);
  });
});

describe("the parts a lesson's step hides", () => {
  const ids = (hidden: readonly string[]) =>
    parts(read({ ...key, box: [...strips, { id: "c", strip: [["heart-red"]] }] }), hidden).map(
      (part) => part.id,
    );
  const all = ids([]);
  const without = (...gone: string[]) => all.filter((id) => !gone.includes(id));

  test("are the row of options with its things, or a thing alone, the others in their order", () => {
    expect(all.slice(-4)).toEqual(["box", "box-a", "box-b", "box-c"]);
    expect(ids(["box"])).toEqual(without("box", "box-a", "box-b", "box-c"));
    expect(ids(["box-b"])).toEqual(without("box-b"));
    expect(ids(["box-a", "box-c"])).toEqual(without("box-a", "box-c"));
  });

  test("take the box with every thing hidden, and hide nothing else whatever they name", () => {
    expect(ids(["box-a", "box-b", "box-c"])).toEqual(without("box", "box-a", "box-b", "box-c"));
    expect(ids(["key", "key-1", "note", "word-1", "write-1", "box-z", "boxes"])).toEqual(all);
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = cipher.start(scene);

  test("start with no slot filled and nothing chosen, a member for each row of slots and the box", () => {
    expect(start).toEqual({ read: {}, written: {}, chosen: null });
    expect(cipher.start(read({ signs, key: lines, note }))).toEqual({});
    expect(cipher.start(read(riddle))).toEqual({ chosen: null });
  });

  test("fill a slot with a line in place of another, the slots in their order", () => {
    const state = play(
      scene,
      start,
      fill("read-3", "key-6"),
      fill("read-1", "key-1"),
      fill("read-3", "key-3"),
      fill("write-2", "key-4"),
    );
    expect(state).toEqual({
      read: { 1: "key-1", 3: "key-3" },
      written: { 2: "key-4" },
      chosen: null,
    });
    expect(JSON.stringify(state.read)).toBe('{"1":"key-1","3":"key-3"}');
  });

  test("choose a thing, move the choice and let it go, keeping the fills", () => {
    const filled = play(scene, start, fill("read-1", "key-1"));
    expect(play(scene, filled, { choose: "a" })).toEqual({ ...filled, chosen: "a" });
    expect(play(scene, filled, { choose: "a" }, { choose: "b" }).chosen).toBe("b");
    expect(play(scene, filled, { choose: "a" }, { choose: "a" })).toEqual(filled);
  });

  test("refuse a thing of a box that takes no tap, keeping nothing chosen, and list no choice there", () => {
    const still = read({ ...keyWrite, choose: false });
    const begun = cipher.start(still);
    expect(begun).toEqual({ read: {}, written: {}, chosen: null });
    expect(refusal(still, begun, { choose: "a" })).toBe("op-not-in-scene");
    expect(refusal(still, begun, { choose: "c" })).toBe("no-thing");
    expect(play(still, begun, fill("write-1", "key-3"))).toEqual({
      read: {},
      written: { 1: "key-3" },
      chosen: null,
    });
    expect(cipher.moves(still, begun).some((move) => "choose" in move)).toBe(false);
    // A state from outside that names a thing chosen counts as none, and a fill keeps none.
    const held = { ...begun, chosen: "a" };
    expect(chosenOf(still, held)).toBeNull();
    expect(play(still, held, fill("write-1", "key-3")).chosen).toBeNull();
  });

  test("refuse a slot the scene does not lay, a line the key lacks, a thing the box lacks and what is no move", () => {
    expect(refusal(scene, start, fill("read-5", "key-1"))).toBe("no-slot");
    expect(refusal(scene, start, fill("word-1", "key-1"))).toBe("no-slot");
    expect(refusal(scene, start, fill("read-1", "key-7"))).toBe("no-line");
    expect(refusal(scene, start, { choose: "c" })).toBe("no-thing");
    const bare = read({ signs, key: lines, note });
    expect(refusal(bare, {}, fill("read-1", "key-1"))).toBe("no-slot");
    expect(refusal(bare, {}, { choose: "a" })).toBe("no-thing");
    for (const move of [1, null, {}, { fill: 1 }, { fill: { at: "read-1" } }, { choose: 1 }]) {
      expect(refusal(scene, start, move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, { fill: { at: "read-1", line: "key-1" }, choose: "a" })).toBe(
      "not-a-move",
    );
    expect(refusal(scene, start, { grow: "a" })).toBe("not-a-move");
  });

  test("list each slot filled with its one line where it holds another or none, then each choice", () => {
    const filled = play(scene, start, fill("read-1", "key-1"), fill("read-2", "key-6"));
    expect(cipher.moves(scene, filled)).toEqual([
      fill("read-2", "key-2"),
      fill("read-3", "key-3"),
      fill("read-4", "key-4"),
      fill("write-1", "key-3"),
      fill("write-2", "key-4"),
      fill("write-3", "key-2"),
      fill("write-4", "key-6"),
      { choose: "a" },
      { choose: "b" },
    ]);
    // A code the key has no line for is filled by no move.
    const stray = read({ ...keyRead, note: [["heart-red", "heart-pink"]], goal: undefined });
    expect(cipher.moves(stray, cipher.start(stray))).toEqual([]);
  });

  test("read a state from outside: a slot not laid or a line the key lacks as not filled, a thing the box lacks as none chosen", () => {
    const state = { read: { 1: "key-9", 2: "key-2", 5: "key-1" }, written: 1, chosen: "z" };
    expect([...filledOf(scene, state as unknown as State, "read")]).toEqual([[1, 1]]);
    expect([...filledOf(scene, state as unknown as State, "written")]).toEqual([]);
    expect(chosenOf(scene, state as unknown as State)).toBeNull();
    expect(chosenOf(scene, 1 as unknown as State)).toBeNull();
    expect(cipher.meets(scene, start)).toBe(false);
  });
});

describe("the problem of the core", () => {
  const scene = read(key);

  test("holds each code to the lines of its code and each letter to the line of its value", () => {
    expect(scene.note?.map((code) => linesOfCode(scene, code))).toEqual([[0], [1], [2], [3]]);
    expect(linesOfCode(scene, ["heart-red", "heart-pink"])).toEqual([]);
    expect(scene.word?.map((letter) => linesOfLetter(scene.key, letter))).toEqual([
      [2],
      [3],
      [1],
      [5],
    ]);
    const made = noteProblem(scene, note);
    expect(made.at).toEqual(["note-1", "note-2", "note-3", "note-4"]);
    expect(made.problem.domains[0]).toEqual([0, 1, 2, 3, 4, 5]);
    // Each sign by its place among the scene's signs: the green triangle the third.
    expect(made.problem.constraints[2]).toEqual({
      kind: "match",
      variable: 2,
      rows: [[0], [1], [2], [3], [4], [5]],
      pattern: [2],
      most: 0,
    });
    // A smudged sign is like any; a code mended differs from a line by one sign.
    expect(linesOfCode(scene, ["?"])).toEqual([0, 1, 2, 3, 4, 5]);
    expect(noteProblem(scene, [["heart-red", "?"]], 0).problem.constraints[0]).toMatchObject({
      pattern: [0, null],
      most: 1,
    });
  });

  test("reads a word of the box where each letter's line is in its code's domain", () => {
    expect(readsNote(scene, note, "FISH")).toBe(true);
    expect(readsNote(scene, note, "HSIF")).toBe(false);
    expect(readsNote(scene, note, "FIS")).toBe(false);
    expect(readsNote(scene, note, "FISX")).toBe(false);
  });
});

describe("the goal decode", () => {
  test("is the word the note says, by the core's derivation, met where it is chosen", () => {
    const scene = read(riddle);
    expect(scene.goal).toMatchObject({ asks: "decode", thing: "sun" });
    expect(proofJson(prove(cipher, riddle, "0"))).toEqual({
      key: ["box-sun"],
      asks: "parts",
      witness: {
        lines: ["key-1", "key-2", "key-3"],
        steps: [
          { at: "note-1", lost: ["key-2", "key-3", "key-4"], left: ["key-1"] },
          { at: "note-2", lost: ["key-1", "key-3", "key-4"], left: ["key-2"] },
          { at: "note-3", lost: ["key-1", "key-2", "key-4"], left: ["key-3"] },
        ],
      },
    });
    const start = cipher.start(scene);
    expect(cipher.meets(scene, play(scene, start, { choose: "bun" }))).toBe(false);
    expect(cipher.meets(scene, play(scene, start, { choose: "sun" }))).toBe(true);
  });

  test("refuses a note a code of which is no line's, a box with no word it says, and no box of words", () => {
    const stray = { ...riddle, note: [["circle-red"], ["circle-red", "star-yellow"]] };
    expect(errorsOf(stray)).toEqual([
      {
        path: "/goal/decode",
        message: "a note whose every code is a line's of the key: note-2 is none",
      },
    ]);
    expect(errorsOf({ ...riddle, box: words("NUS") })).toEqual([
      { path: "/box", message: "a box that holds one word the note says, SUN" },
    ]);
    const box = [{ id: "a", strip: riddle.note }];
    for (const scene of [{ ...riddle, box }, without(riddle, "box"), without(riddle, "note")]) {
      expect(errorsOf(scene)).toEqual([
        {
          path: "/goal/decode",
          message: "a note and the row of options of words, one of which it says",
        },
      ]);
    }
  });
});

describe("the goals read and write", () => {
  test("are each slot's line by the core, its number from 1, met where every slot holds it", () => {
    expect(proofJson(prove(cipher, keyRead, "0"))).toMatchObject({
      key: [1, 2, 3, 4],
      asks: "values",
      witness: { lines: ["key-1", "key-2", "key-3", "key-4"] },
    });
    expect(proofJson(prove(cipher, keyWrite, "0"))).toMatchObject({
      key: [3, 4, 2, 6],
      asks: "values",
      witness: {
        lines: ["key-3", "key-4", "key-2", "key-6"],
        steps: [
          { at: "word-1", lost: ["key-1", "key-2", "key-4", "key-5", "key-6"], left: ["key-3"] },
          { at: "word-2", lost: ["key-1", "key-2", "key-3", "key-5", "key-6"], left: ["key-4"] },
          { at: "word-3", lost: ["key-1", "key-3", "key-4", "key-5", "key-6"], left: ["key-2"] },
          { at: "word-4", lost: ["key-1", "key-2", "key-3", "key-4", "key-5"], left: ["key-6"] },
        ],
      },
    });
    const scene = read(keyWrite);
    const some = play(
      scene,
      cipher.start(scene),
      fill("write-1", "key-3"),
      fill("write-2", "key-4"),
    );
    expect(cipher.meets(scene, some)).toBe(false);
    const all = play(scene, some, fill("write-3", "key-2"), fill("write-4", "key-6"));
    expect(cipher.meets(scene, all)).toBe(true);
    expect(cipher.meets(scene, play(scene, all, fill("write-4", "key-1")))).toBe(false);
  });

  test("refuse a goal with no slots, a note the key does not read, a goal not true and two goals", () => {
    expect(errorsOf({ ...keyRead, read: false })).toEqual([
      { path: "/goal/read", message: "slots under the note's codes: read true" },
    ]);
    expect(errorsOf({ ...keyWrite, write: false })).toEqual([
      { path: "/goal/write", message: "slots under the word's letters: write true" },
    ]);
    expect(errorsOf({ ...keyRead, note: [["heart-red", "heart-pink"]] })).toEqual([
      {
        path: "/goal/read",
        message: "a note whose every code is a line's of the key: note-1 is none",
      },
    ]);
    expect(errorsOf({ ...keyRead, goal: { read: 1 } })).toEqual([
      { path: "/goal/read", message: "true" },
    ]);
    expect(errorsOf({ ...keyRead, goal: { read: true, write: true } })).toEqual([
      { path: "/goal", message: "one goal, decode, encode, read, write, length, could-be, mend" },
    ]);
    expect(errorsOf({ ...keyRead, goal: { fill: true } })).toEqual([
      { path: "/goal/fill", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("the goal encode", () => {
  test("is the strip that writes the word, by the core's derivation, met where it is chosen", () => {
    const scene = read(encodeGoal);
    expect(writesWord(scene, ["D", "I", "S", "H"], strips[0]?.strip ?? [])).toBe(true);
    expect(writesWord(scene, ["D", "I", "S", "H"], strips[1]?.strip ?? [])).toBe(false);
    expect(writesWord(scene, ["D", "I", "S"], strips[0]?.strip ?? [])).toBe(false);
    expect(proofJson(prove(cipher, encodeGoal, "0"))).toMatchObject({
      key: ["box-a"],
      asks: "parts",
      witness: {
        lines: ["key-5", "key-2", "key-3", "key-4"],
        steps: [{ at: "word-1", left: ["key-5"] }, {}, {}, { at: "word-4", left: ["key-4"] }],
      },
    });
    const start = cipher.start(scene);
    expect(cipher.meets(scene, play(scene, start, { choose: "b" }))).toBe(false);
    expect(cipher.meets(scene, play(scene, start, { choose: "a" }))).toBe(true);
  });

  test("refuses a box with no strip that writes the word, a box of words and no word", () => {
    expect(errorsOf({ ...encodeGoal, box: [strips[1]] })).toEqual([
      { path: "/box", message: "a box that holds one strip that writes DISH" },
    ]);
    const message = "a word and the row of options of strips, one of which writes it";
    for (const scene of [
      { ...encodeGoal, box: words("DISH") },
      without(encodeGoal, "word"),
      without(encodeGoal, "box"),
    ]) {
      expect(errorsOf(scene)).toEqual([{ path: "/goal/encode", message }]);
    }
  });
});

describe("the goal length", () => {
  test("counts the signs of the lines the core fixes for the word's letters, met by no state", () => {
    expect(signsOf(["heart-red", "circle-blue", "heart-red"], null)).toBe(3);
    expect(signsOf(["heart-red", "circle-blue", "heart-red"], "heart-red")).toBe(2);
    expect(proofJson(prove(cipher, countAll, "0"))).toMatchObject({
      key: 6,
      asks: "value",
      witness: { lines: ["key-1", "key-2", "key-3"], signs: [3, 2, 1] },
    });
    expect(proofJson(prove(cipher, countOf, "0"))).toMatchObject({
      key: 5,
      witness: { signs: [3, 1, 1] },
    });
    const scene = read({ ...countAll, write: true });
    const all = play(
      scene,
      cipher.start(scene),
      fill("write-1", "key-1"),
      fill("write-2", "key-2"),
      fill("write-3", "key-3"),
    );
    expect(cipher.meets(scene, all)).toBe(false);
  });

  test("refuses a sign the scene lacks, a goal neither true nor a sign, and no word", () => {
    expect(errorsOf({ ...countAll, goal: { length: { of: "x" } } })).toEqual([
      { path: "/goal/length/of", message: "the ID of a sign of the scene's signs" },
    ]);
    expect(errorsOf({ ...countAll, goal: { length: { of: "x", by: 1 } } })).toEqual([
      { path: "/goal/length/by", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...countAll, goal: { length: {} } })).toEqual([
      { path: "/goal/length", message: 'the member "of" is missing' },
    ]);
    expect(errorsOf({ ...countAll, goal: { length: false } })).toEqual([
      { path: "/goal/length", message: 'true, or the sign to count, {"of": …}' },
    ]);
    expect(errorsOf(without(countAll, "word"))).toEqual([
      { path: "/goal/length", message: "a word whose code's signs it counts" },
    ]);
    expect(errorsOf({ ...without(countAll, "word"), goal: { length: { of: "x" } } })).toEqual([
      { path: "/goal/length", message: "a word whose code's signs it counts" },
      { path: "/goal/length/of", message: "the ID of a sign of the scene's signs" },
    ]);
  });
});

// Развилка: a key of five lines, the note triangle, a smudge, heart; the row of options TOP, NOT and POT.
const fork = {
  signs: {
    "heart-red": shape("heart", "red"),
    "circle-blue": shape("circle", "blue"),
    "triangle-green": shape("triangle", "green"),
    "star-yellow": shape("star", "yellow"),
    "square-purple": shape("square", "purple"),
  },
  key: [
    { value: "T", code: ["heart-red"] },
    { value: "O", code: ["circle-blue"] },
    { value: "P", code: ["triangle-green"] },
    { value: "N", code: ["star-yellow"] },
    { value: "S", code: ["square-purple"] },
  ],
  note: [["triangle-green"], ["?"], ["heart-red"]],
  box: words("TOP", "NOT", "POT"),
  goal: { "could-be": true },
};

// Ilya's note: its third pair, triangle and red circle, no line's; triangle, triangle is O.
const mend = {
  signs: {
    "circle-red": shape("circle", "red"),
    "square-blue": shape("square", "blue"),
    "star-yellow": shape("star", "yellow"),
    "triangle-green": shape("triangle", "green"),
  },
  key: [
    { value: "S", code: ["circle-red", "square-blue"] },
    { value: "T", code: ["star-yellow", "triangle-green"] },
    { value: "O", code: ["triangle-green", "triangle-green"] },
    { value: "P", code: ["star-yellow", "square-blue"] },
  ],
  note: [
    ["circle-red", "square-blue"],
    ["star-yellow", "triangle-green"],
    ["triangle-green", "circle-red"],
    ["star-yellow", "square-blue"],
  ],
  box: words("POTS", "STOP"),
  goal: { mend: true },
};

describe("the smudged sign", () => {
  test("is read in a note alone, like any sign of its place", () => {
    const scene = read(fork);
    expect(scene.note?.[1]).toEqual(["?"]);
    expect(linesOfCode(scene, ["?"])).toEqual([0, 1, 2, 3, 4]);
    expect(readsNote(scene, scene.note ?? [], "POT")).toBe(true);
    expect(readsNote(scene, scene.note ?? [], "PST")).toBe(true);
    expect(readsNote(scene, scene.note ?? [], "TOP")).toBe(false);
    expect(errorsOf({ ...fork, note: [["?", "blot"]] })).toEqual([
      {
        path: "/note/0/1",
        message: 'the ID of a sign of the scene\'s signs, or "?" for a smudged one',
      },
    ]);
    expect(errorsOf({ ...fork, key: [{ value: "T", code: ["?"] }] })).toEqual([
      { path: "/key/0/code/0", message: "the ID of a sign of the scene's signs" },
    ]);
    expect(errorsOf({ ...fork, goal: { decode: true } })).toEqual([
      { path: "/goal/decode", message: "a note the key reads one way: two readings differ" },
    ]);
  });
});

describe("the supposition", () => {
  const scene = read(fork);
  const start = cipher.start(scene);

  test("lays a word of the box under the note, keeping the choice, the next move taking it away", () => {
    const top = play(scene, start, { suppose: "top" });
    expect(top).toEqual({ chosen: null, supposed: "top" });
    expect(supposedOf(scene, top)).toBe("top");
    expect(play(scene, top, { suppose: "pot" })).toEqual({ chosen: null, supposed: "pot" });
    expect(play(scene, top, { choose: "pot" })).toEqual({ chosen: "pot" });
    const chosen = play(scene, start, { choose: "not" }, { suppose: "pot" });
    expect(chosen).toEqual({ chosen: "not", supposed: "pot" });
    expect(cipher.meets(scene, play(scene, start, { suppose: "pot" }))).toBe(false);
    const filled = read({ ...key, box: words("FISH") });
    const once = play(filled, cipher.start(filled), fill("read-1", "key-1"), { suppose: "fish" });
    expect(play(filled, once, fill("read-2", "key-2"))).toEqual({
      read: { 1: "key-1", 2: "key-2" },
      written: {},
      chosen: null,
    });
  });

  test("refuses a thing the box lacks, a strip, a scene with no note and what is no word's ID", () => {
    expect(refusal(scene, start, { suppose: "pit" })).toBe("no-thing");
    expect(refusal(scene, start, { suppose: 1 })).toBe("not-a-move");
    const strips = read(key);
    expect(refusal(strips, cipher.start(strips), { suppose: "a" })).toBe("not-a-word");
    const bare = read({ ...without(riddle, "note", "goal") });
    expect(refusal(bare, cipher.start(bare), { suppose: "sun" })).toBe("no-note");
    expect(supposedOf(scene, { chosen: null, supposed: "pit" })).toBeNull();
    expect(supposedOf(scene, 1 as unknown as State)).toBeNull();
  });

  test("is listed from the start alone, each word but the one supposed", () => {
    const supposing = (state: State) => cipher.moves(scene, state).filter((m) => "suppose" in m);
    expect(supposing(start)).toEqual([{ suppose: "top" }, { suppose: "not" }, { suppose: "pot" }]);
    expect(supposing(play(scene, start, { suppose: "not" }))).toEqual([
      { suppose: "top" },
      { suppose: "pot" },
    ]);
    expect(supposing(play(scene, start, { choose: "top" }))).toEqual([]);
    expect(cipher.moves(read(key), cipher.start(read(key))).some((m) => "suppose" in m)).toBe(
      false,
    );
  });

  test("lays each letter's line faded and rings the first code it does not fit, by the core's forcing", () => {
    const of = (word: string, at = scene) =>
      supposition(at, play(at, cipher.start(at), { suppose: word.toLowerCase() }));
    expect(supposition(scene, start)).toBeNull();
    expect(of("TOP")).toEqual({
      thing: "top",
      laid: [
        { at: "note-1", line: "key-1" },
        { at: "note-2", line: "key-2" },
        { at: "note-3", line: "key-3" },
      ],
      ring: "note-1",
    });
    expect(of("NOT")).toMatchObject({ ring: "note-1" });
    expect(of("POT")).toMatchObject({ ring: null });
    // A letter the key lacks lays nothing and is rung; a word too short rings the code past it, and
    // one too long the whole note.
    const others = read({ ...fork, box: words("POT", "PXT", "PO", "POTS") });
    expect(of("PXT", others)).toEqual({
      thing: "pxt",
      laid: [
        { at: "note-1", line: "key-3" },
        { at: "note-3", line: "key-1" },
      ],
      ring: "note-2",
    });
    expect(of("PO", others)).toMatchObject({ ring: "note-3" });
    expect(of("POTS", others)).toMatchObject({ ring: "note" });
    // On a note to mend, its stray code is held as the goal mends it: STOP rings nothing.
    const mended = read(mend);
    expect(of("STOP", mended)).toMatchObject({ ring: null });
    expect(of("POTS", mended)).toMatchObject({ ring: "note-1" });
    // Past the core's limit of work it lays the lines and rings nothing.
    const top = play(scene, start, { suppose: "top" });
    expect(supposition(scene, top, 0)).toMatchObject({ thing: "top", ring: null });
  });
});

describe("the goal could-be", () => {
  test("is the one word of the box a smudged note could say, its letters held besides", () => {
    expect(proofJson(prove(cipher, fork, "0"))).toMatchObject({
      key: ["box-pot"],
      asks: "parts",
      witness: {
        lines: ["key-3", "key-2", "key-1"],
        steps: [{}, { at: "note-2", left: ["key-2"] }, {}],
      },
    });
    const scene = read(fork);
    expect(cipher.meets(scene, play(scene, cipher.start(scene), { choose: "pot" }))).toBe(true);
  });

  test("refuses a box with no such word or two, a note with no smudge and no box of words", () => {
    expect(errorsOf({ ...fork, box: words("TOP", "NOT") })).toEqual([
      { path: "/box", message: "a box that holds one word the note could say: none" },
    ]);
    expect(errorsOf({ ...fork, box: words("POT", "PST") })).toEqual([
      { path: "/box", message: "a box that holds one word the note could say: POT, PST" },
    ]);
    const message =
      "a note with a smudged sign and the row of options of words, one of which it could say";
    for (const scene of [
      { ...fork, note: [["triangle-green"], ["circle-blue"], ["heart-red"]] },
      { ...fork, box: [{ id: "a", strip: [["heart-red"]] }] },
      without(fork, "note"),
    ]) {
      expect(errorsOf(scene)).toEqual([{ path: "/goal/could-be", message }]);
    }
  });
});

describe("the goal mend", () => {
  test("is the word the note says, its one stray code relaxed by one sign on the core", () => {
    const scene = read(mend);
    expect(linesOfCode(scene, ["triangle-green", "circle-red"])).toEqual([]);
    expect(readsNote(scene, mend.note, "STOP")).toBe(false);
    expect(readsNote(scene, mend.note, "STOP", 2)).toBe(true);
    expect(proofJson(prove(cipher, mend, "0"))).toMatchObject({
      key: ["box-stop"],
      asks: "parts",
      witness: {
        lines: ["key-1", "key-2", "key-3", "key-4"],
        steps: [{}, {}, { at: "note-3", left: ["key-3"] }, {}],
        mended: "note-3",
      },
    });
    expect(cipher.meets(scene, play(scene, cipher.start(scene), { choose: "stop" }))).toBe(true);
  });

  test("refuses no stray code or two, a code no line is one sign from, two mends and the box", () => {
    expect(errorsOf({ ...mend, note: mend.note.slice(0, 2) })).toEqual([
      {
        path: "/goal/mend",
        message: "a note with one code no line of the key has: every code is a line's",
      },
    ]);
    const far = [...mend.note.slice(0, 2), ["square-blue", "circle-red"]];
    expect(errorsOf({ ...mend, note: far, box: words("STO") })).toEqual([
      { path: "/goal/mend", message: "a code one sign from a line of the key: note-3 is none" },
    ]);
    // Star, circle is one sign from T and from P.
    const two = [["star-yellow", "circle-red"]];
    expect(errorsOf({ ...mend, note: two, box: words("T") })).toEqual([
      {
        path: "/goal/mend",
        message: "a note the key reads one way once mended: two readings differ",
      },
    ]);
    expect(errorsOf({ ...mend, box: words("POTS") })).toEqual([
      { path: "/box", message: "a box that holds one word the mended note says, STOP" },
    ]);
    expect(errorsOf(without(mend, "box"))).toEqual([
      {
        path: "/goal/mend",
        message: "a note and the row of options of words, one of which it says mended",
      },
    ]);
  });
});

describe("the kind's vectors", () => {
  const dir = new URL("./vectors/", import.meta.url);
  const tasks = readdirSync(dir).filter((file) => file.startsWith("ciphers-"));

  test("hold the tasks of the topic on reading, writing, counting, smudges and mends, each its task's key", {
    timeout: 60_000,
  }, () => {
    const keys = tasks.map((file) => {
      const vector = JSON.parse(readFileSync(new URL(file, dir), "utf8"));
      return [file, vector.proof.key];
    });
    expect(Object.fromEntries(keys)).toEqual({
      "ciphers-arrows-top.json": ["box-top"],
      "ciphers-moon-tub.json": ["box-tub"],
      "ciphers-note-hen.json": ["box-hen"],
      "ciphers-number-code-frog.json": ["box-frog"],
      "ciphers-six-line-moon.json": ["box-moon"],
      "ciphers-two-circles-bat.json": ["box-bat"],
      "ciphers-write-box.json": ["box-e"],
      "ciphers-write-hat-pairs.json": ["box-b"],
      "ciphers-label-bus.json": ["box-d"],
      "ciphers-card-cake-colours.json": ["box-c"],
      "ciphers-web-hearts.json": 5,
      "ciphers-duck-shapes.json": 8,
      "ciphers-bell-shapes.json": 9,
      "ciphers-pen-card-shapes.json": 7,
      "ciphers-smudge-pig.json": ["box-pig"],
      "ciphers-rain-smudge-star.json": ["box-star"],
      "ciphers-smudge-ship-pairs.json": ["box-ship"],
      "ciphers-wet-note-net.json": ["box-net"],
      "ciphers-mend-hut-gran.json": ["box-hut"],
      "ciphers-mend-lamp.json": ["box-lamp"],
      "ciphers-mend-stop.json": ["box-stop"],
    });
  });
});

describe("the limits", () => {
  // Four codes of three signs, each a line's, a word of four, two rows of slots and a box of six
  // words: each slot filled or not times each choice, and each word supposed from the start.
  const largest = {
    signs: { a: { mark: "dot" }, b: { mark: "dash" }, c: { digit: 1 } },
    key: [
      { value: "A", code: ["a", "a", "a"] },
      { value: "B", code: ["a", "a", "b"] },
      { value: "C", code: ["a", "b", "b"] },
      { value: "D", code: ["b", "b", "b"] },
      { value: "E", code: ["c", "c", "c"] },
      { value: "F", code: ["a", "c", "b"] },
    ],
    note: [
      ["a", "a", "a"],
      ["a", "a", "b"],
      ["a", "b", "b"],
      ["b", "b", "b"],
    ],
    read: true,
    word: "FACE",
    write: true,
    box: words("ABCD", "DCBA", "FACE", "CAFE", "BEAD", "DEAF"),
    goal: { decode: true },
  };

  test("hold the largest note, word and box within half the work", () => {
    const graph = stateGraph(cipher, largest, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(256 * 7 + 6);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
    expect(256 * 7 + 6).toBeLessThan(limit);
    expect(proofJson(prove(cipher, largest, "0"))).toMatchObject({ key: ["box-abcd"] });
  });
});

describe("the schema", () => {
  test("is the file kinds/cipher/cipher.schema.json", async () => {
    const text = `${JSON.stringify(cipherSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./cipher.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(cipherSchema().$id).toBe(schemaId(version));
    expect(conventions(cipherSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cipherSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a sign no ID names, two signs alike, two lines of one value or code, a
  // letter the key lacks, two things of one ID, a goal the scene does not answer —, never the
  // reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key", key, true, true],
    ["the riddle", riddle, true, true],
    ["step 2", keyRead, true, true],
    ["step 4", keyWrite, true, true],
    ["step 4, its box taking no tap", { ...keyWrite, choose: false }, true, true],
    ["choose true", { ...riddle, choose: true }, false, false],
    ["choose beside no box", { ...keyRead, choose: false }, false, false],
    ["choose beside no slots", { ...countAll, box: words("WEB"), choose: false }, false, false],
    ["choose not true or false", { ...keyWrite, choose: 0 }, false, false],
    [
      "a box that takes no tap beside decode",
      { ...riddle, read: true, choose: false },
      false,
      false,
    ],
    ["a box that takes no tap beside encode", { ...encodeGoal, choose: false }, false, false],
    ["a key alone", { signs, key: lines }, true, true],
    [
      "arrows, digits and marks",
      {
        ...riddle,
        signs: { a: { arrow: "up" }, b: { digit: 0 } },
        key: [{ value: "A", code: ["a", "b"] }],
        note: [["a", "b"]],
        box: words("A"),
      },
      true,
      true,
    ],
    ["no signs", without(key, "signs"), false, false],
    ["no key", without(key, "key"), false, false],
    ["one sign", { ...key, signs: { a: { mark: "dot" } } }, false, false],
    ["a sign of no form", { ...key, signs: { ...signs, x: { bead: "red" } } }, false, false],
    [
      "a sign with a member too many",
      { ...key, signs: { ...signs, x: { arrow: "up", digit: 1 } } },
      false,
      false,
    ],
    ["a sign's ID of capitals", { ...key, signs: { ...signs, X: { mark: "dot" } } }, false, false],
    [
      "seven lines",
      { ...key, key: [...lines, { value: "Z", code: ["heart-red", "heart-red"] }] },
      false,
      false,
    ],
    [
      "a value of two characters",
      { ...key, key: [{ value: "AB", code: ["heart-red"] }] },
      false,
      false,
    ],
    [
      "a code of four signs",
      { ...key, key: [{ value: "A", code: ["heart-red", "heart-red", "heart-red", "heart-red"] }] },
      false,
      false,
    ],
    ["a note of five codes", { ...key, note: [...note, ["heart-red"]] }, false, false],
    ["a word of five letters", { ...key, word: "SHIPS" }, false, false],
    ["read beside no note", without(key, "note", "goal"), false, false],
    ["write beside no word", without(key, "word"), false, false],
    ["a box of words and strips", { ...key, box: [...strips, ...words("SHIP")] }, false, false],
    ["a word too long", { ...riddle, box: words("ABCDEFGHI") }, false, false],
    ["decode beside strips", { ...riddle, box: strips }, false, false],
    ["decode beside no note", without(riddle, "note"), false, false],
    ["read beside no slots", { ...keyRead, read: false }, false, false],
    ["write beside no slots", { ...keyWrite, write: false }, false, false],
    ["two goals", { ...keyRead, goal: { read: true, decode: true } }, false, false],
    ["a goal not true", { ...keyRead, goal: { read: 1 } }, false, false],
    ["a member no scene has", { ...key, shown: 1 }, false, false],
    ["a sign no ID names", { ...key, note: [["blot"]] }, true, false],
    ["two signs alike", { ...key, signs: { ...signs, again: shape("heart", "red") } }, true, false],
    [
      "two lines of one value",
      { ...key, key: [...lines.slice(0, 5), { value: "F", code: ["heart-pink"] }] },
      true,
      false,
    ],
    ["a letter the key lacks", { ...key, word: "SHIX" }, true, false],
    ["two things of one ID", { ...key, box: [strips[0], { ...strips[1], id: "a" }] }, true, false],
    [
      "a note the key does not read",
      { ...keyRead, note: [["heart-red", "heart-pink"]] },
      true,
      false,
    ],
    ["a box with no word the note says", { ...riddle, box: words("NUS") }, true, false],
    ["step 3", encodeGoal, true, true],
    ["a count", countAll, true, true],
    ["a count of one sign", countOf, true, true],
    ["encode beside words", { ...encodeGoal, box: words("DISH") }, false, false],
    ["encode beside no word", without(encodeGoal, "word"), false, false],
    ["length beside no word", without(countAll, "word"), false, false],
    ["length of no sign", { ...countAll, goal: { length: {} } }, false, false],
    ["length false", { ...countAll, goal: { length: false } }, false, false],
    ["length of a sign no ID names", { ...countAll, goal: { length: { of: "x" } } }, true, false],
    ["a box with no strip that writes the word", { ...encodeGoal, box: [strips[1]] }, true, false],
    ["Развилка", fork, true, true],
    ["a note to mend", mend, true, true],
    ["a smudge in a strip", { ...encodeGoal, box: [{ id: "a", strip: [["?"]] }] }, false, false],
    ["a smudge in the key", { ...fork, key: [{ value: "T", code: ["?"] }] }, false, false],
    [
      "could-be beside no smudge",
      { ...fork, note: [["triangle-green"], ["circle-blue"]] },
      false,
      false,
    ],
    ["could-be beside strips", { ...fork, box: strips }, false, false],
    ["mend beside no box", without(mend, "box"), false, false],
    ["two words a smudged note could say", { ...fork, box: words("POT", "PST") }, true, false],
    [
      "a note to mend with two stray codes",
      { ...mend, note: [["heart-red", "heart-red"], ...mend.note.slice(2)] },
      true,
      false,
    ],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(cipher.read(scene).ok).toBe(kind);
  });

  test("takes the kind's moves, states and keys, and refuses others", () => {
    const scene = read(key);
    const state = play(scene, cipher.start(scene), fill("read-1", "key-1"), { choose: "a" });
    expect(stateValid(state)).toBe(true);
    expect(stateValid(cipher.start(read({ signs, key: lines })))).toBe(true);
    expect(stateValid({ read: { 5: "key-1" } })).toBe(false);
    expect(stateValid({ read: { 1: "key-7" } })).toBe(false);
    expect(stateValid({ written: {}, chosen: null })).toBe(true);
    for (const move of cipher.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid(fill("write-4", "key-6"))).toBe(true);
    expect(moveValid(fill("word-1", "key-1"))).toBe(false);
    expect(moveValid({ choose: "a", fill: { at: "read-1", line: "key-1" } })).toBe(false);
    const forked = read(fork);
    for (const move of cipher.moves(forked, cipher.start(forked))) {
      expect(moveValid(move)).toBe(true);
    }
    expect(moveValid({ suppose: "POT" })).toBe(false);
    expect(stateValid(play(forked, cipher.start(forked), { suppose: "pot" }))).toBe(true);
    expect(stateValid({ chosen: null, supposed: 1 })).toBe(false);
    expect(keyValid(["box-sun"])).toBe(true);
    expect(keyValid([1, 2, 3, 4])).toBe(true);
    expect(keyValid([7])).toBe(false);
    expect(keyValid(9)).toBe(true);
    expect(keyValid(13)).toBe(false);
    expect(keyValid(-1)).toBe(false);
    expect(keyValid(["box-sun", "box-nus"])).toBe(false);
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
