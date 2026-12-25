// Tellers of two sentences each on the panel of logic: a row for each teller with its two sentences
// side by side on an iPad and on a phone, the silent one's dash, the sign's room and the learner's
// square of each sentence, the table of the cases with a teller's label over its two columns, the
// pair a case breaks ringed as one, and the words of a case in both languages.
import { describe, expect, test } from "vitest";
import type { Scene, State } from "../../kinds/logic/kind.ts";
import { sentencesOf, type Truth } from "../../kinds/logic/truth.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { wordsWidth } from "../line/words.ts";
import { type Layout, layout, panelParts } from "./layout.ts";
import { heldOf, shownParts, stateLaid, stateMarks } from "./showing.ts";
import type { LaidTellers } from "./tellers.ts";
import { answerShown, toldLaid } from "./told.ts";
import { jsonOf, named, overlap, PANEL, sceneOf, within } from "./vectors.fixture.ts";

const key = named("logic-tellers-pairs-marks");
const tabled = named("true-and-false-4-key");
const cases = named("true-and-false-4-cases");
const fork = named("true-and-false-4-fork");
const four = named("logic-tellers-pairs-four");
const boxes = named("logic-tellers-pairs-boxes");
const WIDTHS = [PANEL, 390, PAGE_WIDTH];

const tellersOf = (l: Layout): LaidTellers => {
  if (l.tellers === null) throw new Error("no tellers laid");
  return l.tellers;
};
const boxIn = (members: readonly { id: string; box: Box }[], id: string): Box => {
  const found = members.find((m) => m.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found.box;
};
const labels = (scene: Scene, lang: "en" | "ru") =>
  new Map(panelParts(scene, layout(scene, PANEL), lang).map((p) => [p.id, p.label]));
const supposing = (scene: Scene, id: string, lang: "en" | "ru" = "en", width = PANEL) => {
  const l = layout(scene, width);
  const held = heldOf(scene, { chosen: null, supposed: { case: id } } as State);
  return { l, marks: stateMarks(scene, held, l), ...stateLaid(scene, held, l, lang) };
};

describe("the rows of the tellers", () => {
  test("hold the two sentences side by side after the teller, one row under another", () => {
    for (const scene of [key, tabled, cases, four, boxes]) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const { rule, tellers, says } = tellersOf(l);
        let above = rule.y + rule.height;
        (scene.truth as Truth).tellers.forEach(({ id, sentences }, i) => {
          const row = tellers[i]?.box as Box;
          expect(row.y).toBeGreaterThan(above);
          above = row.y + row.height;
          if (sentences.length === 0) {
            expect(says.some((s) => s.id === id)).toBe(false);
            return;
          }
          const [pair, one, two] = [id, `${id}:1`, `${id}:2`].map((k) => boxIn(says, k));
          expect([one?.y, two?.y, one?.height, two?.height]).toEqual([
            ...[row.y, row.y],
            ...[row.height, row.height],
          ]);
          expect(one?.x).toBe(row.x + row.width);
          expect(two?.x).toBeCloseTo((one?.x as number) + (one?.width as number), 9);
          expect(two?.width).toBe(one?.width);
          expect(pair?.width).toBeCloseTo(2 * (one?.width as number), 9);
          expect(l.width).toBeGreaterThanOrEqual((pair as Box).x + (pair as Box).width);
        });
      }
    }
  });

  test("have a dash for the teller who says nothing, no square and no column", () => {
    for (const width of WIDTHS) {
      const l = layout(key, width);
      expect(l.written.filter((w) => w.text === "—")).toHaveLength(1);
      expect(tellersOf(l).marks.map((m) => m.id)).toEqual(
        sentencesOf(key.truth as Truth).map((s) => s.key),
      );
      const table = layout(cases, width).table;
      expect(table?.columns.map((c) => c.id)).toEqual(["nora:1", "nora:2"]);
      expect(table?.rows).toHaveLength(3);
    }
  });

  test("keep every square a tap's size, at the end of its sentence, the sign in its middle", () => {
    for (const width of WIDTHS) {
      const { marks, signs, says } = tellersOf(layout(key, width));
      expect(marks).toHaveLength(6);
      for (const { id, box } of marks) {
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        expect(within(box, boxIn(says, id))).toBe(true);
        expect(within(boxIn(signs, id), box)).toBe(true);
      }
    }
  });

  test("put the prize over its teller's figure, clear of every letter of the label and of the sentences", () => {
    for (const scene of [key, fork]) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const { id, prize, box } of tellersOf(l).tellers) {
          expect(within(prize, box), id).toBe(true);
          const label = l.written.find(
            (w) => w.look === "name" && within({ ...w.at, width: 0, height: 0 }, box),
          );
          if (label === undefined) throw new Error(`no label of ${id}`);
          // The letters as they stand, a capital's height round the middle of the line.
          const wide = wordsWidth(label.text, label.size);
          const letters = {
            x: label.at.x - wide / 2,
            y: label.at.y - 0.4 * label.size,
            width: wide,
            height: 0.8 * label.size,
          };
          expect(overlap(prize, letters), `${id} at ${width}`).toBe(false);
        }
      }
    }
  });
});

describe("the table of the cases", () => {
  test("has a column for each sentence, a tap's size, a teller's label over its two", () => {
    for (const scene of [tabled, four]) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const truth = scene.truth as Truth;
        const keys = sentencesOf(truth).map((s) => s.key);
        expect(l.table?.columns.map((c) => c.id)).toEqual(keys);
        expect(l.table?.cells).toHaveLength(keys.length * truth.tellers.length);
        for (const { box } of l.table?.cells ?? []) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        }
        const table = l.table?.box as Box;
        expect(table.x).toBeGreaterThanOrEqual(0);
        expect(table.x + table.width).toBeLessThanOrEqual(l.width);
        for (const { id, label, sentences } of truth.tellers) {
          if (sentences.length === 0) continue;
          const [one, two] = [1, 2].map((n) => boxIn(l.table?.columns ?? [], `${id}:${n}`));
          const middle = ((one as Box).x + (two as Box).x + (two as Box).width) / 2;
          const head = l.written.filter(
            (w) => w.text === label && Math.abs(w.at.x - middle) < 1 && w.at.y > table.y,
          );
          expect(head, label).toHaveLength(1);
        }
      }
    }
  });
});

describe("a case supposed", () => {
  test("rings the two sentences that come out alike as one, and says who by the name", () => {
    const { marks, written, figures, l } = supposing(key, "in-ben");
    expect(marks).toEqual([{ id: "says:ben", kind: "break" }]);
    expect(written.map((w) => w.text)).toEqual(["Ben: both are false."]);
    expect(figures.filter((f) => f.look === "badge")).toHaveLength(6);
    expect(overlap(boxIn(tellersOf(l).says, "ben"), boxIn(tellersOf(l).says, "ann"))).toBe(false);
    expect(supposing(key, "in-ben", "ru").written[0]?.text).toBe("Ben: обе фразы неверны.");
    expect(supposing(fork, "in-tess").written[0]?.text).toBe("Lena: both are true.");
    expect(supposing(fork, "in-tess", "ru").written[0]?.text).toBe("Lena: обе фразы верны.");
  });

  test("names a box by its number, and speaks of its two signs", () => {
    expect(supposing(boxes, "in-b").written[0]?.text).toBe("1: both signs are false.");
    expect(supposing(boxes, "in-b", "ru").written[0]?.text).toBe("1: обе надписи неверны.");
    expect(supposing(boxes, "in-c", "ru").written[0]?.text).toBe("2: обе надписи верны.");
  });

  test("says that one is true and one false where every pair holds, with no ring", () => {
    const { marks, written } = supposing(key, "in-ann");
    expect(marks).toEqual([]);
    expect(written.map((w) => w.text)).toEqual(["One true, one false: all fits."]);
    expect(supposing(key, "in-ann", "ru").written[0]?.text).toBe(
      "Одна верна, другая нет: всё сходится.",
    );
  });

  test("lays a tick or a cross in each cell of its row, by the sentence", () => {
    const { figures, l } = supposing(four, "in-bo", "en", PAGE_WIDTH);
    const row = boxIn(l.table?.rows ?? [], "in-bo");
    expect(row.height).toBeGreaterThan(0);
    const signs = figures.filter((f) => /^(tick|cross) supposed$/.test(f.look)).map((f) => f.look);
    // The cells' eight, then the same by the sentences.
    const said = ["tick", "cross", "cross", "cross", "tick", "cross", "cross", "cross"].map(
      (s) => `${s} supposed`,
    );
    expect(signs).toEqual([...said, ...said]);
    const looks = new Map(
      shownParts(four, { chosen: null, supposed: { case: "in-bo" } } as State, l, "en").map((p) => [
        p.id,
        p.look,
      ]),
    );
    expect(looks.get("cell:in-bo:ada:2")).toBe("false, supposed");
    expect(looks.get("says:di:2")).toBe("false, supposed");
  });
});

describe("the parts", () => {
  test("read the pair, each sentence, its square and its column, in both languages", () => {
    const en = labels(key, "en");
    expect(en.get("says:ann")).toBe("Ann: I have the bell. Ben has the bell.");
    expect(en.get("says:ann:2")).toBe("Ann, 2: Ben has the bell.");
    expect(en.get("mark:ann:2")).toBe("Mark: Ann, 2");
    expect(en.get("teller:dot")).toBe("Dot");
    expect(en.has("says:dot")).toBe(false);
    expect(labels(tabled, "en").get("col:tim:1")).toBe("Column: Tim, 1");
    const ru = labels(boxes, "ru");
    expect(ru.get("says:a:1")).toBe("надпись 1, 1: Кольцо здесь.");
  });
});

describe("the answer shown", () => {
  test("lays every case in the table and strikes out those that break", () => {
    const answer = answerShown(tabled);
    if (typeof answer === "string") throw new Error(answer);
    expect(answer.box).toEqual(["nora"]);
    const l = layout(tabled, PAGE_WIDTH);
    const held = heldOf(tabled, { chosen: null } as State);
    const { figures } = toldLaid(tabled, held, l, answer, "en");
    const rows = (l.table?.names ?? []).map(({ box }) => box);
    expect(rows).toHaveLength(3);
    // Three cases of six cells and the six sentences, and a stroke through two heads.
    const signs = figures.filter((f) => /^(tick|cross) shown$/.test(f.look));
    expect(signs).toHaveLength(3 * 6 + 6 + 2);
  });

  test("leaves the sentences of an open question without a sign", () => {
    const riddle = sceneOf({
      ...jsonOf("true-and-false-4-riddle"),
      words: { untold: "It cannot be told" },
      box: ["nora", "eli", "tim", "untold"],
      goal: { where: "prize" },
    });
    const answer = answerShown(riddle);
    if (typeof answer === "string") throw new Error(answer);
    const l = layout(riddle, PANEL);
    const { figures } = toldLaid(
      riddle,
      heldOf(riddle, { chosen: null } as State),
      l,
      answer,
      "en",
    );
    expect(figures.filter((f) => f.look === "badge")).toHaveLength(0);
  });
});
