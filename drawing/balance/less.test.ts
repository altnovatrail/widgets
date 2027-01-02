// The panel of balance where a row comes off a row in the new one: its place laid for the widest row,
// the row it begins as on a disc and the row off it in a ring, the button that shares it, what a tap
// on each means, the parts and their words, and the marks.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene, State } from "../../kinds/balance/kind.ts";
import { parts } from "../../kinds/balance/parts.ts";
import { valuesShown } from "./answer.ts";
import { tapOn, targets } from "./gesture.ts";
import { layout, panelParts } from "./layout.ts";
import { rowLooks, rowsHeldOf, sumWords } from "./rowShowing.ts";
import type { LaidRows } from "./rows.ts";
import { markBox, tapped } from "./showing.ts";
import { refusedSaid } from "./text.ts";

const read = (name: string): Scene => {
  const file = new URL(`../../kinds/balance/vectors/${name}.json`, import.meta.url);
  const done = balance.read(JSON.parse(readFileSync(file, "utf8")).scene);
  if (!done.ok) throw new Error(JSON.stringify(done.errors));
  return done.scene;
};
const key = read("shape-sums-4-key");
const at = (rows: number[], off: number[] = [], shared = 1): State => ({
  chosen: null,
  joined: { rows, off, shared },
});
const STATES = [at([]), at([1]), at([2]), at([2], [1]), at([2], [1], 4)];
const laid = (state: State, width = 298, hidden: readonly string[] = [], scene = key) =>
  layout(scene, width, "en", hidden, state).rows as LaidRows;

describe("the place of a row less a row", () => {
  test("stays where it lies, with every part of the task, in whatever state", () => {
    for (const width of [298, 634]) {
      const first = laid(at([]), width);
      const place = first.sum?.box ?? { x: 0, y: 0, width: 0, height: 0 };
      for (const state of STATES) {
        const l = laid(state, width);
        expect([l.sum?.box, l.sum?.button?.box, l.rows, l.numbers, l.height]).toEqual([
          first.sum?.box,
          first.sum?.button?.box,
          first.rows,
          first.numbers,
          first.height,
        ]);
        for (const { box } of l.sum?.row?.items ?? []) {
          expect(box.width).toBeGreaterThanOrEqual(24);
          expect(box.x).toBeGreaterThan(place.x);
          expect(box.x + box.width).toBeLessThan(place.x + place.width);
          expect(box.y + box.height).toBeLessThan(place.y + place.height);
        }
      }
    }
  });

  test("keeps the task's rows, the new one and its button within a phone's 230", () => {
    const button = laid(at([])).sum?.button?.box;
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(230);
  });

  test("tells the row it begins as by a disc and the row off it by a ring", () => {
    const badges = STATES.map((state) =>
      laid(state)
        .figures.map(({ look }) => look)
        .filter((look) => /badge|held/.test(look)),
    );
    const disc = ["row-badge", "row-label held"];
    expect(badges).toEqual([
      [],
      disc,
      disc,
      ["row-badge off", ...disc],
      ["row-badge off", ...disc],
    ]);
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".row-badge.off {");
  });
});

describe("the button that shares the new row", () => {
  test("says what a tap on it finds, and is hidden by a step with its room kept", () => {
    expect(STATES.map((state) => laid(state).sum?.button?.look)).toEqual([
      "cannot",
      "cannot",
      "cannot",
      "can",
      "done",
    ]);
    const hidden = laid(at([2]), 298, ["share"]);
    expect(hidden.sum?.button).toBeNull();
    expect(hidden.height).toBe(laid(at([2])).height);
    expect(laid(at([2]), 298, ["halve"]).sum?.button?.id).toBe("share");
  });

  test("is written on in the text language, and the empty place too", () => {
    const texts = (state: State, lang: "en" | "ru") =>
      sumWords(laid(state), lang).map((d) => ("text" in d ? d.text : ""));
    expect(texts(at([]), "en")).toEqual(["new row", "Share"]);
    expect(texts(at([]), "ru")).toEqual(["новый ряд", "Поделить"]);
    expect(texts(at([2]), "ru")).toEqual(["Поделить"]);
  });

  test("is tapped to share, a row to take it off", () => {
    const l = layout(key, 298, "en");
    const found = targets(key, l);
    expect(found.map(({ id }) => id).slice(0, 4)).toEqual(["row-1", "row-2", "share", "number-12"]);
    const moves = found.slice(1, 3).map((target) => {
      if ("held" in target || "share" in target) throw new Error("a target of balances");
      if ("alike" in target || "weigh" in target) throw new Error("a target of a weighing");
      if ("written" in target || "writes" in target || "to" in target) throw new Error("a beam's");
      return tapOn(key, target, null).move;
    });
    expect(moves).toEqual([{ join: 2 }, { share: true }]);
    expect(tapped(key)({ move: { share: true } })).toEqual(["share"]);
    expect(markBox("share", { x: 0, y: 0, width: 100, height: 32 }, "cursor", true).r).toBe(16);
  });
});

describe("the parts of a row less a row", () => {
  test("are the kind's in every state, the button hidden or not", () => {
    for (const state of STATES) {
      for (const hidden of [[], ["share"], ["number-30"]]) {
        const ids = parts(key, hidden, state).map((p) => p.id);
        for (const width of [298, 634]) {
          const l = layout(key, width, "en", hidden, state);
          expect(panelParts(key, l, "en").map((p) => p.id)).toEqual(ids);
        }
        expect(ids.includes("share")).toBe(!hidden.includes("share"));
        expect(ids).not.toContain("halve");
      }
    }
    const l = layout(key, 298, "ru");
    expect(panelParts(key, l, "ru").find(({ id }) => id === "share")?.label).toBe("Поделить");
  });

  test("say the row it begins as, the row off it, what it holds and the share", () => {
    const looks = (state: State, lang: "en" | "ru") =>
      Object.fromEntries(rowLooks(key, laid(state), rowsHeldOf(key, state), lang));
    expect(looks(at([]), "en")).toEqual({ sum: "empty", share: "not now" });
    expect(looks(at([2], [1]), "en")).toEqual({
      "row-1": "taken off the new row",
      "row-2": "in the new row",
      sum: "shapes: 4, together 48",
    });
    expect(looks(at([2], [1], 4), "en")).toMatchObject({
      sum: "shapes: 1, together 12",
      share: "shared by 4",
    });
    expect(looks(at([2], [1], 4), "ru")).toEqual({
      "row-1": "вычтен из нового ряда",
      "row-2": "в новом ряду",
      sum: "фигур: 1, вместе 12",
      share: "поделено на 4",
    });
  });

  test("have words for each refusal of a tap in both languages", () => {
    const reasons = ["nothing-joined", "not-held", "row-shared", "two-shapes", "one-left"];
    for (const lang of ["en", "ru"] as const) {
      const said = reasons.map((reason) => refusedSaid(reason, lang));
      expect(new Set([...said, refusedSaid("other", lang)]).size).toBe(reasons.length + 1);
    }
  });

  test("take the solver's numbers, told by the row less the row", () => {
    expect(valuesShown(key)).toMatchObject({ values: { circle: 12, triangle: 30 } });
  });
});
