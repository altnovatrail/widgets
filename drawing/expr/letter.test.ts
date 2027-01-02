// The panel of expr with a letter, in Node: every box, line, sign and card of every scene vector
// within the panel, apart and a finger's size, from the narrowest phone's panel to an iPad's; the
// lesson's panels within their steps; the line over the picture in both languages; what a box named,
// made, wrong or shown draws; the number told beside another; the ends of two machines; what a tap
// acts on and does; the parts' words; and a hosted task's panel with no line.
import { describe, expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import type { Move, State } from "../../kinds/expr/kind.ts";
import type { LetterScene } from "../../kinds/expr/letterScene.ts";
import { overlap, within } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { wordsWidth } from "../line/words.ts";
import { refusedParts } from "../partsFit.fixture.ts";
import { PANEL, vectorsOf } from "../vectors.fixture.ts";
import { type LetterLayout, letterLayout } from "./letterLayout.ts";
import { bothShown, letterAnswer, letterRun } from "./letterShowings.ts";
import {
  answerCard,
  type LetterItem,
  type LetterOver,
  type LetterSeen,
  letterAct,
  letterAimed,
  letterItems,
  letterMoved,
  letterPartsOf,
  letterTargets,
  lineOf,
  putCard,
} from "./letterShown.ts";
import { exprText, refusalText } from "./letterText.ts";

const vectors = vectorsOf(new URL("../../kinds/expr/vectors/", import.meta.url), expr).flatMap(
  ({ file, scene, states }) => (scene.mode === "letter" ? [{ file, scene, states }] : []),
);
const named = (name: string): LetterScene => {
  const found = vectors.find(({ file }) => file === `${name}.json`);
  if (found === undefined) throw new Error(`no vector ${name}`);
  return found.scene;
};

/** The narrowest phone's panel, the briefs', a phone's whole width, the change of sizes, the iPad's. */
const WIDTHS = [288, PANEL, 390, 480, 481, 640, 800];
const PLAIN: LetterOver = {
  lang: "en",
  chosen: undefined,
  showing: null,
  moves: true,
  refusal: "",
};

/** A test over every vector, whose count grows with the kind's scenes. */
const everyVector = { timeout: 60_000 };

const seenOf = (scene: LetterScene, ...moves: readonly Move[]): LetterSeen => {
  let state: State = expr.start(scene);
  for (const move of moves) {
    const played = expr.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    state = played.state;
  }
  return { scene, state };
};
const put = (number: number): Move => ({ put: { number } });
const rowTo = (count: number): Move[] => [
  { name: "tile-2" },
  ...Array.from(
    { length: count - 2 },
    (_, i): Move => ({
      add: [`tile-${i + 1}`, `tile-${i + 2}`],
    }),
  ),
];
const fork: Move[] = [{ build: "tile-1-2" }, { build: "tile-1-3" }, { build: "tile-2-2" }];

const drawnOf = (item: LetterItem) => ("roomed" in item ? item.roomed : item);
const itemsOf = (seen: LetterSeen, over: Partial<LetterOver> = {}, width = 640) =>
  letterItems(seen, letterLayout(seen.scene, width), { ...PLAIN, ...over });
/** The texts a view lays whose look has every class named. */
const textsOf = (items: readonly LetterItem[], ...looks: readonly string[]): string[] =>
  items.flatMap((item) => {
    const drawn = drawnOf(item);
    const has = drawn.look.split(" ");
    return drawn.el === "text" && looks.every((look) => has.includes(look)) ? [drawn.text] : [];
  });
const framesOf = (items: readonly LetterItem[], look: string): number =>
  items.filter((item) => drawnOf(item).el === "rect" && drawnOf(item).look === look).length;

describe("the layout with a letter", () => {
  const roomsOf = (l: LetterLayout): Box[] => [
    ...(l.line === null ? [] : [l.line]),
    ...l.cells.map(({ box }) => box),
    ...l.ops.map(({ box }) => box),
    ...(l.sign === null ? [] : [l.sign]),
    ...l.cards.map(({ box }) => box),
  ];

  test(
    "keeps every part of every scene within the panel, a finger's size, none over another",
    everyVector,
    () => {
      for (const { file, scene } of vectors) {
        for (const width of WIDTHS) {
          const l = letterLayout(scene, width);
          const panel = { x: 0, y: 0, width: l.width, height: l.height };
          const rooms = roomsOf(l);
          rooms.forEach((room, i) => {
            const at = `${file} at ${width}: ${i}`;
            expect(within(room, panel), at).toBe(true);
            for (const other of rooms.slice(i + 1)) expect(overlap(room, other), at).toBe(false);
          });
          for (const { box } of [...l.cells, ...l.cards]) {
            expect(Math.min(box.width, box.height), `${file} at ${width}`).toBeGreaterThanOrEqual(
              24,
            );
          }
        }
      }
    },
  );

  test(
    "keeps every text of every state within its room, each readable, at every width",
    everyVector,
    () => {
      for (const { file, scene, states } of vectors) {
        const whole = {
          exprs: letterRun(scene).exprs,
          numbers: letterAnswer(scene).numbers,
          card: null,
        };
        for (const width of WIDTHS) {
          const l = letterLayout(scene, width);
          const panel = { x: 0, y: 0, width: l.width, height: l.height };
          for (const state of states) {
            for (const showing of [null, whole]) {
              for (const item of letterItems({ scene, state }, l, { ...PLAIN, showing })) {
                const drawn = drawnOf(item);
                const at = `${file} at ${width}: ${JSON.stringify(drawn)}`;
                const { x0, y0, x1, y1 } = bounds(drawn);
                const box = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
                if (drawn.el !== "text" || drawn.look !== "line") {
                  expect(within(box, panel), at).toBe(true);
                }
                if (drawn.el === "text") expect(drawn.size, at).toBeGreaterThanOrEqual(9);
              }
            }
          }
        }
      }
    },
  );

  test(
    "keeps the lesson's panels within a phone's steps and an iPad's, the undo's bar over them",
    everyVector,
    () => {
      for (const { file, scene } of vectors) {
        if (!file.startsWith("name-the-unknown-6-")) continue;
        const bar = scene.form === "machines" ? 0 : 44;
        const limit = file.includes("key") || file.includes("box") ? 310 : 350;
        expect(letterLayout(scene, 288).height + bar, file).toBeLessThanOrEqual(limit);
        expect(letterLayout(scene, 800).height + bar, file).toBeLessThanOrEqual(
          file.includes("riddle") ? 400 : 470,
        );
      }
    },
  );

  test("keeps the room of the cards a lesson's step hides, and none of a task's own or of the line there", () => {
    const wall = named("name-the-unknown-6-own-wall");
    const l = letterLayout(wall, PANEL);
    const step = letterLayout(wall, PANEL, ["box"]);
    expect([step.height, step.box, step.cards]).toEqual([l.height, null, []]);
    expect(letterLayout(wall, PANEL, ["box-8"]).cards.map(({ id }) => id)).toEqual([
      "box-11",
      "box-15",
      "box-22",
    ]);
    const task = letterLayout(wall, PANEL, ["box"], true, true);
    expect(task.line).toBeNull();
    const foot = Math.max(...task.cells.map(({ box }) => box.y + box.height));
    expect(task.cells[9 - 4]?.box.y).toBeLessThanOrEqual(6);
    expect(task.height - foot).toBeLessThanOrEqual(14);
    expect(textsOf(letterItems(seenOf(wall), task, PLAIN), "line")).toEqual([]);
  });

  test("starts and ends two machines under one another, however long each is", () => {
    const l = letterLayout(named("name-the-unknown-6-fork"), 288);
    const at = (id: string) => l.cells.find((cell) => cell.id === id)?.box.x;
    expect(at("tile-1-1")).toBe(at("tile-2-1"));
    expect(at("tile-1-3")).toBe(at("tile-2-2"));
  });

  test("widens the cards' cells for numbers of three digits and of four", () => {
    const wide = (box: readonly number[]) => {
      const read = expr.read({ letter: { row: [1, null, 1000] }, box });
      if (!read.ok || read.scene.mode !== "letter") throw new Error("no scene");
      return letterLayout(read.scene, 640).cards[0]?.box.width ?? 0;
    };
    expect(wide([5, 999])).toBeGreaterThan(wide([5, 99]));
    expect(wide([5, 1000])).toBeGreaterThan(wide([5, 999]));
  });
});

describe("the line over the picture", () => {
  const key = named("name-the-unknown-6-key");
  const riddle = named("name-the-unknown-6-riddle");
  const wall = named("name-the-unknown-6-own-wall");
  const two = named("name-the-unknown-6-fork");
  const said = (seen: LetterSeen, over: Partial<LetterOver> = {}) =>
    (["en", "ru"] as const).map((lang) => lineOf(seen, { ...PLAIN, ...over, lang }));

  test("says what a tap does next", () => {
    expect(said(seenOf(key))).toEqual([
      "Tap an empty box to name it x.",
      "Назови x: нажми на пустое окошко.",
    ]);
    expect(said(seenOf(wall))).toEqual([
      "Tap an empty brick to name it x.",
      "Назови x: нажми на пустой кирпич.",
    ]);
    expect(said(seenOf(key, ...rowTo(3)))).toEqual([
      "Tap two boxes to add them.",
      "Нажми на два окошка, чтобы сложить.",
    ]);
    expect(said(seenOf(wall, { name: "brick-1-2" }))[0]).toBe(
      "Tap two bricks side by side to add.",
    );
    expect(said(seenOf(key, ...rowTo(3)), { chosen: "tile-3" })).toEqual([
      "5 + x and which other?",
      "5 + x и что ещё?",
    ]);
    expect(said(seenOf(two))).toEqual(["Tap the next empty box.", "Нажми на следующее окошко."]);
  });

  test("says nothing to do where the taps are not the learner's, but what has come out", () => {
    expect(said(seenOf(key), { moves: false })).toEqual(["", ""]);
    expect(textsOf(itemsOf(seenOf(key), { moves: false }), "line")).toEqual([]);
    expect(said(seenOf(two, ...fork.slice(0, 2)), { moves: false })).toEqual(["", ""]);
    expect(said(seenOf(key, ...rowTo(6)), { moves: false })[0]).toBe(
      "Last box: 15 + 5x. Told: 50.",
    );
  });

  test("says the amount two ways, and what a number makes of both", () => {
    expect(said(seenOf(key, ...rowTo(6)))[1]).toBe("В последнем 15 + 5x. Сказано: 50.");
    expect(said(seenOf(key, ...rowTo(6), put(9)))).toEqual([
      "With 9 for x the last box is 60, not 50.",
      "9 вместо x: в последнем 60, а не 50.",
    ]);
    expect(said(seenOf(key, ...rowTo(6), put(7)))).toEqual([
      "With 7 for x the last box is 50, as told.",
      "7 вместо x: в последнем 50, как сказано.",
    ]);
    expect(said(seenOf(riddle, ...rowTo(3), put(4)))).toEqual([
      "4 for x, everywhere.",
      "4 вместо x везде.",
    ]);
    expect(said(seenOf(two, ...fork))).toEqual([
      "2x + 5 and x + 17: the same amount.",
      "2x + 5 и x + 17: одно и то же число.",
    ]);
    expect(said(seenOf(two, ...fork, put(4)))).toEqual([
      "With 4 for x: 13 and 21, not the same.",
      "4 вместо x: 13 и 21, числа разные.",
    ]);
    expect(said(seenOf(two, ...fork, put(12)))).toEqual([
      "With 12 for x: 29 and 29, the same.",
      "12 вместо x: 29 и 29, одно и то же.",
    ]);
  });

  test("says what came out, or the way back, where a wrong box named leaves one empty for good", () => {
    const beside = seenOf(riddle, { name: "tile-3" }, { add: ["tile-1", "tile-3"] });
    expect(said(beside)).toEqual(["Last box: 2 + x. Told: 12.", "В последнем 2 + x. Сказано: 12."]);
    expect(said(seenOf(wall, { name: "brick-2-1" }))).toEqual([
      "Nothing left to add: undo a step.",
      "Складывать нечего: отмени шаг.",
    ]);
  });

  test("says why a tap was refused, in place of what comes next", () => {
    const why = (reason: string) =>
      (["en", "ru"] as const).map((lang) => refusalText(reason, "n", lang));
    expect(why("no-letter")).toEqual(["First name a box n.", "Сначала назови n."]);
    expect(why("too-large")).toEqual(["Too large a sum for a box here.", "Слишком большая сумма."]);
    expect(why("built")).toEqual(["This cannot be done here.", "Здесь так нельзя."]);
    const refused = itemsOf(seenOf(riddle), { refusal: "First name a box x." });
    expect(textsOf(refused, "line")).toEqual(["First name a box x."]);
  });

  test("is no wider than a phone's panel, in either language", everyVector, () => {
    for (const { file, scene, states } of vectors) {
      for (const state of states) {
        for (const line of said({ scene, state })) {
          // The panel squeezes a wider face; a tenth of it is not seen.
          expect(wordsWidth(line, 14), `${file}: ${line}`).toBeLessThanOrEqual(280 * 1.1);
        }
      }
    }
  });
});

describe("what a state with a letter draws", () => {
  const key = named("name-the-unknown-6-key");
  const wall = named("name-the-unknown-6-own-wall");
  const two = named("name-the-unknown-6-fork");

  test("writes an expression by its two counts, the letter first in a machine", () => {
    const text = (ones: number, letters: number) => [
      exprText({ ones, letters }, key),
      exprText({ ones, letters }, two),
    ];
    expect(text(5, 2)).toEqual(["5 + 2x", "2x + 5"]);
    expect(text(0, 1)).toEqual(["x", "x"]);
    expect(text(4, 0)).toEqual(["4", "4"]);
    expect(text(0, 0)).toEqual(["0", "0"]);
  });

  test("lays the boxes made, their ones over their letters, and the numbers once one is put", () => {
    const start = itemsOf(seenOf(key));
    expect(framesOf(start, "tile place")).toBe(5);
    expect(framesOf(start, "number none")).toBe(4);
    expect(textsOf(start, "given")).toEqual(["5", "50"]);
    const made = itemsOf(seenOf(key, ...rowTo(4)));
    expect(textsOf(made, "held")).toEqual(["5", "x", "5", "x", "5", "2x"]);
    expect(textsOf(made, "held", "letters")).toEqual(["x", "x", "2x"]);
    expect(textsOf(made, "seam")).toEqual(["+", "+"]);
    expect(framesOf(made, "tint")).toBe(3);
    const numbers = itemsOf(seenOf(key, ...rowTo(6), put(7)));
    expect(textsOf(numbers, "filled")).toEqual(["7", "12", "19", "31"]);
    expect(textsOf(numbers, "same")).toEqual(["50"]);
  });

  test("writes the number told beside another that came out: on two lines of a box, on one of a brick", () => {
    expect(textsOf(itemsOf(seenOf(key, ...rowTo(6), put(9))), "unlike")).toEqual(["60", "≠ 50"]);
    const top: Move[] = [
      { name: "brick-1-2" },
      { add: ["brick-1-1", "brick-1-2"] },
      { add: ["brick-1-2", "brick-1-3"] },
      { add: ["brick-2-1", "brick-2-2"] },
    ];
    const made = itemsOf(seenOf(wall, ...top, put(22)));
    expect(textsOf(made, "unlike")).toEqual(["52 ≠ 30"]);
    // A brick of a number alone says it once.
    expect(textsOf(made, "held")).toEqual(["x", "3 + x", "5 + x", "8 + 2x"]);
  });

  test("lays the ends of two machines alike or not once both are made", () => {
    const sign = (...moves: readonly Move[]) => textsOf(itemsOf(seenOf(two, ...moves)), "sign")[0];
    expect(sign()).toBe("=");
    expect(sign(...fork)).toBe("=");
    expect(sign(...fork.slice(0, 2), put(4))).toBe("=");
    expect(sign(...fork, put(4))).toBe("≠");
    const made = itemsOf(seenOf(two, ...fork, put(12)));
    expect(textsOf(made, "sign", "same")).toEqual(["="]);
    expect(textsOf(made, "filled", "same")).toEqual(["29", "29"]);
    expect(textsOf(itemsOf(seenOf(two, ...fork, put(4))), "filled", "unlike")).toEqual([
      "13",
      "21",
    ]);
  });

  test("writes the solver's showings over what the learner has not made so", () => {
    const shown = (showing: LetterOver["showing"], ...moves: readonly Move[]) =>
      textsOf(itemsOf(seenOf(key, ...moves), { showing }), "shown");
    expect(shown(letterRun(key), ...rowTo(4))).toEqual(["10", "3x", "15", "5x"]);
    expect(shown(letterAnswer(key))).toEqual(["7"]);
    expect(shown(letterAnswer(named("name-the-unknown-6-key-fourth")))).toEqual(["5", "2x"]);
    const tile = letterAnswer(named("letter-wall-cases"));
    expect([...tile.numbers]).toEqual([["brick-2-1", 11]]);
    expect(letterAnswer(named("name-the-unknown-6-own-wall")).card).toBe("box-11");
    const both = bothShown(letterRun(key), letterAnswer(key));
    expect([both?.exprs.size, both?.numbers.size]).toEqual([5, 1]);
    expect(bothShown(undefined, letterAnswer(key))?.numbers.size).toBe(1);
    expect(bothShown()).toBeUndefined();
  });

  test("marks the card that answers only while a tap on it puts the answer in", () => {
    const riddle = named("name-the-unknown-6-riddle");
    const card = (...moves: readonly Move[]) =>
      answerCard(seenOf(riddle, ...moves), letterAnswer(riddle));
    expect(card()).toBeNull();
    expect(card({ name: "tile-2" })).toBe("box-5");
    expect(card({ name: "tile-2" }, put(4))).toBe("box-5");
    expect(card({ name: "tile-2" }, put(5))).toBeNull();
    const packs = named("name-the-unknown-6-own-packs");
    expect(answerCard(seenOf(packs), letterAnswer(packs))).toBe("box-7");
    expect(answerCard(seenOf(packs), null)).toBeNull();
  });
});

describe("the taps beside a letter", () => {
  const riddle = named("name-the-unknown-6-riddle");
  const wall = named("name-the-unknown-6-own-wall");
  const two = named("name-the-unknown-6-fork");
  const at = (seen: LetterSeen) =>
    letterTargets(seen, letterLayout(seen.scene, 640)).map((t) => t.id);
  const act = (seen: LetterSeen, id: string, chosen?: string) =>
    letterAct(seen, letterLayout(seen.scene, 640), id, chosen);

  test("name a box first, then add two, and put a number by its card", () => {
    const cards = ["box-4", "box-5", "box-6", "box-10"];
    expect(at(seenOf(riddle))).toEqual(["tile-2", "tile-3", ...cards]);
    expect(act(seenOf(riddle), "tile-2")).toEqual({ move: { name: "tile-2" } });
    const called = seenOf(riddle, { name: "tile-2" });
    expect(at(called)).toEqual(["tile-1", "tile-2", ...cards]);
    expect(act(called, "tile-1")).toEqual({ choose: "tile-1" });
    expect(act(called, "tile-1", "tile-1")).toEqual({ choose: null });
    expect(act(called, "tile-2", "tile-1")).toEqual({ move: { add: ["tile-1", "tile-2"] } });
    expect(act(called, "box-5", "tile-1")).toEqual({ move: { put: { number: 5 } } });
    // Nothing is left to add once the last box is made.
    expect(at(seenOf(riddle, ...rowTo(4)))).toEqual(cards);
  });

  test("begin anew with a brick that does not touch the one chosen", () => {
    const called = seenOf(wall, { name: "brick-1-2" });
    expect(act(called, "brick-1-3", "brick-1-1")).toEqual({ choose: "brick-1-3" });
    expect(act(called, "brick-1-2", "brick-1-1")).toEqual({
      move: { add: ["brick-1-1", "brick-1-2"] },
    });
  });

  test("make the next box of either machine", () => {
    expect(at(seenOf(two))).toEqual(["tile-1-2", "tile-2-2"]);
    expect(act(seenOf(two), "tile-1-2")).toEqual({ move: { build: "tile-1-2" } });
    expect(at(seenOf(two, ...fork))).toEqual([]);
  });

  test("leave the keys on the part tapped, else on the machine's next box, else on the first", () => {
    const aimed = (seen: LetterSeen, id: string) =>
      letterAimed(seen, letterLayout(seen.scene, 640), id);
    expect(aimed(seenOf(riddle, { name: "tile-3" }), "tile-3")).toBe("tile-3");
    expect(aimed(seenOf(riddle, ...rowTo(4)), "tile-3")).toBe("box-4");
    expect(aimed(seenOf(two, { build: "tile-1-2" }), "tile-1-2")).toBe("tile-1-3");
    expect(aimed(seenOf(two, { build: "tile-2-2" }), "tile-2-2")).toBe("tile-1-2");
    expect(aimed(seenOf(two, ...fork), "tile-2-2")).toBeUndefined();
  });

  test("are marked for a lesson by the parts they land on, and the card put by its own", () => {
    expect(letterMoved({ name: "tile-2" })).toEqual(["tile-2"]);
    expect(letterMoved({ add: ["tile-1", "tile-2"] })).toEqual(["tile-1", "tile-2"]);
    expect(letterMoved({ build: "tile-1-2" })).toEqual(["tile-1-2"]);
    expect(letterMoved({ put: { number: 5 } })).toEqual(["box-5"]);
    expect(putCard(seenOf(riddle))).toBeNull();
    expect(putCard(seenOf(riddle, { name: "tile-2" }, put(5)))).toBe("box-5");
  });
});

describe("the parts beside a letter", () => {
  const partsOf = (seen: LetterSeen, over: Partial<LetterOver> = {}) =>
    letterPartsOf(seen, letterLayout(seen.scene, 640), { ...PLAIN, ...over });
  const said = (seen: LetterSeen, id: string, over: Partial<LetterOver> = {}) => {
    const part = partsOf(seen, over).find((p) => p.id === id);
    return part === undefined ? "" : [part.label, part.look].join(": ");
  };

  test("fit the platform's host at every state of every vector", everyVector, () => {
    for (const { file, scene, states } of vectors) {
      for (const width of [288, 800]) {
        const l = letterLayout(scene, width);
        for (const state of states) {
          expect(refusedParts(letterPartsOf({ scene, state }, l, PLAIN)), file).toEqual([]);
        }
      }
    }
  });

  test("say what each holds, comes to and is told, in both languages", () => {
    const key = named("name-the-unknown-6-key");
    const made = seenOf(key, ...rowTo(6), put(9));
    expect(said(seenOf(key), "tile-2")).toBe("Box 2: empty");
    expect(said(seenOf(key), "tile-6")).toBe("Box 6: empty, told 50");
    expect(said(made, "tile-1")).toBe("Box 1: 5");
    expect(said(made, "tile-4", { chosen: "tile-4" })).toBe("Box 4: 5 + 2x, comes to 23, chosen");
    expect(said(made, "tile-6")).toBe("Box 6: 15 + 5x, told 50, comes to 60, not as told");
    expect(said(made, "tile-3", { lang: "ru" })).toBe("Окошко 3: 5 + x, выходит 14");
    expect(said(seenOf(key), "tile-3", { showing: letterRun(key) })).toBe(
      "Box 3: empty, shown 5 + x",
    );
    expect(said(seenOf(key), "tile-2", { showing: letterAnswer(key) })).toBe(
      "Box 2: empty, shown 7",
    );
    const wall = named("name-the-unknown-6-own-wall");
    expect(said(seenOf(wall), "brick-2-1")).toBe("Brick 1 of row 2 from the bottom: empty");
    expect(said(seenOf(wall), "brick-2-1", { lang: "ru" })).toBe("Кирпич 1 в ряду 2 снизу: пусто");
    expect(said(seenOf(wall, { name: "brick-1-2" }, put(8)), "box-8")).toBe(
      "8: in place of the letter",
    );
    const two = named("name-the-unknown-6-fork");
    expect(said(seenOf(two), "tile-1-1")).toBe("Machine 1, tile 1: x");
    expect(said(seenOf(two), "op-1-1")).toBe("Machine 1: multiplies by 2: ");
    expect(said(seenOf(two), "op-2-1", { lang: "ru" })).toBe("Машина 2: прибавляет 17: ");
    expect(said(seenOf(two), "tile-2-1", { lang: "ru" })).toBe("Машина 2, окошко 1: x");
  });
});
