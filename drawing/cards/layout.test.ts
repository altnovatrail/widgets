// Where the panel lays each part: a band of the groups that only show, split by hairlines; each
// group to choose or mark on its own, large or medium; the options as pills; the table at the
// mockup's sizes; every target a finger's size on every scene vector at the test host's width and
// a phone's; and what a touch chooses.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { things as cards } from "../../kinds/cards/index.ts";
import type { Scene } from "../../kinds/cards/kind.ts";
import { parts, rowId } from "../../kinds/cards/parts.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box, Point } from "../frame.ts";
import { tapOn } from "./gesture.ts";
import {
  examples,
  type LaidCard,
  type Layout,
  layout,
  partBoxes,
  partOutlines,
  ROOM,
  shownRuns,
  TARGET,
  tableCards,
} from "./layout.ts";
import { CARD_SIZES, reckon } from "./picture.ts";
import { chosenTag } from "./showing.ts";
import { usual } from "./task.ts";
import { text } from "./text.ts";

const folder = new URL("../../kinds/cards/vectors/", import.meta.url);

const read = (scene: unknown): Scene => {
  const r = cards.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

/** The scenes of the vectors the kind takes, by their files' names. */
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = cards.read(vector.scene);
    return r.ok ? [{ file, scene: r.scene }] : [];
  });
const named = (file: string) => vectors.find((v) => v.file === file)?.scene as Scene;
/** The riddle with an option a tap chooses beside its cards. */
const withOption = (): Scene => {
  const vector = JSON.parse(readFileSync(new URL("riddle.json", folder), "utf8")) as {
    scene: object;
  };
  return read({ ...vector.scene, options: [{ id: "unsure", label: "Not sure yet" }] });
};

/** The box round a polygon. */
const bounds = (polygon: readonly Point[]): Box => {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const signs = [
  {
    id: "colour",
    label: "colour",
    values: [
      { id: "blue", label: "blue" },
      { id: "pink", label: "pink" },
    ],
  },
];
const creature = (id: string, colour = "blue") => ({ id, signs: { colour } });

describe("the panel's sections", () => {
  test("lay the groups that only show side by side in a band, a hairline between", () => {
    const scene = withOption();
    expect([...examples(scene)]).toEqual(["bips", "not-bips"]);
    // The box ranges its goal over every group but the Bips, and the not-Bips still only show.
    expect([...examples(named("box.json"))]).toEqual(["bips", "not-bips"]);
    const l = layout(scene, PAGE_WIDTH);
    const [bips, notBips, choices] = l.groups;
    expect(bips?.box.y).toBe(notBips?.box.y);
    expect((bips?.box.x ?? 0) + (bips?.box.width ?? 0)).toBeLessThan(notBips?.box.x ?? 0);
    const small = l.cards.filter((c) => c.group === "bips");
    expect(small.map((c) => c.box.width)).toEqual([86, 86, 86]);
    expect(small.every((c) => c.learn && !c.choosable)).toBe(true);
    // A hairline in the band between the two groups, then one across the panel under each section.
    const upright = l.rules.filter((r) => r.from.x === r.to.x);
    expect(upright).toHaveLength(1);
    expect(upright[0]?.from.x).toBeGreaterThan((bips?.box.x ?? 0) + (bips?.box.width ?? 0));
    expect(l.rules.filter((r) => r.from.y === r.to.y)).toHaveLength(2);
    // The group to choose from on its own, five large cards named, its heading above them.
    expect(choices?.heading.map((t) => t.text)).toEqual(["Which one is a Bip?"]);
    const large = l.cards.filter((c) => c.group === "choices");
    expect(large.map((c) => c.box.width)).toEqual(Array(5).fill(CARD_SIZES.ipad.large.width));
    expect(large.every((c) => c.lines.some((t) => t.look === "id" && t.text === c.id))).toBe(true);
    expect(small.some((c) => c.lines.some((t) => t.look === "id"))).toBe(false);
    // The room above a card a tap chooses holds its tag.
    const heading = choices?.heading.at(-1);
    expect((large[0]?.box.y ?? 0) - (heading?.y ?? 0)).toBeGreaterThanOrEqual(ROOM.ipad.tag);
    expect(l.options.map((o) => o.id)).toEqual(["unsure"]);
    expect(l.options[0]?.box.y).toBeGreaterThan(
      (large[0]?.box.y ?? 0) + (large[0]?.box.height ?? 0),
    );
  });

  test("lay six cards medium and twelve in two lines of six, every line centred", () => {
    const six = read({
      signs,
      groups: [{ id: "g", cards: "ABCDEF".split("").map((id) => creature(id)) }],
    });
    expect(layout(six, PAGE_WIDTH).cards.map((c) => c.box.width)).toEqual(
      Array(6).fill(CARD_SIZES.ipad.medium.width),
    );
    const l = layout(named("limit.json"), PAGE_WIDTH);
    const tops = [...new Set(l.cards.map((c) => c.box.y))];
    expect(tops).toHaveLength(2);
    expect(l.cards.filter((c) => c.box.y === tops[0])).toHaveLength(6);
    const first = l.cards[0] as { box: Box };
    const sixth = l.cards[5] as { box: Box };
    expect(first.box.x - 0).toBeCloseTo(PAGE_WIDTH - (sixth.box.x + sixth.box.width));
  });

  test("give each card of a task its share of the line", () => {
    const l = layout(named("recog.json"), PAGE_WIDTH);
    const inner = PAGE_WIDTH - 2 * ROOM.ipad.side;
    const widths = l.cards.map((c) => c.box.width);
    expect(widths[0]).toBeCloseTo((inner - 2 * ROOM.ipad.gap.large) / 3);
    expect(
      l.cards.every((c) => c.picture === null && c.lines.every((t) => t.anchor === "start")),
    ).toBe(true);
    expect(new Set(l.cards.map((c) => c.box.height)).size).toBe(1);
  });

  // Three tasks to tell the topic of, as a lesson asks it in Russian, whose words are long.
  const tasks = read({
    signs,
    groups: [
      {
        id: "tasks",
        cards: [
          ["th0", "Сложи 27 и 45 столбиком. Какая цифра в десятках ответа?"],
          ["th1", "Два кирпича рядом в сумме дают кирпич над ними. Что наверху?"],
          ["th2", "Машина прибавляет 10 к каждому числу. Входит 34. Что выходит?"],
        ].map(([id, text]) => ({ id, text, signs: { colour: "blue" } })),
      },
    ],
    choose: {},
  });
  // The width of a lesson's panel on a phone of 390 CSS px.
  const LESSON = 298;

  test("lay tasks one under another across a phone's panel", () => {
    const l = layout(tasks, LESSON);
    const words = tasks.groups[0]?.cards.map((c) => c.text?.split(" "));
    expect(l.cards.map((c) => c.lines.flatMap((t) => t.text.split(" ")))).toEqual(words);
    for (const [i, c] of l.cards.entries()) {
      expect(c.box.x).toBe(ROOM.phone.side);
      expect(c.box.width).toBe(LESSON - 2 * ROOM.phone.side);
      expect(c.box.height).toBeGreaterThanOrEqual(TARGET);
      const above = l.cards[i - 1]?.box;
      // Room for the tag of the one chosen between two.
      if (above !== undefined)
        expect(c.box.y - above.y - above.height).toBeGreaterThanOrEqual(ROOM.phone.tag);
    }
    // The first line lies under the tag, which stands half in the card.
    const [first] = l.cards as [LaidCard];
    const tag = chosenTag(first.box, "мой выбор", "phone", LESSON).box;
    const line = first.lines[0] as { y: number; size: number };
    expect(tag.y + tag.height).toBeLessThanOrEqual(line.y - line.size / 2);
  });

  test("keep the first line of a task a tap chooses clear of its tag, before a tap as after", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors.filter((v) =>
      v.scene.groups.some((g) => g.cards.some((c) => c.text !== null)),
    )) {
      for (const width of [LESSON, PHONE_WIDTH, 390, PAGE_WIDTH]) {
        const l = layout(scene, width);
        for (const card of l.cards.filter((c) => c.choosable && c.lines[0]?.look === "text")) {
          const first = card.lines[0] as { y: number; size: number };
          // The ink of a capital rises less than 0.4 of its type over the middle of its line.
          const ink = first.y - first.size * 0.4;
          for (const lang of ["en", "ru"] as const) {
            const tag = chosenTag(card.box, text(lang).chosenTag, l.device, l.width).box;
            expect(tag.y + tag.height, `${file} ${width} ${card.id}`).toBeLessThanOrEqual(ink);
          }
        }
      }
    }
  });

  test("keep tasks side by side on an iPad where each line holds its words, on a phone the short ones alone", () => {
    const lines = (scene: Scene, width: number) =>
      new Set(layout(scene, width).cards.map((c) => c.box.y)).size;
    const english = named("recog.json");
    expect([lines(tasks, PAGE_WIDTH), lines(english, PAGE_WIDTH)]).toEqual([1, 1]);
    expect(lines(english, LESSON)).toBe(3);
    const answers = (words: readonly string[]) =>
      read({
        signs,
        groups: [
          {
            id: "g",
            cards: words.map((text, i) => ({ id: `c${i}`, text, signs: { colour: "blue" } })),
          },
        ],
      });
    expect(lines(answers(["2 раза", "3 раза", "4 раза"]), LESSON)).toBe(1);
    // Five in a line of an iPad's least width would break a word.
    expect(lines(answers(Array(5).fill("Сколько прямоугольников на картинке?")), 600)).toBe(5);
  });

  test("fill a task's card with its words: every line but the last within a word of its room", () => {
    for (const width of [LESSON, PAGE_WIDTH]) {
      for (const card of layout(tasks, width).cards) {
        card.lines.slice(0, -1).forEach((line, i) => {
          const next = card.lines[i + 1]?.text.split(" ")[0];
          const room = line.room as number;
          expect(room).toBeLessThan(card.box.width);
          expect(usual(line.text) * line.size).toBeLessThanOrEqual(room);
          expect(usual(`${line.text} ${next}`) * line.size).toBeGreaterThan(room);
        });
      }
    }
  });

  test("lay the table at the mockup's sizes, its rows in the order the table names its groups", () => {
    for (const [width, on] of [
      [PAGE_WIDTH, "ipad"],
      [PHONE_WIDTH, "phone"],
    ] as const) {
      const l = layout(named("key.json"), width);
      const t = l.table;
      const room = ROOM[on].table;
      expect(t?.columns.map((c) => c.box.width)).toEqual([room.column, room.column]);
      expect(t?.columns[0]?.box.x).toBeCloseTo((t?.box.x ?? 0) + room.first);
      expect(t?.rows.map((r) => r.box.height)).toEqual(Array(5).fill(room.row));
      expect(t?.head).toBe(room.row);
      expect(t?.rows.map((r) => r.card)).toEqual(["A", "B", "C", "D", "E"]);
      expect(t?.box.y).toBeGreaterThan(Math.max(...l.cards.map((c) => c.box.y + c.box.height)));
    }
    const scene = read({
      signs,
      groups: [
        { id: "g", cards: [creature("A")] },
        { id: "h", cards: [creature("B")] },
      ],
      table: {
        rows: ["h", "g"],
        columns: Array.from({ length: 8 }, (_, i) => ({
          id: `c${i}`,
          label: "a heading longer than its column",
          sign: "colour",
          is: "blue",
        })),
      },
    });
    expect(tableCards(scene).map((c) => c.id)).toEqual(["B", "A"]);
    const l = layout(scene, PHONE_WIDTH);
    const t = l.table;
    // Eight columns share the room a phone has, and their headings wrap and heighten their row.
    expect((t?.box.width ?? 0) + 2 * ROOM.phone.side).toBeLessThanOrEqual(PHONE_WIDTH);
    expect(t?.head).toBeGreaterThan(ROOM.phone.table.row);
    expect(t?.columns[0]?.heading.length).toBeGreaterThan(1);
    expect(t?.rows.map((r) => r.card)).toEqual(["B", "A"]);
  });

  test("lay each part a step shows where it lies with nothing hidden, a hidden column's room on no part, the table hidden whole taking no room", () => {
    const key = JSON.parse(readFileSync(new URL("key.json", folder), "utf8")).scene;
    // The key's table with a third column, so a column hidden can lie between two shown.
    const scene = read({
      ...key,
      options: [{ id: "unsure", label: "?" }],
      table: {
        columns: [...key.table.columns, { id: "hat", label: "hat", sign: "hat", is: "yes" }],
      },
    });
    const columns = ["horns", "no-hat", "hat"];
    const ids = columns.map((c) => `col:${c}`);
    for (const [width, on] of [
      [PAGE_WIDTH, "ipad"],
      [PHONE_WIDTH, "phone"],
    ] as const) {
      const all = layout(scene, width);
      const boxes = partBoxes(all);
      const table = all.table as NonNullable<Layout["table"]>;
      expect(table.spans).toEqual([table.box]);
      expect(partOutlines(all).size).toBe(0);
      for (const hidden of [[ids[0]], [ids[1]], [ids[2]], [ids[0], ids[2]]] as string[][]) {
        const l = layout(scene, width, hidden);
        const t = l.table as NonNullable<Layout["table"]>;
        const shown = partBoxes(l);
        const outlines = partOutlines(l);
        expect([...shown.keys()].sort()).toEqual(
          parts(scene, hidden)
            .map((p) => p.id)
            .sort(),
        );
        // Every part shown lies where it lies with nothing hidden, but a row, which ends at its
        // last cell shown.
        for (const [id, box] of shown) {
          if (id.startsWith("row:")) continue;
          expect(box, id).toEqual(boxes.get(id));
        }
        expect(l.cards).toEqual(all.cards);
        expect(l.options).toEqual(all.options);
        expect(l.rules).toEqual(all.rules);
        expect(l.height).toBe(all.height);
        expect(t.box).toEqual(table.box);
        const kept = columns.filter((c) => !hidden.includes(`col:${c}`));
        const last = boxes.get(`col:${kept.at(-1)}`) as Box;
        for (const row of t.rows) {
          const was = boxes.get(rowId(row.card)) as Box;
          expect(row.box).toEqual({ ...was, width: last.x + last.width - was.x });
        }
        // No part, nor what is drawn of the table, covers a hidden column's room.
        for (const id of hidden) {
          const room = boxes.get(id) as Box;
          for (const [part, box] of shown) {
            const shape = outlines.get(part);
            const covers =
              shape === undefined
                ? overlap(box, room)
                : shape.some((polygon) => overlap(bounds(polygon), room));
            expect(covers, `${part} over ${id}`).toBe(false);
          }
          for (const span of t.spans) expect(overlap(span, room), id).toBe(false);
        }
        // A row has an outline, its ID's cell and its cells shown, where a hidden column lies
        // between them, each polygon within its box.
        const gap = hidden.some(
          (id) => columns.indexOf(id.slice(4)) < columns.indexOf(kept.at(-1) as string),
        );
        expect(t.spans.length).toBe(gap ? 2 : 1);
        for (const row of t.rows) {
          const shape = outlines.get(rowId(row.card));
          expect(shape !== undefined, row.card).toBe(gap);
          for (const polygon of shape ?? []) {
            const b = bounds(polygon);
            expect(b.x).toBeGreaterThanOrEqual(row.box.x);
            expect(b.x + b.width).toBeLessThanOrEqual(row.box.x + row.box.width);
            expect(b.y).toBeCloseTo(row.box.y);
            expect(b.height).toBeCloseTo(row.box.height);
          }
        }
      }
      // The table hidden whole: the panel ends under the options, as on a scene with no table.
      const none = layout(scene, width, ids);
      expect(none.table).toBeNull();
      expect(none.height).toBe(Math.ceil(all.height - table.box.height - ROOM[on].section));
      expect(none.height).toBe(layout({ ...scene, table: null }, width).height);
    }
  });

  test("lay the options of counts on a line of their own under the numbers to choose, and a step that hides them keeps every part shown where it lies, the panel ending under the numbers to choose", () => {
    const fork = read(
      JSON.parse(readFileSync(new URL("lesson-count-fork.json", folder), "utf8")).scene,
    );
    const counts = ["every", "strawberries", "kinds"];
    const numbers = ["n2", "n3", "n4", "n7"];
    for (const width of [PAGE_WIDTH, PHONE_WIDTH]) {
      const all = layout(fork, width);
      const boxes = partBoxes(all);
      const top = (id: string) => (boxes.get(id) as Box).y;
      const bottom = (id: string) => top(id) + (boxes.get(id) as Box).height;
      // The numbers to choose first, in one line; the counts start a line of their own under them.
      expect(all.options.map((o) => o.id)).toEqual([...numbers, ...counts]);
      for (const id of numbers) expect(top(id), id).toBe(top("n2"));
      for (const id of counts) expect(top(id), id).toBeGreaterThan(bottom("n7"));
      const hiding = layout(fork, width, counts);
      const shown = partBoxes(hiding);
      expect([...shown.keys()].sort()).toEqual(
        parts(fork, counts)
          .map((p) => p.id)
          .sort(),
      );
      for (const [id, box] of shown) expect(box, id).toEqual(boxes.get(id));
      expect(hiding.cards).toEqual(all.cards);
      expect(hiding.rules).toEqual(all.rules);
      // The lines of counts take no room: the panel ends under the numbers to choose.
      const option = ROOM[width === PAGE_WIDTH ? "ipad" : "phone"];
      expect(hiding.height).toBe(Math.ceil(bottom("n7") + option.bottom));
      expect(hiding.height).toBeLessThan(all.height);
      // A number hidden leaves its room empty, and the others keep theirs.
      const gap = partBoxes(layout(fork, width, ["n3"]));
      expect(gap.has("n3")).toBe(false);
      for (const [id, box] of gap) expect(box, id).toEqual(boxes.get(id));
      expect(layout(fork, width, ["n3"]).height).toBe(all.height);
    }
    // Every option hidden on a scene with no table takes away the section and its hairline.
    const none = layout(fork, PHONE_WIDTH, [...counts, ...numbers]);
    expect(none.options).toEqual([]);
    expect(none.rules.length).toBe(layout(fork, PHONE_WIDTH).rules.length - 1);
    expect(none.height).toBe(layout({ ...fork, options: [], counters: [] }, PHONE_WIDTH).height);
  });

  test("leave the row of options a step hides unlaid, every part shown where it lies, taking no room at the bottom and keeping it above a part shown", () => {
    const raw = JSON.parse(readFileSync(new URL("lesson-dominoes-key.json", folder), "utf8"))
      .scene as { groups: unknown[] };
    const key = read(raw);
    const asked = read({ ...raw, options: [{ id: "unsure", label: "?" }] });
    const first = read({ ...raw, groups: [...raw.groups].reverse() });
    const tiles = ["A", "B", "C", "D", "E"];
    const halves = (id: string) => [`half:${id}:1`, `half:${id}:2`];
    const same = (l: Layout, all: Layout, hidden: readonly string[], scene: Scene) => {
      const boxes = partBoxes(all);
      const shown = partBoxes(l);
      expect([...shown.keys()].sort()).toEqual(
        parts(scene, hidden)
          .map((p) => p.id)
          .sort(),
      );
      for (const [id, box] of shown) expect(box, id).toEqual(boxes.get(id));
    };
    for (const [width, on] of [
      [PAGE_WIDTH, "ipad"],
      [PHONE_WIDTH, "phone"],
    ] as const) {
      const all = layout(key, width);
      // The box hidden whole at the bottom: no group, tile, ID or hairline of it, the panel ending
      // under the chain.
      const whole = layout(key, width, ["box"]);
      same(whole, all, ["box"], key);
      expect(whole.groups.map((g) => g.id)).toEqual(["snake"]);
      expect(whole.cards.filter((c) => tiles.includes(c.id))).toEqual([]);
      expect(whole.rules).toEqual(all.rules.slice(0, -1));
      const snake = partBoxes(all).get("snake") as Box;
      expect(whole.height).toBe(Math.ceil(snake.y + snake.height + ROOM[on].bottom));
      expect(whole.height).toBeLessThan(all.height);
      expect(layout(key, width, tiles)).toEqual(whole);
      // A tile hidden alone leaves its room empty, its halves and ID with it.
      const one = layout(key, width, ["C"]);
      same(one, all, ["C"], key);
      expect(partBoxes(one).has("C")).toBe(false);
      for (const id of halves("C")) expect(partBoxes(one).has(id)).toBe(false);
      expect(one.cards.flatMap((c) => c.lines.map((t) => t.text))).not.toContain("C");
      expect(one.rules).toEqual(all.rules);
      expect(one.height).toBe(all.height);
      // An option under the box: the box's room stays, empty, with no hairline above it.
      const under = layout(asked, width);
      const kept = layout(asked, width, ["box"]);
      same(kept, under, ["box"], asked);
      expect(kept.height).toBe(under.height);
      expect(kept.rules).toEqual([under.rules[1]]);
      // The box above the chain: the chain stays where it lies, with no hairline over it.
      const top = layout(first, width);
      const over = layout(first, width, ["box"]);
      same(over, top, ["box"], first);
      expect(over.rules).toEqual([]);
      expect(over.height).toBe(top.height);
    }
  });

  test("draw the table in runs of what is shown side by side, the IDs' column first", () => {
    expect(shownRuns(30, 76, [false, false])).toEqual([{ from: 0, to: 182 }]);
    expect(shownRuns(30, 76, [true, false])).toEqual([
      { from: 0, to: 30 },
      { from: 106, to: 182 },
    ]);
    expect(shownRuns(30, 76, [false, true, false])).toEqual([
      { from: 0, to: 106 },
      { from: 182, to: 258 },
    ]);
    expect(shownRuns(30, 76, [false, false, true])).toEqual([{ from: 0, to: 182 }]);
    expect(shownRuns(30, 76, [true, true])).toEqual([{ from: 0, to: 30 }]);
  });

  test("break a card's ID too long for the table's first column, its rows the higher", () => {
    const long = "A".repeat(24);
    const scene = read({
      signs,
      groups: [{ id: "g", cards: [creature(long), creature("B")] }],
      table: { columns: [{ id: "blue", label: "blue", sign: "colour", is: "blue" }] },
    });
    const t = layout(scene, PHONE_WIDTH).table;
    const first = (t?.columns[0]?.box.x ?? 0) - (t?.box.x ?? 0);
    const [row] = t?.rows ?? [];
    expect(row?.lines.length).toBeGreaterThan(1);
    expect(row?.lines.map((l) => l.text).join("")).toBe(long);
    for (const line of row?.lines ?? []) {
      expect(reckon(line.text) * line.size).toBeLessThanOrEqual(first - 8);
    }
    expect(row?.box.height).toBeGreaterThan(ROOM.phone.table.row);
    expect(t?.cells[0]?.box.height).toBe(row?.box.height);
  });

  test("give a card of a task a large card's width at least, its text within it", () => {
    const tasks = "ABCDEF".split("").map((id) => ({
      id,
      text: "Which basket holds three apples and no pears?",
      signs: { colour: "blue" },
    }));
    const l = layout(read({ signs, groups: [{ id: "g", cards: tasks }] }), 320);
    for (const c of l.cards) {
      expect(c.box.width).toBeGreaterThanOrEqual(CARD_SIZES.phone.large.width);
      for (const line of c.lines) {
        expect(line.x + usual(line.text) * line.size).toBeLessThanOrEqual(c.box.x + c.box.width);
        expect(line.x + (line.room as number)).toBeLessThanOrEqual(c.box.x + c.box.width);
      }
    }
  });

  test("wrap a long heading and a long option's label within the panel", () => {
    const long = "A heading long enough to fill more than the whole width of a phone's panel";
    const scene = read({
      signs,
      groups: [{ id: "g", label: long, cards: [creature("A")] }],
      options: [{ id: "o", label: long }],
      choose: {},
    });
    const l = layout(scene, PHONE_WIDTH);
    expect(l.groups[0]?.heading.length).toBeGreaterThan(1);
    expect(l.options[0]?.lines.length).toBeGreaterThan(1);
    expect((l.options[0]?.box.width ?? 0) + 2 * ROOM.phone.side).toBeLessThanOrEqual(PHONE_WIDTH);
  });

  test("put groups that only show into a second band where one band would pass the width", () => {
    const groups = ["g", "h", "i"].map((id) => ({
      id,
      cards: "ABCD".split("").map((c) => creature(`${id}${c}`)),
    }));
    const scene = read({
      signs,
      groups: [...groups, { id: "main", cards: [creature("X")] }],
      choose: { from: ["main"] },
    });
    const l = layout(scene, PHONE_WIDTH);
    expect(
      new Set(l.groups.filter((g) => g.id !== "main").map((g) => g.box.y)).size,
    ).toBeGreaterThan(1);
  });

  test("lay a group that holds a card of the goal's answer on its own, its cards named", () => {
    const pen = (among?: string[]) =>
      read({
        signs,
        groups: [
          { id: "first", cards: [creature("a1"), creature("a2", "pink")] },
          { id: "last", cards: [creature("b1", "pink")] },
        ],
        goal: { signs: { sign: "colour", is: "pink" }, ...(among ? { among } : {}) },
      });
    expect([...examples(pen())]).toEqual([]);
    const a2 = layout(pen(), PAGE_WIDTH).cards.find((c) => c.id === "a2");
    expect(a2?.lines.some((line) => line.look === "id" && line.text === "a2")).toBe(true);
    // A goal none of the first group's cards meets leaves it a band of examples.
    expect([...examples(pen(["last"]))]).toEqual(["first"]);
  });

  test("give a scene of one group no band, and the same parts at any width of a device", () => {
    expect(examples(named("key.json")).size).toBe(0);
    const a = layout(named("riddle.json"), PAGE_WIDTH);
    const b = layout(named("riddle.json"), PAGE_WIDTH + 80);
    expect(b.height).toBe(a.height);
    expect(b.cards.map((c) => c.box.width)).toEqual(a.cards.map((c) => c.box.width));
  });
});

describe("every scene vector", () => {
  for (const width of [PAGE_WIDTH, PHONE_WIDTH]) {
    test(`at ${width} CSS px lays each part, within the panel, a finger's size to tap, none over another`, {
      timeout: 60_000,
    }, () => {
      for (const { file, scene } of vectors) {
        const l = layout(scene, width);
        const boxes = partBoxes(l);
        for (const part of parts(scene)) {
          expect(boxes.has(part.id), `${file}: ${part.id}`).toBe(true);
        }
        const targets = [...l.cards, ...l.options];
        for (const t of targets) {
          expect(t.box.x, `${file}: ${t.id}`).toBeGreaterThanOrEqual(0);
          expect(t.box.x + t.box.width, `${file}: ${t.id}`).toBeLessThanOrEqual(width);
          expect(t.box.y + t.box.height, `${file}: ${t.id}`).toBeLessThanOrEqual(l.height);
          if (t.choosable) {
            expect(t.box.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(TARGET);
            expect(t.box.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(TARGET);
          }
        }
        targets.forEach((a, i) => {
          for (const b of targets.slice(i + 1)) {
            expect(overlap(a.box, b.box), `${file}: ${a.id} and ${b.id}`).toBe(false);
          }
        });
      }
    });
  }
});

describe("a touch", () => {
  const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  /** What a tap at a point chooses. */
  const hit = (scene: Scene, l: Layout, p: { x: number; y: number }) => tapOn(scene, l, p, p);

  test("chooses the card or the option a tap chooses, and nothing else", () => {
    const scene = withOption();
    const l = layout(scene, PAGE_WIDTH);
    const boxes = partBoxes(l);
    expect(hit(scene, l, centre(boxes.get("C") as Box))).toBe("C");
    expect(hit(scene, l, centre(boxes.get("unsure") as Box))).toBe("unsure");
    expect(hit(scene, l, centre(boxes.get("b1") as Box))).toBeUndefined();
    expect(hit(scene, l, { x: 1, y: 1 })).toBeUndefined();
  });

  test("chooses nothing on a scene only for the pen, an option nor a cell", () => {
    const scene = read({
      signs,
      groups: [{ id: "g", cards: [creature("A")] }],
      options: [{ id: "o", label: "?" }],
    });
    const l = layout(scene, PAGE_WIDTH);
    const boxes = partBoxes(l);
    expect(hit(scene, l, centre(boxes.get("A") as Box))).toBeUndefined();
    expect(hit(scene, l, centre(boxes.get("o") as Box))).toBeUndefined();
    const key = named("key.json");
    const k = layout(key, PAGE_WIDTH);
    expect(hit(key, k, centre(partBoxes(k).get("cell:A:horns") as Box))).toBeUndefined();
  });
});
