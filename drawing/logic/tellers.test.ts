// Where the panel of logic lays the tellers: the rule in its band, a sentence on a board over its
// teller on an iPad and after its teller's label on a phone, the table of the cases with a teller
// over each column, the rooms a state lays a sentence's sign and the prize in; words broken into
// lines; how a teller is drawn; and the parts with their labels in both languages.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/logic/kind.ts";
import { PHONE_MAX } from "../cards/picture.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { thingFigures } from "../line/thing.ts";
import { wordsWidth } from "../line/words.ts";
import { type Layout, layout, panelParts } from "./layout.ts";
import { strike, tellerPictured } from "./picture.ts";
import { evenLines, type LaidTellers, prizeStamp, TELLER_SIZES, wordLines } from "./tellers.ts";
import { jsonOf, named, overlap, PANEL, sceneOf, vectors, within } from "./vectors.fixture.ts";

const IPAD = 640;
const tellersOf = (l: Layout): LaidTellers => {
  if (l.tellers === null) throw new Error("no tellers laid");
  return l.tellers;
};
const bottom = (box: Box) => box.y + box.height;
const middle = (box: Box) => box.x + box.width / 2;
const scenes = vectors.filter(({ scene }) => scene.truth !== null);
const labels = (scene: Scene, lang: "en" | "ru") =>
  new Map(panelParts(scene, layout(scene, PANEL), lang).map((p) => [p.id, p.label]));

describe("words in lines", () => {
  test("break where the width ends, a word wider than a line on one of its own", () => {
    expect(wordLines("The medal is here.", 1000, 12)).toEqual(["The medal is here."]);
    expect(wordLines("", 100, 12)).toEqual([]);
    expect(wordLines("a  Maximiliana b", 20, 12)).toEqual(["a", "Maximiliana", "b"]);
    const lines = wordLines("The medal is not in chest A.", 90, 12);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe("The medal is not in chest A.");
    for (const line of lines) expect(wordsWidth(line, 12)).toBeLessThanOrEqual(90);
  });

  test("keep a dash on the line of the word before it, a word in dashes whole", () => {
    const text = "Мы все четверо — рыцари.";
    const width = wordsWidth("Мы все четверо", 14) + 1;
    expect(wordLines(text, width, 14)).toEqual(["Мы все", "четверо —", "рыцари."]);
    expect(wordLines("Someone — not me — has it.", 1, 12)).toEqual([
      ...["Someone —", "not", "me —", "has", "it."],
    ]);
    expect(wordLines(text, 1000, 14)).toEqual([text]);
  });

  test("hold together what a no-break space joins, evened too, till it is wider than the widest line", () => {
    const wide = (text: string) => wordsWidth(text, 12);
    expect(wordLines("weighs 10\u00a0kg now", wide("weighs 10") + 1, 12)).toEqual([
      "weighs",
      "10\u00a0kg now",
    ]);
    expect(wordLines("a 10\u00a0— b", wide("a 10 — b"), 12)).toEqual(["a 10\u00a0— b"]);
    expect(wordLines("abc\u00a0def", wide("abc d"), 12)).toEqual(["abc", "def"]);
    expect(wordLines("abc\u00a0— def", wide("abc") + 1, 12)).toEqual(["abc —", "def"]);
    // Narrower lines are tried by the width given: what fits that is not cut in them.
    expect(evenLines("abc\u00a0def g h", wide("abc def g"), 12)).toEqual(["abc\u00a0def", "g h"]);
  });

  test("are evened in as few lines, so that no word is left alone on the last", () => {
    const text = "One chest hides the medal. Exactly one sign is true.";
    const width = wordsWidth("One chest hides the medal. Exactly one sign", 15) + 1;
    expect(wordLines(text, width, 15)[1]).toBe("is true.");
    const even = evenLines(text, width, 15);
    expect(even).toHaveLength(2);
    expect(even.join(" ")).toBe(text);
    const [first, second] = even.map((line) => wordsWidth(line, 15)) as [number, number];
    expect(Math.abs(first - second)).toBeLessThan(width / 4);
    expect(evenLines("Short.", 200, 15)).toEqual(["Short."]);
  });
});

describe("the chests of the key", () => {
  const scene = named("logic-tellers-key");

  test("have on an iPad each its sentence on a board over its column, all boards as high", () => {
    const { rule, tellers, says, table } = tellersOf(layout(scene, IPAD));
    expect(rule.x).toBe(TELLER_SIZES.ipad.side);
    expect(new Set(says.map((s) => s.box.height)).size).toBe(1);
    says.forEach(({ id, box }, i) => {
      const teller = tellers[i];
      expect(teller?.id).toBe(id);
      expect(middle(box)).toBe(middle(teller?.box as Box));
      expect(box.y).toBeGreaterThan(bottom(rule));
      expect(bottom(box)).toBeLessThan(teller?.box.y as number);
    });
    expect(table?.columns.map((c) => c.box.x)).toEqual(tellers.map((t) => t.box.x));
  });

  test("have on a phone their sentences one under another, each after its teller's label", () => {
    const l = layout(scene, PANEL);
    const { rule, signs, says } = tellersOf(l);
    says.forEach(({ box }, i) => {
      expect(box.width).toBe(PANEL - 2 * TELLER_SIZES.phone.side);
      expect(box.y).toBeGreaterThanOrEqual(bottom(i === 0 ? rule : (says[i - 1]?.box as Box)));
      const badge = signs[i]?.box as Box;
      expect(within(badge, box)).toBe(true);
      const words = l.written.filter(
        (w) => w.look === "says" && within({ ...w.at, width: 0, height: 0 }, box),
      );
      for (const w of words) expect(w.at.x + w.room / 2).toBeLessThanOrEqual(badge.x);
      expect(words.every((w) => w.start)).toBe(true);
    });
  });

  test("have a row of the table for each case, its head the prize and the chest it is in", () => {
    const l = layout(scene, IPAD);
    expect(l.table?.names.map((m) => m.id)).toEqual(["in-a", "in-b", "in-c"]);
    expect(l.table?.things).toEqual([]);
    expect(l.table?.cells).toHaveLength(9);
    for (const { box } of l.table?.names ?? []) {
      expect(l.stamps.filter((stamp) => within(stamp.box, box))).toHaveLength(1);
      expect(l.written.filter((w) => overlap({ ...w.at, width: 1, height: 1 }, box))).toHaveLength(
        1,
      );
    }
  });

  test("lay with no table on columns as wide as the panel gives, at most an iPad's", () => {
    const { table: _, operations: __, ...rest } = jsonOf("logic-tellers-key");
    const l = layout(sceneOf(rest), IPAD);
    expect(l.table).toBeNull();
    expect(tellersOf(l).tellers.map((t) => t.box.width)).toEqual(
      Array(3).fill(TELLER_SIZES.ipad.wide),
    );
    const phone = layout(sceneOf(rest), PANEL);
    expect(tellersOf(phone).tellers[0]?.box.width).toBe(TELLER_SIZES.phone.wide);
  });
});

describe("a case of a sentence true or false", () => {
  test("has its teller's label and the sign of its sentence at the head of its row", () => {
    const l = layout(named("logic-tellers-fork"), IPAD);
    expect(l.table?.names.map((m) => m.id)).toEqual(["true-kai", "false-kai"]);
    const signs = l.figures.filter((f) => f.look.endsWith(" head")).map((f) => f.look);
    expect(signs).toEqual(["tick head", "cross head"]);
  });
});

describe("a teller", () => {
  test("is a box, a door, a chest or a person by its look, and a person by its picture", () => {
    const looks = ["boxes", "doors", "chests", "people"] as const;
    const drawn = looks.map((look) => tellerPictured(look, {}));
    expect(new Set(drawn.map((d) => JSON.stringify(d.figures))).size).toBe(4);
    for (const { look, figures } of drawn) {
      expect(look).toBe("thing");
      for (const figure of figures) {
        const b = bounds(figure);
        expect(Math.min(b.x0, b.y0)).toBeGreaterThanOrEqual(0);
        expect(Math.max(b.x1, b.y1)).toBeLessThanOrEqual(100);
      }
    }
    expect(tellerPictured("people", { picture: "girl" }).figures).toEqual(
      thingFigures({ picture: "girl" }),
    );
  });

  test("among the options is its label, a child's picture over it, and a set its words", () => {
    const fork = named("logic-tellers-fork");
    const l = layout(fork, IPAD);
    const cell = (id: string) => l.items.find((item) => item.id === id)?.box as Box;
    const inside = (id: string) => l.stamps.filter((stamp) => within(stamp.box, cell(id)));
    expect(inside("kai")).toHaveLength(1);
    expect(inside("mo")).toHaveLength(0);
    const said = labels(fork, "en");
    expect(said.get("box-kai")).toBe("Options: Kai");
    expect(said.get("box-kai-lia")).toBe("Options: Kai and Lia");
  });

  test("hides the prize on a card, and none where the scene hides nothing", () => {
    const box = { x: 0, y: 0, width: 20, height: 20 };
    const { truth } = named("logic-tellers-key");
    const stamp = prizeStamp(truth as NonNullable<typeof truth>, box);
    expect(stamp?.figures[0]).toMatchObject({ el: "rect", look: "card" });
    const none = named("logic-tellers-fork").truth;
    expect(prizeStamp(none as NonNullable<typeof none>, box)).toBeUndefined();
  });
});

describe("the squares for the learner's marks", () => {
  const scene = named("true-and-false-3-key");
  const { marks: _, ...bare } = (jsonOf("true-and-false-3-key") as { truth: object }).truth as {
    marks: true;
  };
  const without = sceneOf({ ...(jsonOf("true-and-false-3-key") as object), truth: bare });

  test("stand on an iPad beside each figure, clear of it and of its label, and move nothing", () => {
    const l = layout(scene, IPAD);
    const { tellers, marks, says } = tellersOf(l);
    expect(marks.map((m) => m.id)).toEqual(["otto", "ines", "rudi", "mimi"]);
    marks.forEach(({ box }, i) => {
      expect([box.width, box.height]).toEqual([36, 36]);
      expect(within(box, tellers[i]?.box as Box)).toBe(true);
      expect(l.stamps.some((stamp) => overlap(stamp.box, box))).toBe(false);
      const words = l.written.map((w) => ({ ...w.at, width: 1, height: 1 }));
      expect(words.some((w) => overlap(w, box))).toBe(false);
    });
    const plain = tellersOf(layout(without, IPAD));
    expect(plain.marks).toEqual([]);
    expect(says).toEqual(plain.says);
    expect(tellers.map((t) => t.box)).toEqual(plain.tellers.map((t) => t.box));
  });

  test("stand clear of the figures on the narrowest iPad's panel too, the figures moved over", () => {
    for (const width of [PHONE_MAX + 1, 540, 592]) {
      const l = layout(scene, width);
      const { tellers, marks } = tellersOf(l);
      const people = l.stamps.filter((s) => tellers.some((t) => within(s.box, t.box)));
      expect(people).toHaveLength(4);
      marks.forEach(({ box }, i) => {
        expect(within(box, tellers[i]?.box as Box), String(width)).toBe(true);
        expect(
          people.some((s) => overlap(s.box, box)),
          String(width),
        ).toBe(false);
      });
    }
  });

  test("stand on a phone at the end of each sentence's line, in a target of 24 and more", () => {
    const l = layout(scene, PANEL);
    const { marks, says } = tellersOf(l);
    marks.forEach(({ box }, i) => {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
      expect(within(box, says[i]?.box as Box)).toBe(true);
    });
    for (const w of l.written.filter((w) => w.look === "says")) {
      expect(w.at.x + w.room / 2).toBeLessThanOrEqual(marks[0]?.box.x as number);
    }
  });

  test("hold a case's sign in their middle, and are drawn once each", () => {
    for (const width of [PANEL, IPAD]) {
      const l = layout(scene, width);
      const { signs, marks } = tellersOf(l);
      expect(l.figures.filter((f) => f.look === "mark-square")).toHaveLength(4);
      signs.forEach(({ box: badge }, i) => {
        const box = marks[i]?.box as Box;
        expect(within(badge, box)).toBe(true);
        expect(middle(badge)).toBe(middle(box));
      });
    }
  });

  test("are named by their tellers, in both languages", () => {
    expect(labels(scene, "en").get("mark:otto")).toBe("Mark: Otto");
    expect(labels(scene, "ru").get("mark:otto")).toBe("Отметка: Otto");
    expect(labels(without, "en").has("mark:otto")).toBe(false);
  });
});

describe("a head struck out", () => {
  test("is one stroke within its cell", () => {
    const box = { x: 10, y: 20, width: 100, height: 40 };
    const drawn = strike("cross shown", box);
    expect(drawn).toEqual({ el: "path", look: "cross shown", d: "M20 52 L100 28" });
  });
});

describe("the parts of tellers", () => {
  test("say the rule, each teller with its sentence, the cases and their cells", () => {
    const key = labels(named("logic-tellers-key"), "en");
    expect(key.get("rule")).toBe("One chest hides the medal. Exactly one sign is true.");
    expect(key.get("teller:a")).toBe("A");
    expect(key.get("says:a")).toBe("sign A: The medal is here.");
    expect(key.get("head:in-b")).toBe("The prize: B");
    expect(key.get("row:in-b")).toBe("Row: The prize: B");
    expect(key.get("col:c")).toBe("Column: sign C");
    expect(key.get("cell:in-b:c")).toBe("The prize: B, sign C");
    const ru = labels(named("logic-tellers-key"), "ru");
    expect(ru.get("head:in-b")).toBe("Приз: B");
    expect(ru.get("cell:in-b:c")).toBe("Приз: B, надпись C");
    const fork = labels(named("logic-tellers-fork"), "ru");
    expect(fork.get("says:kai")).toBe("Kai: Lia is a knight.");
    expect(fork.get("head:true-kai")).toBe("Kai: правда");
    expect(fork.get("head:false-kai")).toBe("Kai: ложь");
  });
});

describe("on every scene vector of tellers", () => {
  test("no word of a sentence passes its board or meets another line, nor a sign its room", {
    timeout: 60_000,
  }, () => {
    expect(scenes.length).toBeGreaterThan(20);
    for (const { file, scene } of scenes) {
      for (const width of [PANEL, 390, IPAD]) {
        const l = layout(scene, width);
        const { rule, tellers, signs, says } = tellersOf(l);
        const at = `${file} at ${width}`;
        const boxes = [rule, ...says.map((s) => s.box)];
        const lines = l.written
          .filter((w) => w.look === "says" || w.look === "rule-words")
          .map(({ at: { x, y }, room, size, text }) => ({
            text,
            box: { x: x - room / 2, y: y - size / 2, width: room, height: size },
          }));
        lines.forEach(({ text, box }, i) => {
          expect(
            boxes.some((b) => within(box, b)),
            `${at}: ${text}`,
          ).toBe(true);
          for (const other of lines.slice(i + 1)) {
            expect(overlap(box, other.box), `${at}: ${text} and ${other.text}`).toBe(false);
          }
        });
        // A sentence's sign and the prize stand apart and within the panel.
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        for (const { id, box: badge } of signs) {
          expect(within(badge, panel), `${at}: ${id}`).toBe(true);
          for (const { prize } of tellers)
            expect(overlap(badge, prize), `${at}: ${id}`).toBe(false);
        }
        for (const { id, prize } of tellers) {
          expect(within(prize, panel), `${at}: ${id}`).toBe(true);
        }
      }
    }
  });
});
