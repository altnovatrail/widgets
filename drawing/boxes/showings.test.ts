// The solver's showings on the panel of boxes: the worst luck and the answer from the table as it
// stands — on the key's start, its unluckiest handful and its bag's seven draws, the fork's draws
// and the riddle —, what the bag keeps away to the last ball, the refusals, two showings together,
// what each lays within the panel at every width and state the vectors reach, and the parts' words
// in both languages.
import { describe, expect, test } from "vitest";
import type { Scene, State } from "../../kinds/boxes/kind.ts";
import { bounds } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import {
  answerShown,
  joined,
  NOTHING,
  type Showing,
  shownLaid,
  shownSaid,
  unluckyShown,
} from "./showings.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL, sceneOf, vectors, WIDTHS } from "./vectors.fixture.ts";

const key = named("boxes-sure-lucky");
const bag = named("boxes-sure-key");
const fork = named("boxes-sure-fork");
const riddle = named("boxes-sure-riddle");
const never = named("sure-to-get-box-two-red-never");

const slots = (color: string, from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `box-${color}.${from + i}`);
const handful = [...slots("red", 1, 4), ...slots("yellow", 1, 2)];

describe("the worst luck", () => {
  test("from the key's start, the bag's line faded in the boxes and the blue slot ringed", () => {
    expect(unluckyShown(key, { out: {} })).toEqual({
      ...NOTHING,
      faded: [...handful, "box-blue.1"],
      framed: ["box-blue.1"],
    });
  });

  test("after the unluckiest handful, the one blue ball to come", () => {
    expect(unluckyShown(key, { out: { red: 4, yellow: 2 } })).toEqual({
      ...NOTHING,
      faded: ["box-blue.1"],
      framed: ["box-blue.1"],
    });
    expect(unluckyShown(riddle, { out: { green: 4 }, chosen: null })).toMatchObject({
      faded: ["box-yellow.1"],
      framed: ["box-yellow.1"],
    });
  });

  test("on the fork after two draws, a white and then a red ball", () => {
    expect(unluckyShown(fork, { out: { red: 1, green: 1 }, chosen: null })).toMatchObject({
      faded: ["box-white.1", "box-red.2"],
      framed: ["box-red.2"],
    });
  });

  test("where the bag keeps it to the last ball, every ball left faded and the short box ringed", () => {
    expect(unluckyShown(never, { out: { yellow: 2 } })).toEqual({
      ...NOTHING,
      faded: [...slots("yellow", 3, 6), "box-red.1"],
      framed: ["box-red"],
    });
    const anyTwo = sceneOf({
      bag: {
        look: "jar",
        balls: [
          { color: "red", count: 1 },
          { color: "blue", count: 1 },
        ],
      },
      goal: { sure: { k: 2 } },
    });
    expect(unluckyShown(anyTwo, {})).toMatchObject({ framed: ["box-red", "box-blue"] });
  });

  test("of a wish of parts, the longer of its unlucky handfuls, or the one the table is on", () => {
    const both = named("sure-to-get-3-key");
    expect(unluckyShown(both, { out: {} })).toEqual({
      ...NOTHING,
      faded: [...slots("red", 1, 6), "box-blue.1", ...slots("green", 1, 3), "box-blue.2"],
      framed: ["box-blue.2"],
    });
    expect(unluckyShown(both, { out: { red: 1, blue: 4, green: 3 } })).toMatchObject({
      faded: ["box-red.2"],
      framed: ["box-red.2"],
    });
    expect(unluckyShown(named("boxes-all-never"), { out: { red: 4 } })).toEqual({
      ...NOTHING,
      faded: ["box-blue.1"],
      framed: ["box-blue"],
    });
  });

  test("is refused with no goal and on a table that holds what is wanted", () => {
    expect(unluckyShown(named("boxes-look"), {})).toBe("no-goal");
    expect(unluckyShown(key, { out: { blue: 1 } })).toBe("no-answer");
  });
});

describe("the answer", () => {
  test("from the key's start, every ball numbered, the blue one last, and the option 7 ringed", () => {
    expect(answerShown(key, { out: {} })).toEqual({
      faded: [...handful, "box-blue.1"],
      numbered: [...handful, "box-blue.1"],
      framed: ["box-blue.1", "option-7"],
    });
  });

  test("after the unluckiest handful, the balls out numbered first", () => {
    expect(answerShown(key, { out: { red: 4, yellow: 2 } })).toEqual({
      faded: ["box-blue.1"],
      numbered: [...handful, "box-blue.1"],
      framed: ["box-blue.1", "option-7"],
    });
  });

  test("once the bag has given the blue ball, the ball that helped numbered last", () => {
    expect(answerShown(bag, { out: { red: 4, blue: 1, yellow: 2 } })).toEqual({
      faded: [],
      numbered: [...handful, "box-blue.1"],
      framed: ["box-blue.1", "option-7"],
    });
    // The fork's option 4: red, green, white, red; the second red slot is the ball that had to match.
    expect(answerShown(fork, { out: { red: 2, green: 1, white: 1 }, chosen: null })).toEqual({
      faded: [],
      numbered: ["box-red.1", "box-green.1", "box-white.1", "box-red.2"],
      framed: ["box-red.2", "option-4"],
    });
    const each = sceneOf({
      bag: {
        look: "jar",
        balls: [
          { color: "red", count: 2 },
          { color: "blue", count: 1 },
        ],
      },
      goal: { sure: { each: true } },
    });
    expect(answerShown(each, { out: { red: 2, blue: 1 } })).toMatchObject({
      numbered: ["box-red.1", "box-red.2", "box-blue.1"],
      framed: ["box-blue.1"],
    });
  });

  test("of a wish of parts, the ball that helped its short part last, and no shorter handful", () => {
    const bag = named("sure-to-get-3-key-sure");
    const table = { out: { red: 6, blue: 2, green: 3 } };
    expect(answerShown(bag, table)).toEqual({
      faded: [],
      numbered: [...slots("red", 1, 6), "box-blue.1", ...slots("green", 1, 3), "box-blue.2"],
      framed: ["box-blue.2"],
    });
    expect(answerShown(bag, { out: { red: 1, blue: 4, green: 3 } })).toBe("other-handful");
    const riddle = named("sure-to-get-3-riddle");
    expect(answerShown(riddle, { chosen: null })).toMatchObject({
      framed: ["box-pink.3", "option-10"],
    });
  });

  test("of the most balls without it, the option of one less", () => {
    const unlucky = named("boxes-unlucky-key");
    expect(answerShown(unlucky, { out: {} })).toMatchObject({ framed: ["box-blue.1", "option-6"] });
  });

  test("where the bag keeps it to the last ball, every ball numbered and the short box ringed", () => {
    expect(answerShown(never, { out: { yellow: 2 } })).toEqual({
      faded: [...slots("yellow", 3, 6), "box-red.1"],
      numbered: [...slots("yellow", 1, 6), "box-red.1"],
      framed: ["box-red"],
    });
    const options = [
      { id: "6", label: "6" },
      { id: "7", label: "7" },
    ];
    const unlucky = sceneOf({
      ...namedInput(never),
      options,
      moves: ["out", "choose"],
      goal: { unlucky: { k: 2, of: "red" } },
    });
    expect(answerShown(unlucky, { out: {}, chosen: null })).toMatchObject({
      framed: ["box-red", "option-7"],
    });
  });

  test("is refused with no goal and on a handful the worst luck does not reach", () => {
    expect(answerShown(named("boxes-look"), {})).toBe("no-goal");
    expect(answerShown(key, { out: { blue: 1 } })).toBe("other-handful");
    // Two of any one colour from 3 red and 3 blue: three balls, all red, hold it with one to spare.
    const anyTwo = sceneOf({
      bag: {
        look: "jar",
        balls: [
          { color: "red", count: 3 },
          { color: "blue", count: 3 },
        ],
      },
      goal: { sure: { k: 2 } },
    });
    expect(answerShown(anyTwo, { out: { red: 3 } })).toBe("other-handful");
    expect(answerShown(anyTwo, { out: { red: 2, blue: 1 } })).toMatchObject({
      numbered: ["box-red.1", "box-blue.1", "box-red.2"],
      framed: ["box-red.2"],
    });
    expect(answerShown(bag, { out: { red: 4, blue: 2, yellow: 2 } })).toBe("other-handful");
  });
});

/** A scene's bag as a scene's input, to give it other members. */
function namedInput(scene: Scene): { bag: unknown } {
  return { bag: { look: scene.look, balls: scene.balls } };
}

test("two showings together: every slot faded and part ringed once, the later's numbers", () => {
  const unlucky = unluckyShown(key, { out: {} }) as Showing;
  const answer = answerShown(key, { out: {} }) as Showing;
  expect(joined(unlucky, answer)).toEqual(answer);
  expect(joined(answer, unlucky)).toEqual(answer);
});

describe("what a showing lays", () => {
  test("a faded ball in each slot it fades, a badge for each number, and its rings", () => {
    const l = layout(key, PANEL);
    const laid = shownLaid(l, answerShown(key, { out: { red: 4, yellow: 2 } }) as Showing);
    expect(laid.stamps.map((s) => s.look)).toEqual(["thing faded"]);
    const blue = l.boxes.find((b) => b.color === "blue")?.slots[0];
    expect(laid.stamps[0]?.box).toEqual(blue);
    expect(laid.figures.flatMap((f) => (f.el === "text" ? [f.text] : []))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
    ]);
    expect(laid.marks).toEqual([
      { id: "box-blue.1", kind: "answer" },
      { id: "option-7", kind: "answer" },
    ]);
    expect(shownLaid(l, { ...NOTHING, faded: ["box-green.1"], numbered: ["box-green.1"] })).toEqual(
      { figures: [], stamps: [], marks: [] },
    );
  });

  test("every figure within the panel, on every vector at every width and state it reaches", () => {
    let laid = 0;
    for (const { file, scene, states } of vectors) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const state of states as State[]) {
          for (const showing of [unluckyShown(scene, state), answerShown(scene, state)]) {
            if (typeof showing === "string") continue;
            const { figures, stamps } = shownLaid(l, showing);
            for (const f of figures) {
              const b = bounds(f);
              expect(b.x0 >= -0.01 && b.y0 >= -0.01, file).toBe(true);
              expect(b.x1 <= l.width + 0.01 && b.y1 <= l.height + 0.01, file).toBe(true);
            }
            expect(stamps.length, file).toBe(showing.faded.length);
            laid += 1;
          }
        }
      }
    }
    expect(laid).toBeGreaterThan(300);
  }, 60_000);
});

describe("what a showing says", () => {
  test("a slot to come, its number and the answer, after what the state says, in both languages", () => {
    const l = layout(key, PANEL);
    const state = { out: { red: 4, yellow: 2 } };
    const showing = answerShown(key, state) as Showing;
    const look = (lang: "en" | "ru", id: string) =>
      shownSaid(partsOf(l, key, state, lang), showing, lang).find((p) => p.id === id)?.look;
    expect(look("en", "box-blue.1")).toBe("empty, would come, number 7, answer");
    expect(look("en", "box-red.2")).toBe("filled, number 2");
    expect(look("en", "option-7")).toBe("answer");
    expect(look("en", "box-blue.2")).toBe("empty");
    expect(look("ru", "box-blue.1")).toBe("пусто, придёт, номер 7, ответ");
  });
});
