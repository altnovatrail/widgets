// What the panel of dots lays of a text of digits and signs: the brief's sizes on a phone's panel
// and on the test host's, a digit's bands that meet only at a corner and a sign's that share its
// square, a stick lifted by a tap and put back by another, the empty places of its number dashed
// while it is lifted and a tap there that moves it, no tap on a sign or where the scene plays no
// move, the learner's undo and reset over a text whose sticks move, the row of options of sums, the words
// in both languages, how long a text keeps its taps on a phone, and, on every scene vector of
// digits at every width, every state it reaches and every stick lifted, every part within the
// panel, each ID once, every outline held to the test host's reading and every target a finger's
// size.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { State } from "../../kinds/dots/kind.ts";
import { overlap as polygonsOverlap } from "../../template/outline.ts";
import type { Box } from "../frame.ts";
import { type Target, tapSaid, targets } from "./gesture.ts";
import { type Layout, layout } from "./layout.ts";
import { markFigures } from "./marks.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { placeFigures } from "./sticks.ts";
import { type LaidSpot, stepFor, TEXT_MOST, textFigures, undoes } from "./symbols.ts";
import {
  expectOutlines,
  PANEL,
  sceneOf,
  sticksNamed,
  textNamed,
  textVectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const fork = textNamed("matchsticks-lesson-fork");
const five = textNamed("matchsticks-lesson-fork-five");
const fix = textNamed("matchsticks-two-plus-five-fix");
const sum = textNamed("matchsticks-sum-answer-fix");

type Scene = typeof fork;

const textOf = (l: Layout) => l.text as NonNullable<Layout["text"]>;
const spot = (l: Layout, part: string): LaidSpot =>
  textOf(l).spots.find((s) => s.part === part) as LaidSpot;
const lyingOf = (scene: Scene, state: State) =>
  heldOf(scene, state).text.map((symbol) => symbol.held);
const partsAt = (
  l: Layout,
  scene: Scene,
  state: State,
  lifted?: string,
  lang: "en" | "ru" = "en",
) => {
  const held = heldOf(scene, state);
  return shownParts(l, held, stateLaid(l, held, lifted), lang);
};
const targetsAt = (l: Layout, scene: Scene, state: State, lifted?: string) =>
  targets(scene, l, null, lyingOf(scene, state), lifted);

describe("the brief's sizes", () => {
  test("one digit on a phone's panel at a step of 88, its sticks 80 long, and 144 on an iPad", () => {
    const l = layout(fork, PANEL);
    const t = textOf(l);
    expect(t.step).toBe(TEXT_MOST.phone);
    const [body, head] = placeFigures(t, spot(l, "s1:top"), true);
    expect(body).toMatchObject({ el: "rect", look: "stick", width: 80, height: 6 });
    expect(head).toMatchObject({ el: "circle", look: "stick-head" });
    expect(t.symbols[0]?.box).toEqual({ x: (PANEL - 112) / 2, y: 6, width: 112, height: 200 });
    expect(textOf(layout(fork, 640)).step).toBe(TEXT_MOST.ipad);
  });

  test("a sum of five symbols on a phone's panel at a step of 40: every band 24 by 24, signs 32 wide", () => {
    const l = layout(fix, PANEL);
    const t = textOf(l);
    expect(t.step).toBe(40);
    expect(t.box.width).toBeLessThanOrEqual(PANEL - 8);
    for (const s of t.spots.filter((s) => t.symbols[s.symbol]?.number !== null)) {
      expect(Math.min(s.box.width, s.box.height), s.part).toBeCloseTo(24);
    }
    expect(t.symbols[1]?.box.width).toBeCloseTo(32);
    expect(placeFigures(t, spot(l, "s1:top"), true)[0]).toMatchObject({ width: 32 });
    expect(l.moves).toBe(true);
  });

  test("lays the row of options under the text past its hairline", () => {
    const l = layout(fix, PANEL);
    expect(l.box?.box.y).toBeGreaterThan(textOf(l).bottom);
  });
});

describe("the bands", () => {
  test("of a digit meet only at a corner, and a sign's share its square or its line, apart from the digits'", () => {
    for (const scene of [fix, sum, textNamed("dots-digits-cases")]) {
      const spots = textOf(layout(scene, PANEL)).spots;
      for (const [i, a] of spots.entries()) {
        for (const b of spots.slice(i + 1)) {
          for (const p of a.outline) {
            for (const q of b.outline) {
              expect(polygonsOverlap(p, q), `${a.part} ${b.part}`).toBe(false);
            }
          }
        }
      }
    }
  });
});

describe("a tap on a text", () => {
  const l = layout(five, PANEL);
  const start = {
    symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] },
    moves: 0,
  };

  test("lifts a stick of a digit: every stick a target, top to bottom, none of them a move", () => {
    const list = targetsAt(l, five, start);
    expect(list.map((t) => [t.id, t.lift, t.move])).toEqual([
      ["s1:top", "s1:top", undefined],
      ["s1:upper-right", "s1:upper-right", undefined],
      ["s1:middle", "s1:middle", undefined],
      ["s1:lower-right", "s1:lower-right", undefined],
      ["s1:bottom", "s1:bottom", undefined],
    ]);
    expect(list[0]?.shape).toEqual(spot(l, "s1:top").outline[0]);
  });

  test("while one is lifted, moves it to an empty place of its number, after every stick, a tap on a stick lifting it or another", () => {
    const list = targetsAt(l, five, start, "s1:upper-right");
    expect(list.map((t) => [t.id, t.move ?? t.lift])).toEqual([
      ["s1:top", "s1:top"],
      ["s1:upper-right", "s1:upper-right"],
      ["s1:middle", "s1:middle"],
      ["s1:lower-right", "s1:lower-right"],
      ["s1:bottom", "s1:bottom"],
      ["s1:upper-left", { move: { from: "s1:upper-right", to: "s1:upper-left" } }],
      ["s1:lower-left", { move: { from: "s1:upper-right", to: "s1:lower-left" } }],
    ]);
    // Each stick keeps its place in the keys' order as one is lifted.
    expect(list.slice(0, 5)).toEqual(targetsAt(l, five, start));
  });

  test("says both digits of a number after a stick moved from one to the other", () => {
    const nineteen = textNamed("matchsticks-nineteen-new-number");
    const l2 = layout(nineteen, PANEL);
    const begin = { chosen: null };
    const put = targetsAt(l2, nineteen, begin, "s2:upper-right").find(
      (t) => t.id === "s1:top",
    ) as Target;
    expect(put.move).toEqual({ move: { from: "s2:upper-right", to: "s1:top" } });
    const after = {
      symbols: {
        s1: ["lower-right", "top", "upper-right"],
        s2: ["bottom", "lower-right", "middle", "top", "upper-left"],
      },
      moves: 1,
      chosen: null,
    };
    expect(tapSaid(put, partsAt(l2, nineteen, after), undefined, "en")).toBe(
      "Digit 1, reads 7; Digit 2, reads 5",
    );
  });

  test("says the stick lifted, and after a move the symbol it was put on and what it reads as", () => {
    const lift = targetsAt(l, five, start)[1] as Target;
    expect(tapSaid(lift, partsAt(l, five, start, "s1:upper-right"), undefined, "en")).toBe(
      "Stick s1:upper-right, lifted",
    );
    expect(tapSaid(lift, partsAt(l, five, start), undefined, "en")).toBe("Stick s1:upper-right");
    const put = targetsAt(l, five, start, "s1:upper-right").find(
      (t) => t.id === "s1:upper-left",
    ) as Target;
    const after = {
      symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-left"] },
      moves: 1,
    };
    expect(tapSaid(put, partsAt(l, five, after), undefined, "en")).toBe("Digit 1, reads 5");
    const ru = partsAt(l, five, after, "s1:upper-left", "ru");
    expect(ru.find((p) => p.id === "s1")).toMatchObject({
      label: "Цифра 1",
      look: "читается как 5",
    });
    expect(ru.find((p) => p.id === "s1:upper-left")).toMatchObject({
      label: "Место s1:upper-left",
      look: "поднята",
    });
    expect(ru.find((p) => p.id === "s1:upper-right")?.look).toBe("пусто");
  });

  test("names a symbol that reads as no digit, a stick laid where the text left none, and a sign", () => {
    const none = { symbols: { s1: ["bottom", "lower-left", "lower-right", "top", "upper-right"] } };
    const parts = partsAt(layout(fork, PANEL), fork, { ...none, moves: 1 });
    expect(parts.find((p) => p.id === "s1")?.look).toBe("no digit");
    expect(parts.find((p) => p.id === "s1:lower-right")).toMatchObject({
      label: "Place s1:lower-right",
      look: "stick laid",
    });
    const signs = partsAt(layout(fix, PANEL), fix, {});
    expect(signs.find((p) => p.id === "s2")).toMatchObject({ label: "Sign 2", look: "reads +" });
    const minus = partsAt(layout(fix, PANEL), fix, {
      symbols: { s2: ["across"] },
      moves: 1,
    });
    expect(minus.find((p) => p.id === "s2")?.look).toBe("reads -");
    const broken = partsAt(layout(fix, PANEL), fix, { symbols: { s4: ["upper"] }, moves: 1 });
    expect(broken.find((p) => p.id === "s4")?.look).toBe("no sign");
  });

  test("never lands on a sign's stick, nor on an empty place of another number", () => {
    const l4 = layout(sum, 640);
    const list = targetsAt(l4, sum, { chosen: null }, "s5:lower-left");
    const ids = list.map((t) => t.id);
    expect(ids.some((id) => id.startsWith("s2:") || id.startsWith("s4:"))).toBe(false);
    // The 4 is of another number than the 6: its sticks lift, its empty places take no tap.
    expect(ids).toContain("s1:upper-left");
    expect(ids).not.toContain("s1:top");
    expect(ids).toContain("s5:upper-right");
    expect(ids.filter((id) => id.startsWith("box-"))).toHaveLength(5);
  });

  test("is no target where the scene plays no move, or plays lay alone", () => {
    for (const name of ["matchsticks-shirt-number", "dots-digits-lay"]) {
      const scene = textNamed(name);
      const l2 = layout(scene, 640);
      expect(l2.moves, name).toBe(false);
      expect(
        targetsAt(l2, scene, {}).filter((t) => t.id.startsWith("s")),
        name,
      ).toEqual([]);
    }
  });
});

describe("what a state lays", () => {
  const l = layout(five, PANEL);
  const t = textOf(l);
  const lying = lyingOf(five, {});

  test("a stick on each place that holds one, and nothing dashed while none is lifted", () => {
    const figures = textFigures(t, lying, undefined);
    expect(figures.filter((d) => d.look === "stick")).toHaveLength(5);
    expect(figures.filter((d) => d.look === "empty-place")).toHaveLength(0);
    expect(figures.filter((d) => d.look === "lifted")).toHaveLength(0);
  });

  test("the stick lifted on its disc, first, and its number's empty places dashed", () => {
    const figures = textFigures(t, lying, "s1:upper-right");
    expect(figures[0]).toMatchObject({ el: "circle", look: "lifted" });
    expect(figures.filter((d) => d.look === "empty-place")).toHaveLength(2);
    const laid = stateLaid(l, heldOf(five, {}), "s1:upper-right");
    expect(laid.sticks).toEqual(figures);
    expect(laid.lifted).toBe("s1:upper-right");
  });

  test("a lesson's ring on a symbol round its box, and on an empty place along its band", () => {
    const parts = partsAt(l, five, {});
    const [ring, place] = markFigures(
      [
        { id: "s1", kind: "lesson" },
        { id: "s1:lower-left", kind: "lesson" },
      ],
      parts,
      l,
      l.height,
    );
    expect(ring).toMatchObject({ el: "rect", look: "mark lesson" });
    expect(place).toMatchObject({ el: "path", look: "mark lesson" });
  });
});

describe("the row of options of sums", () => {
  test("lays each sum in a cell as wide as its words, chosen by its ID, two lines on a phone", () => {
    const l = layout(sum, PANEL);
    expect(l.items.map((item) => item.thing)).toEqual(["s1", "s2", "s3", "s4", "s5"]);
    expect(l.sums.map((s) => (s.words.el === "text" ? s.words.text : ""))).toEqual([
      "1+5=6",
      "4+5=9",
      "4+2=6",
      "3+3=6",
      "4+5=8",
    ]);
    const lines = new Set(l.items.map((item) => item.box.y));
    expect(lines.size).toBe(2);
    for (const item of l.items)
      expect(within(item.box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
    expect(new Set(layout(sum, 640).items.map((item) => item.box.y)).size).toBe(1);
    const parts = partsAt(l, sum, { chosen: "s2" });
    expect(parts.find((p) => p.id === "box-s2")).toMatchObject({
      label: "Options: 4+5=9",
      look: "chosen",
    });
    const choose = targetsAt(l, sum, {}).find((t) => t.id === "box-s2");
    expect(choose?.move).toEqual({ choose: "s2" });
  });

  test("writes a minus as the sign of arithmetic", () => {
    const scene = sceneOf({
      text: "5-2=3",
      box: [
        { id: "a", sum: "5-2=3" },
        { id: "b", sum: "5-3=3" },
      ],
      operations: { choose: {} },
    });
    const words = layout(scene, PANEL).sums.map((s) => (s.words.el === "text" ? s.words.text : ""));
    expect(words).toEqual(["5−2=3", "5−3=3"]);
  });
});

test("lays undo and reset over a text whose sticks the learner moves, and over no other scene", () => {
  expect(undoes(fork)).toBe(true);
  expect(undoes(five)).toBe(true);
  // A text too long for a finger's taps keeps the bar: it comes and goes with the scene alone.
  expect(undoes(sceneOf({ text: "12345678", operations: { move: {} } }))).toBe(true);
  // A text whose sticks only the tutor lays, one with no move, and a lattice that lays sticks.
  expect(undoes(textNamed("dots-digits-lay"))).toBe(false);
  expect(undoes(textNamed("matchsticks-shirt-number"))).toBe(false);
  expect(undoes(sceneOf({ text: "5" }))).toBe(false);
  expect(undoes(sticksNamed("matchsticks-lesson-key"))).toBe(false);
});

describe("how long a text keeps its taps", () => {
  const taps = (text: string, width: number) =>
    layout(sceneOf({ text, operations: { move: {} } }), width).moves;

  test("on a phone's panel: four digits, or three beside two signs; no text of six symbols", () => {
    for (const text of ["2", "19", "1234", "2+5=8", "12+8", "10-3"])
      expect(taps(text, PANEL), text).toBe(true);
    for (const text of ["12345", "12+34", "12+8=20", "12+18=30", "12345678"]) {
      expect(taps(text, PANEL), text).toBe(false);
    }
  });

  test("on the test host's: every text but eight digits", () => {
    for (const text of ["12+8=20", "12+18=30", "1234567"]) expect(taps(text, 640), text).toBe(true);
    expect(taps("12345678", 640)).toBe(false);
  });

  test("shows no stick lifted on a panel narrowed past its taps", () => {
    const scene = sceneOf({ text: "12+18=30", operations: { move: {} } });
    const lifted = (width: number) => {
      const l = layout(scene, width);
      return stateLaid(l, heldOf(scene, {}), "s1:upper-right");
    };
    expect(lifted(640).lifted).toBe("s1:upper-right");
    expect(lifted(640).sticks.some((d) => d.look === "lifted")).toBe(true);
    expect(lifted(PANEL).lifted).toBeUndefined();
    expect(lifted(PANEL).sticks.some((d) => d.look === "lifted" || d.look === "empty-place")).toBe(
      false,
    );
  });

  test("lays a text too long for a finger smaller, within the panel", () => {
    for (const text of ["12+18=30", "12345678"]) {
      const scene = sceneOf({ text });
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        expect(textOf(l).box.width, `${text} at ${width}`).toBeLessThanOrEqual(width - 8 + 1e-9);
        expect(textOf(l).box.x, `${text} at ${width}`).toBeGreaterThanOrEqual(4 - 1e-9);
      }
    }
    expect(stepFor({ digits: 8, signs: 0 }, 284, 220, 88)).toBe(20);
  });
});

describe("every scene vector of digits", () => {
  const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;

  test("lays every part within the panel, each ID once, every outline as the host reads it, every target a finger's size", () => {
    for (const { file, scene, states } of textVectors) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const state of states) {
          const lying = lyingOf(scene, state);
          const lifts = [undefined, ...(l.text?.spots ?? []).map((s) => s.part)];
          for (const lifted of lifts) {
            const at = `${file} at ${width}, ${lifted ?? "none"} lifted`;
            const held = heldOf(scene, state);
            const laid = stateLaid(l, held, lifted);
            const parts = shownParts(l, held, laid, "en");
            const panel: Box = { x: 0, y: 0, width, height: laid.height };
            const ids = parts.map((p) => p.id);
            expect(new Set(ids).size, at).toBe(ids.length);
            for (const part of parts) {
              expect(part.id, at).toMatch(ID);
              expect(within(part.box, panel), `${at}: ${part.id}`).toBe(true);
            }
            expectOutlines(parts, at);
            for (const t of targets(scene, l, null, lying, lifted)) {
              expect(Math.min(t.box.width, t.box.height), `${at}: ${t.id}`).toBeGreaterThanOrEqual(
                24 - 1e-9,
              );
            }
          }
        }
      }
    }
  }, 60_000);

  test("that moves a stick keeps its taps at the test host's width, and on a phone's panel every one of the lesson and the topic", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of textVectors) {
      if (!scene.plays.has("move")) continue;
      expect(layout(scene, 640).moves, file).toBe(true);
      if (file.startsWith("matchsticks-")) expect(layout(scene, PANEL).moves, file).toBe(true);
    }
    // The kind's cases, a sum of seven symbols, are laid smaller on a phone.
    expect(layout(textNamed("dots-digits-cases"), PANEL).moves).toBe(false);
  });
});

describe("a stick that goes across the text", () => {
  const key = textNamed("matchsticks-3-key");
  const l = layout(key, PANEL);
  const start = dots.start(key);
  const on = (list: readonly Target[], id: string) => list.find((t) => t.id === id) as Target;

  test("goes by a tap on a stick and one on the whole square of a minus, whose stick is its last", () => {
    expect(on(targetsAt(l, key, start), "s2")).toMatchObject({ refused: "last-stick" });
    expect(on(targetsAt(l, key, start), "s4")).toMatchObject({ refused: "equals-stays" });
    const list = targetsAt(l, key, start, "s1:upper-left");
    expect(on(list, "s2:upright").move).toEqual({
      move: { from: "s1:upper-left", to: "s2:upright" },
    });
    // An empty place of another number takes it too.
    expect(on(list, "s5:middle").move).toBeDefined();
  });

  test("is lifted off a plus by its upright alone, which leaves a minus", () => {
    const made = dots.play(
      key,
      start,
      { move: { from: "s1:upper-left", to: "s2:upright" } },
      { version: 0, seed: "0" },
    );
    if (!made.ok) throw new Error(made.reason);
    expect(on(targetsAt(l, key, made.state), "s2:upright").lift).toBe("s2:upright");
    const said = tapSaid(
      on(targetsAt(l, key, start, "s1:upper-left"), "s2:upright"),
      partsAt(l, key, made.state),
      undefined,
      "en",
    );
    expect(said).toMatch(/Sign 2.*; Digit 1, reads 3/);
  });

  test("dashes every empty place it may go to, a minus's too", () => {
    const lying = lyingOf(key, start);
    const dashed = textFigures(textOf(l), lying, "s1:upper-left").filter((figure) =>
      figure.look.includes("place"),
    );
    const own = textFigures(textOf(layout(five, PANEL)), lyingOf(five, dots.start(five)), "s1:top");
    expect(dashed.length).toBeGreaterThan(own.filter((f) => f.look.includes("place")).length);
  });

  test("is laid by an option where it would lie, over a ghost where it lay", () => {
    const riddle = textNamed("matchsticks-3-fork");
    const sticks = [{ from: "s1:lower-left", to: "s1:middle" }];
    const played = dots.play(
      riddle,
      dots.start(riddle),
      { suppose: { sticks } },
      {
        version: 0,
        seed: "0",
      },
    );
    if (!played.ok) throw new Error(played.reason);
    const panel = layout(riddle, PANEL);
    const laid = stateLaid(panel, heldOf(riddle, played.state));
    expect(laid.sticks.some((figure) => figure.look.endsWith(" supposed"))).toBe(true);
    const parts = partsAt(panel, riddle, played.state);
    expect(parts.find((part) => part.id === "s1")?.look).toBe("reads 9");
  });
});
