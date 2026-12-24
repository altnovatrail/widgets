// Grade 3's lesson of one stick that decides, on its scene vectors, by the lesson's brief: which
// symbol of the key one stick more makes another sign and which digits stay digits a stick less;
// which sums of each row are true and which one stick moved makes, the two questions the lesson
// puts; the state its last step expects, met by the scene's goal, and every wrong one it answers in
// words of its own reached by the learner's moves, the same sum in more moves another state; and,
// on a phone too, the text and the sums where they stood while a step hides the row, each a target
// a finger holds.
import { describe, expect, test } from "vitest";
import {
  type Digits,
  given,
  layStick,
  oneMoves,
  readsAs,
  sumHolds,
} from "../../kinds/dots/digits.ts";
import { dots } from "../../kinds/dots/index.ts";
import { type Scene, symbolsAt } from "../../kinds/dots/kind.ts";
import { layout, panelParts, TARGET } from "./layout.ts";
import { textNamed, textVectors, WIDTHS } from "./vectors.fixture.ts";

const lesson = (name: string): Scene => textNamed(`matchsticks-${name}`);
const digitsOf = (scene: Scene): Digits => scene.digits as Digits;

describe("what each symbol of the key can become", () => {
  const digits = digitsOf(lesson("3-key"));
  const start = given(digits);

  /** What a symbol reads as with one stick more, or one less, wherever that stick is. */
  const reads = (i: number, more: boolean): string[] => {
    const symbol = digits.symbols[i];
    const held = start[i];
    if (symbol === undefined || held === undefined) throw new Error(`no symbol ${i}`);
    const free = symbol.places.filter((place) => !held.includes(place));
    const layouts = more
      ? free.map((place) => [...held, place])
      : held.map((place) => held.filter((one) => one !== place));
    return layouts.flatMap((layout) => readsAs(symbol, layout) ?? []).sort();
  };

  test("is another sign for the minus alone, with one stick more", () => {
    expect([0, 1, 2, 3, 4].map((i) => reads(i, true))).toEqual([["8"], ["+"], [], [], []]);
    // An equals has no place for a third stick.
    expect(layStick(digits, start, "s4:across")).toEqual({ ok: false, reason: "no-place" });
  });

  test("is a digit still, a stick less, for the 9 and the 7 alone", () => {
    expect([0, 2, 4].map((i) => reads(i, false))).toEqual([["3", "5"], [], ["1"]]);
  });
});

describe("the two questions put to each sum of a row", () => {
  // By a sum's ID: whether it is true, and whether one stick moved makes it.
  const both = [true, true];
  const half = [false, true];
  const far = [true, false];
  test.each([
    ["3-riddle", { sixteen: half, six: far, eight: both, four: half }],
    ["3-key", { five: half, two: far, three: both, one: half }],
    ["3-fork", { five: far, nine: both, six: half }],
    ["3-box", { sixteen: half, six: far, eight: both, four: half }],
    ["robot-chest-sum", { a: far, b: half, c: both, d: far, e: half }],
    ["riddle-for-grandpa", { a: far, b: half, c: far, d: both, e: half }],
    ["treasure-chest-lid", { a: half, b: both, c: far, d: far, e: half }],
  ])("are both answered yes by one sum of %s alone", (name, answers) => {
    const scene = lesson(name);
    const made = oneMoves(digitsOf(scene)).map((move) => move.text);
    expect(
      Object.fromEntries(
        scene.sums.map(({ id, sum }) => [id, [sumHolds(sum), made.includes(sum)]]),
      ),
    ).toEqual(answers);
  });
});

describe("the step that moves the stick", () => {
  const vector = textVectors.find(({ file }) => file === "matchsticks-3-key.json");
  const scene = lesson("3-key");

  test("expects a state its goal takes, and reaches each it answers in words of its own", () => {
    const reached = (vector?.states ?? []).map((state) => {
      const text = symbolsAt(scene, state)
        ?.map((symbol) => symbol.reads ?? "?")
        .join("");
      return `${text} ${state.moves}${dots.meets(scene, state) ? " met" : ""}`;
    });
    for (const one of ["3+4=7 1 met", "3+4=7 2 met", "3+4=7 3 met", "5+4=7 1", "9+4=1 1"]) {
      expect(reached).toContain(one);
    }
    // A stick moved inside the 9 makes it a 6 or a 0, and the minus is a minus still.
    for (const one of ["6-4=7 1", "0-4=7 1"]) expect(reached).toContain(one);
  });
});

describe("the panel", () => {
  const boxes = (scene: Scene, width: number, hidden: readonly string[] = []) =>
    new Map(panelParts(layout(scene, width, hidden), "en").map((part) => [part.id, part.box]));

  test("keeps every part where it stood as a step hides the row, each a finger's target", () => {
    for (const name of ["3-key", "3-fork"]) {
      for (const width of WIDTHS) {
        const all = boxes(lesson(name), width);
        const hidden = boxes(lesson(name), width, ["box"]);
        expect([...hidden.keys()]).toEqual([...all.keys()].filter((id) => !/^box/.test(id)));
        for (const [id, box] of hidden) expect(box, `${name} ${id} ${width}`).toEqual(all.get(id));
      }
    }
    for (const name of ["3-riddle", "3-key", "3-fork", "3-box"]) {
      for (const width of WIDTHS) {
        for (const [id, box] of boxes(lesson(name), width)) {
          if (!/^(s\d|box-.*)$/.test(id)) continue;
          expect(Math.min(box.width, box.height), `${name} ${id} ${width}`).toBeGreaterThanOrEqual(
            TARGET,
          );
        }
      }
    }
  });
});
