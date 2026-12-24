// What a tap means on the panel of cipher: the targets in the keys' order, a slot chosen, let go
// and moved, a line that fills the slot chosen or with none asks for a slot first, a thing chosen,
// a thing of a box that takes no tap, every move of every vector a tap a lesson's next tap marks,
// the words after a tap in both languages, to a screen reader and on the line under the panel; and
// the marks over the panel, each drawn round its part.
import { describe, expect, test } from "vitest";
import { cipher } from "../../kinds/cipher/index.ts";
import type { Move, State } from "../../kinds/cipher/kind.ts";
import type { Lesson } from "../../shell/widget.ts";
import { vectorsWithStart } from "../handles.fixture.ts";
import { tapIn } from "../panel.ts";
import {
  markRound,
  movedParts,
  panelMarks,
  type Target,
  tapBar,
  tapOn,
  tapSaid,
  targets,
} from "./gesture.ts";
import { layout } from "./layout.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL, WIDTHS } from "./vectors.fixture.ts";

const cases = named("cipher-cases");
const strips = named("ciphers-card-cake-colours");
// Step 4 of the lesson's key: the strips of step 3 stand in the row of options, which takes no tap.
const written = named("cipher-key-write");
const folder = new URL("../../kinds/cipher/vectors/", import.meta.url);

const targetOf = (reach: readonly Target[], id: string): Target => {
  const target = reach.find((t) => t.id === id);
  if (target === undefined) throw new Error(`no target ${id}`);
  return target;
};

describe("the targets", () => {
  test("the key's lines, the slots under the note, then under the word, then the box's things", () => {
    const reach = targets(layout(cases, PANEL), cases);
    expect(reach.map((t) => t.id)).toEqual([
      "key-1",
      "key-2",
      "key-3",
      "read-1",
      "read-2",
      "read-3",
      "write-1",
      "write-2",
      "write-3",
      "box-ant",
      "box-tan",
    ]);
    expect(targetOf(reach, "key-1")).toMatchObject({ line: true });
    expect(targetOf(reach, "write-2")).toMatchObject({ slot: true });
    expect(targetOf(reach, "box-tan")).toMatchObject({ thing: "tan" });
    expect(targetOf(reach, "box-tan")).not.toHaveProperty("still");
    const still = targets(layout(written, PANEL), written);
    expect(targetOf(still, "box-a")).toMatchObject({ thing: "a", still: true });
  });

  test("a scene with no slot and no box takes no tap", () => {
    const look = named("cipher-look");
    expect(targets(layout(look, PANEL), look)).toEqual([]);
  });
});

describe("a thing a lesson's step hides", () => {
  test("is no target, and a tap at its place taps nothing; the others keep theirs", () => {
    const all = targets(layout(cases, PANEL), cases);
    const some = targets(layout(cases, PANEL, ["box-ant"]), cases);
    expect(some.map((t) => t.id)).toEqual(all.map((t) => t.id).filter((id) => id !== "box-ant"));
    for (const t of some) expect(t).toEqual(targetOf(all, t.id));
    const ant = targetOf(all, "box-ant").box;
    const at = { x: ant.x + ant.width / 2, y: ant.y + ant.height / 2 };
    expect(tapIn(some, at, at)).toBeUndefined();
    const none = targets(layout(cases, PANEL, ["box"]), cases);
    expect(none.filter((t) => "thing" in t)).toEqual([]);
    expect(tapIn(none, at, at)).toBeUndefined();
  });
});

describe("a tap", () => {
  const reach = targets(layout(cases, PANEL), cases);

  test("on a slot chooses it, on the slot chosen lets it go, on another moves the choice", () => {
    const slot = targetOf(reach, "read-1");
    expect(tapOn(slot, null)).toEqual({ slot: "read-1", picked: true });
    expect(tapOn(slot, "read-1")).toEqual({ slot: null });
    expect(tapOn(targetOf(reach, "write-3"), "read-1")).toEqual({
      slot: "write-3",
      picked: true,
    });
  });

  test("on a line fills the slot chosen, and with none plays nothing", () => {
    const line = targetOf(reach, "key-2");
    expect(tapOn(line, "write-1")).toEqual({
      move: { fill: { at: "write-1", line: "key-2" } },
      slot: null,
    });
    expect(tapOn(line, null)).toEqual({ slot: null, first: true });
  });

  test("on a thing chooses it, a slot chosen or none", () => {
    const thing = targetOf(reach, "box-ant");
    expect(tapOn(thing, null)).toEqual({ move: { choose: "ant" }, slot: null });
    expect(tapOn(thing, "read-2")).toEqual({ move: { choose: "ant" }, slot: null });
  });

  test("on a thing of a box that takes no tap plays nothing: a slot comes first, or a line once one is chosen", () => {
    const thing = targetOf(targets(layout(written, PANEL), written), "box-b");
    expect(tapOn(thing, null)).toEqual({ slot: null, first: true });
    expect(tapOn(thing, "write-2")).toEqual({ slot: "write-2", next: true });
  });

  test("marks for a lesson's next tap the slot a fill fills and its line, the thing a choice chooses, nothing else", () => {
    expect(movedParts({ move: { fill: { at: "read-2", line: "key-1" } } })).toEqual([
      "read-2",
      "key-1",
    ]);
    expect(movedParts({ move: { choose: "sun" } })).toEqual(["box-sun"]);
    expect(movedParts({ move: { suppose: "top" } })).toEqual([]);
  });

  test("plays every move of every vector by the taps on the parts it marks, each 24 by 24 and more", {
    timeout: 60_000,
  }, () => {
    let played = 0;
    for (const { name, vector } of vectorsWithStart<unknown, State, Move>(folder)) {
      const read = cipher.read(vector.scene);
      if (!read.ok) continue;
      for (const width of WIDTHS) {
        const at = targets(layout(read.scene, width), read.scene);
        for (const t of at) {
          expect(t.box.width, `${name} ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${name} ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        for (const step of vector.sequences.flat()) {
          if (step.state === undefined || "suppose" in step.move) continue;
          let slot: string | null = null;
          let move: Move | undefined;
          for (const id of movedParts(step)) {
            const tap = tapOn(targetOf(at, id), slot);
            slot = tap.slot;
            move = tap.move;
          }
          expect(move, `${name} ${JSON.stringify(step.move)}`).toEqual(step.move);
          played += 1;
        }
      }
    }
    expect(played).toBeGreaterThan(100);
  });
});

describe("what the panel says after a tap", () => {
  const l = layout(cases, PANEL);
  const reach = targets(l, cases);
  const start = cipher.start(cases);

  test("a slot chosen, and that a line fills it; nothing once it is let go", () => {
    const parts = partsOf(l, cases, start, "en");
    const slot = targetOf(reach, "read-1");
    expect(tapSaid(tapOn(slot, null), slot, parts, true, "en")).toBe(
      "Slot under code 1: tap a line of the key to fill it.",
    );
    expect(tapSaid(tapOn(slot, "read-1"), slot, parts, true, "en")).toBe("");
    const ru = partsOf(l, cases, start, "ru");
    expect(tapSaid(tapOn(slot, null), slot, ru, true, "ru")).toBe(
      "Место под кодом 1: нажми на строку ключа, чтобы заполнить его.",
    );
  });

  test("a line tapped with no slot chosen, and that a slot comes first", () => {
    const line = targetOf(reach, "key-3");
    expect(tapSaid(tapOn(line, null), line, partsOf(l, cases, start, "en"), true, "en")).toBe(
      "Line 3: dash = T: tap a slot first, then a line of the key.",
    );
    expect(tapSaid(tapOn(line, null), line, partsOf(l, cases, start, "ru"), true, "ru")).toBe(
      "Строка 3: тире = T: сначала нажми на место, потом на строку ключа.",
    );
  });

  test("the slot a fill filled and the thing a choice chose, as they stand", () => {
    const line = targetOf(reach, "key-1");
    const filled = partsOf(l, cases, { ...start, read: { "2": "key-1" } }, "en");
    expect(tapSaid(tapOn(line, "read-2"), line, filled, true, "en")).toBe("Slot under code 2, A");
    const written = partsOf(l, cases, { ...start, written: { "3": "key-1" } }, "en");
    expect(tapSaid(tapOn(line, "write-3"), line, written, true, "en")).toBe(
      "Slot under letter 3, dot, dash",
    );
    const thing = targetOf(reach, "box-tan");
    const chosen = partsOf(l, cases, { ...start, chosen: "tan" }, "en");
    expect(tapSaid(tapOn(thing, null), thing, chosen, true, "en")).toBe("Options: TAN, chosen");
    expect(tapSaid(tapOn(thing, null), thing, partsOf(l, cases, start, "en"), true, "en")).toBe(
      "Options: TAN",
    );
  });

  test("a thing of a box that takes no tap: a slot comes first, or the slot kept chosen", () => {
    const lw = layout(written, PANEL);
    const begun = cipher.start(written);
    const thing = targetOf(targets(lw, written), "box-a");
    expect(tapSaid(tapOn(thing, null), thing, partsOf(lw, written, begun, "en"), true, "en")).toBe(
      "Options: strip 1: orange moon; blue circle; green triangle; yellow star: tap a slot first, then a line of the key.",
    );
    expect(
      tapSaid(tapOn(thing, "write-1"), thing, partsOf(lw, written, begun, "ru"), true, "ru"),
    ).toBe("Место под буквой 1: нажми на строку ключа, чтобы заполнить его.");
  });

  test("nothing of a move the shell did not play", () => {
    const thing = targetOf(reach, "box-tan");
    expect(tapSaid(tapOn(thing, null), thing, partsOf(l, cases, start, "en"), false, "en")).toBe(
      "",
    );
  });
});

describe("the line under the panel after a tap", () => {
  const reach = targets(layout(cases, PANEL), cases);
  const still = targets(layout(written, PANEL), written);

  test("says, in a child's words, that a slot comes first at a line or a thing that takes no tap", () => {
    const line = targetOf(reach, "key-3");
    expect(tapBar(tapOn(line, null), "en")).toBe("Tap a slot first.");
    expect(tapBar(tapOn(line, null), "ru")).toBe("Сначала нажми на место.");
    const thing = targetOf(still, "box-c");
    expect(tapBar(tapOn(thing, null), "ru")).toBe("Сначала нажми на место.");
  });

  test("says a line comes next at a thing that takes no tap with a slot chosen", () => {
    const thing = targetOf(still, "box-c");
    expect(tapBar(tapOn(thing, "write-1"), "en")).toBe("Now tap a line of the key.");
    expect(tapBar(tapOn(thing, "write-1"), "ru")).toBe("Теперь нажми на строку ключа.");
  });

  test("says nothing after any other tap", () => {
    expect(tapBar(tapOn(targetOf(reach, "read-1"), null), "ru")).toBe("");
    expect(tapBar(tapOn(targetOf(reach, "key-1"), "read-1"), "ru")).toBe("");
    expect(tapBar(tapOn(targetOf(reach, "box-ant"), null), "ru")).toBe("");
  });
});

describe("the marks", () => {
  const lesson = (parts: string[], best: Move[] = []): Lesson<State, Move> =>
    ({
      step: 0,
      parts,
      solver: { shows: ["best_path"], best },
    }) as unknown as Lesson<State, Move>;

  test("the slot chosen, a lesson's parts and next tap, highlights and the cursor, in order", () => {
    const marks = panelMarks(
      "read-2",
      lesson(["key-1"], [{ move: { fill: { at: "read-2", line: "key-2" } } }] as never),
      ["note-1"],
      "box-ant",
    );
    expect(marks).toEqual([
      { id: "read-2", kind: "picked" },
      { id: "key-1", kind: "lesson" },
      { id: "read-2", kind: "hint" },
      { id: "key-2", kind: "hint" },
      { id: "note-1", kind: "highlight" },
      { id: "box-ant", kind: "cursor" },
    ]);
    expect(panelMarks(null, undefined, [], undefined)).toEqual([]);
  });

  test("a word's pill round at its ends, a strip, a slot and a line with their corners a little round", () => {
    const l = layout(cases, PANEL);
    const word = l.things[0];
    if (word === undefined) throw new Error("no word");
    const round = markRound({ id: word.id, kind: "highlight" }, word.box, l);
    expect(round.r).toBeCloseTo(round.height / 2);
    expect(round.x).toBeCloseTo(word.box.x - 2);
    const slot = l.codes[0]?.slot.box;
    if (slot === undefined) throw new Error("no slot");
    expect(markRound({ id: "read-1", kind: "picked" }, slot, l).r).toBe(6);
    expect(markRound({ id: "key-1", kind: "cursor" }, l.lines[0]?.box ?? slot, l).r).toBe(4);
    const ls = layout(strips, PANEL);
    const strip = ls.things[0];
    if (strip === undefined) throw new Error("no strip");
    expect(markRound({ id: strip.id, kind: "lesson" }, strip.box, ls).r).toBe(6);
  });
});
