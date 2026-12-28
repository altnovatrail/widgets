// What a card of cards shows: a creature drawn from the signs the picture knows, every other
// value written as words, a card of a task with its text alone, the boxes of both on an iPad and
// on a phone, and the look's classes and tokens they name, in both themes.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Card, Scene } from "../../kinds/cards/scene.ts";
import {
  advance,
  CARD_SIZES,
  COLOURS,
  cardBox,
  creature,
  device,
  holdsWords,
  LEADING,
  type Look,
  PHONE_MAX,
  reckon,
  type Shape,
  describe as say,
  TYPE_CLASSES,
  taskBox,
  typeSizes,
  usual,
  VIEW,
  wrap,
} from "./picture.ts";

/** A sign of a scene, labelled as its ID, with its values by their IDs and labels, in order. */
const sign = (id: string, values: readonly (readonly [string, string])[], label = id) => ({
  id,
  label,
  values: values.map(([value, said]) => ({ id: value, label: said })),
});

const SIGNS = [
  sign(
    "colour",
    COLOURS.map((id) => [id, id]),
  ),
  sign("pattern", [
    ["plain", "plain"],
    ["stripes", "stripes"],
    ["spots", "spots"],
  ]),
  sign("eyes", [
    ["1", "one eye"],
    ["2", "two eyes"],
    ["3", "three eyes"],
  ]),
  sign("horns", [
    ["no", "no horns"],
    ["yes", "horns"],
  ]),
  sign("hat", [
    ["no", "no hat"],
    ["yes", "a hat"],
  ]),
  sign("legs", [
    ["2", "two legs"],
    ["3", "three legs"],
    ["4", "four legs"],
  ]),
  sign("tail", [
    ["no", "no tail"],
    ["yes", "a tail"],
  ]),
];

const read = (input: unknown): Scene => {
  const result = cards.read(input);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.scene;
};

/** A scene of the lesson's signs with one card giving each the values named, the rest the first. */
const one = (values: Record<string, string>): [Scene, Card] => {
  const signs = Object.fromEntries(SIGNS.map((s) => [s.id, values[s.id] ?? s.values[0]?.id]));
  const scene = read({
    signs: SIGNS,
    groups: [
      { id: "g", cards: [{ id: "A", signs }] },
      { id: "h", cards: [{ id: "B", signs }] },
    ],
  });
  return [scene, scene.groups[0]?.cards[0] as Card];
};

const looks = (shapes: readonly Shape[]): Look[] => shapes.map((s) => s.look);
const count = (shapes: readonly Shape[], look: Look) =>
  looks(shapes).filter((l) => l === look).length;

describe("a creature", () => {
  test("is its body in its colour with its shade, two legs, two eyes and a mouth at least", () => {
    const [scene, card] = one({ colour: "green", pattern: "plain", eyes: "2", legs: "2" });
    const drawn = creature(scene, card);
    expect(drawn.colour).toBe("green");
    expect(drawn.words).toEqual([]);
    expect(looks(drawn.shapes)).toEqual([
      "ground",
      "leg",
      "leg",
      "shade",
      "body",
      "eye",
      "pupil",
      "eye",
      "pupil",
      "mouth",
    ]);
  });

  test("draws each value of the signs it knows", () => {
    const of = (values: Record<string, string>) => creature(...one(values)).shapes;
    expect(count(of({ eyes: "1" }), "eye")).toBe(1);
    expect(count(of({ eyes: "3" }), "eye")).toBe(3);
    expect(count(of({ legs: "3" }), "leg")).toBe(3);
    expect(count(of({ legs: "4" }), "leg")).toBe(4);
    expect(count(of({ tail: "yes" }), "tail")).toBe(1);
    expect(count(of({ tail: "no" }), "tail")).toBe(0);
    expect(count(of({ pattern: "stripes" }), "pattern")).toBe(3);
    expect(count(of({ pattern: "spots" }), "pattern")).toBe(5);
    expect(count(of({ horns: "yes" }), "horn")).toBe(2);
    expect(count(of({ horns: "no" }), "horn")).toBe(0);
    expect(count(of({ hat: "yes" }), "band")).toBe(1);
    expect(count(of({ hat: "no" }), "hat")).toBe(0);
    for (const colour of COLOURS) expect(creature(...one({ colour })).colour).toBe(colour);
  });

  test("lays horns behind its body and a hat over it, its pattern on the body under its eyes", () => {
    const order = looks(creature(...one({ horns: "yes", hat: "yes", pattern: "spots" })).shapes);
    expect(order.indexOf("horn")).toBeLessThan(order.indexOf("body"));
    expect(order.indexOf("body")).toBeLessThan(order.indexOf("pattern"));
    expect(order.lastIndexOf("pattern")).toBeLessThan(order.indexOf("eye"));
    expect(order.indexOf("hat")).toBeGreaterThan(order.indexOf("mouth"));
  });

  test("lays a tail behind its body and past its side, and writes no word of it", () => {
    const drawn = creature(...one({ tail: "yes" }));
    expect(drawn.words).toEqual([]);
    const order = looks(drawn.shapes);
    expect(order.indexOf("tail")).toBeLessThan(order.indexOf("shade"));
    const tail = drawn.shapes.find((s) => s.look === "tail");
    const shade = drawn.shapes.find((s) => s.look === "shade");
    if (tail?.shape !== "path" || shade?.shape !== "ellipse") throw new Error("no tail");
    // The curve it draws, points along each quadratic segment of its path: a control point lies
    // off the curve, so the path's own numbers would say more than is drawn.
    const numbers = (tail.d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    const at = (i: number) => [numbers[2 * i] ?? 0, numbers[2 * i + 1] ?? 0] as const;
    const curve: (readonly [number, number])[] = [];
    for (let i = 0; 2 * (i + 2) < numbers.length; i += 2) {
      const [from, bend, to] = [at(i), at(i + 1), at(i + 2)];
      for (let step = 0; step <= 20; step++) {
        const t = step / 20;
        const on = (k: 0 | 1) =>
          (1 - t) ** 2 * from[k] + 2 * (1 - t) * t * bend[k] + t ** 2 * to[k];
        curve.push([on(0), on(1)]);
      }
    }
    expect(curve).toHaveLength(84);
    const xs = curve.map(([x]) => x);
    // Its end stands a tenth of the square past the body, and it starts within it.
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(shade.cx + shade.rx + 10);
    expect(Math.min(...xs)).toBeLessThan(shade.cx + shade.rx);
    for (const n of curve.flat()) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(VIEW);
    }
  });

  test("stands four legs apart under its body, the outer two within its shadow", () => {
    const shapes = creature(...one({ legs: "4" })).shapes;
    const legs = shapes.filter((s) => s.shape === "rect" && s.look === "leg");
    const ground = shapes.find((s) => s.look === "ground");
    if (ground?.shape !== "ellipse") throw new Error("no ground");
    let right = ground.cx - ground.rx;
    for (const leg of legs) {
      if (leg.shape !== "rect") throw new Error("a leg");
      // A gap a phone's small card still shows: 4 of 100 is 1.5 CSS px of its 38.
      expect(leg.x - right).toBeGreaterThanOrEqual(right === ground.cx - ground.rx ? 0 : 4);
      right = leg.x + leg.width;
      expect(leg.y + leg.height).toBe(94);
    }
    expect(right).toBeLessThanOrEqual(ground.cx + ground.rx);
    // Two legs are wider and start lower: they stand under the body's middle, where it is deepest.
    expect(creature(...one({ legs: "2" })).shapes.filter((s) => s.look === "leg")).toEqual([
      { shape: "rect", look: "leg", x: 34, y: 78, width: 10, height: 16, r: 4.5 },
      { shape: "rect", look: "leg", x: 56, y: 78, width: 10, height: 16, r: 4.5 },
    ]);
  });

  test("stays within its square, on every value it knows", () => {
    const all: Record<string, string>[] = [
      { eyes: "3", legs: "3", horns: "yes", hat: "yes", pattern: "spots" },
      { eyes: "1", pattern: "stripes" },
      { legs: "4", tail: "yes", colour: "red" },
    ];
    for (const values of all) {
      for (const s of creature(...one(values)).shapes) {
        if (s.shape === "ellipse") {
          expect(s.cx - s.rx).toBeGreaterThanOrEqual(0);
          expect(s.cx + s.rx).toBeLessThanOrEqual(VIEW);
          expect(s.cy - s.ry).toBeGreaterThanOrEqual(0);
          expect(s.cy + s.ry).toBeLessThanOrEqual(VIEW);
        } else if (s.shape === "rect") {
          expect(s.x).toBeGreaterThanOrEqual(0);
          expect(s.x + s.width).toBeLessThanOrEqual(VIEW);
          expect(s.y).toBeGreaterThanOrEqual(0);
          expect(s.y + s.height).toBeLessThanOrEqual(VIEW);
        }
      }
    }
  });

  test("lays every stripe and spot within its body", () => {
    for (const pattern of ["stripes", "spots"]) {
      const shapes = creature(...one({ pattern })).shapes;
      const body = shapes.find((s) => s.look === "body");
      if (body?.shape !== "ellipse") throw new Error("no body");
      const inside = (x: number, y: number) =>
        ((x - body.cx) / body.rx) ** 2 + ((y - body.cy) / body.ry) ** 2 <= 1;
      for (const s of shapes.filter((t) => t.look === "pattern")) {
        const points: [number, number][] =
          s.shape === "rect"
            ? [
                [s.x, s.y],
                [s.x + s.width, s.y],
                [s.x, s.y + s.height],
                [s.x + s.width, s.y + s.height],
              ]
            : s.shape === "ellipse"
              ? Array.from({ length: 16 }, (_, i): [number, number] => [
                  s.cx + s.rx * Math.cos((i * Math.PI) / 8),
                  s.cy + s.ry * Math.sin((i * Math.PI) / 8),
                ])
              : [];
        for (const [x, y] of points) expect(inside(x, y)).toBe(true);
      }
    }
  });

  test("writes the values of a sign it does not know, and draws nothing of a value it lacks", () => {
    // A sign named as a key every object inherits is still one it does not know.
    const scene = read({
      signs: [
        sign("colour", [
          ["brown", "brown"],
          ["blue", "blue"],
        ]),
        sign("eyes", [
          ["4", "four eyes"],
          ["2", "two eyes"],
        ]),
        sign(
          "constructor",
          [
            ["yes", "a scarf"],
            ["no", "no scarf"],
          ],
          "scarf",
        ),
      ],
      groups: [
        {
          id: "g",
          cards: [
            { id: "A", signs: { colour: "brown", eyes: "4", constructor: "yes" } },
            { id: "B", signs: { colour: "blue", eyes: "2", constructor: "no" } },
          ],
        },
      ],
    });
    const [a, b] = (scene.groups[0]?.cards ?? []) as Card[];
    const odd = creature(scene, a as Card);
    expect(odd.colour).toBe("plain");
    expect(odd.words).toEqual(["brown", "four eyes", "a scarf"]);
    expect(count(odd.shapes, "eye")).toBe(0);
    expect(count(odd.shapes, "leg")).toBe(0);
    const known = creature(scene, b as Card);
    expect(known.colour).toBe("blue");
    expect(known.words).toEqual(["no scarf"]);
    expect(count(known.shapes, "eye")).toBe(2);
  });

  test("is said with its ID and every value's label, a card of a task by its text", () => {
    const [scene, card] = one({ colour: "pink", pattern: "spots", eyes: "1", hat: "yes" });
    expect(say(scene, card)).toBe("A: pink, spots, one eye, no horns, a hat, two legs, no tail");
    const tasks = read({
      signs: [{ id: "class", label: "class", values: [{ id: "x", label: "Class X" }] }],
      groups: [{ id: "t", cards: [{ id: "t1", text: "How many apples?", signs: { class: "x" } }] }],
    });
    expect(say(tasks, tasks.groups[0]?.cards[0] as Card)).toBe("How many apples?");
  });
});

describe("the boxes", () => {
  test("are a phone's at its width, an iPad's past it", () => {
    expect(device(390)).toBe("phone");
    expect(device(PHONE_MAX)).toBe("phone");
    expect(device(PHONE_MAX + 1)).toBe("ipad");
    expect(device(640)).toBe("ipad");
  });

  test("of a creature's card are smaller on a phone, and five of them fit its sheet", () => {
    for (const size of ["large", "medium", "small"] as const) {
      const phone = CARD_SIZES.phone[size];
      const ipad = CARD_SIZES.ipad[size];
      expect(phone.width).toBeLessThan(ipad.width);
      expect(phone.picture).toBeLessThan(ipad.picture);
      expect(phone.picture).toBeLessThanOrEqual(phone.width);
      expect(phone.width).toBeGreaterThanOrEqual(24);
    }
    expect(5 * CARD_SIZES.phone.large.width).toBeLessThan(306);
    expect(6 * CARD_SIZES.phone.medium.width).toBeLessThan(306);
  });

  test("lay the picture centred, the ID under it and each word's lines under the ID", () => {
    const size = CARD_SIZES.ipad.large;
    const bare = cardBox(size, [], null);
    expect(bare.picture).toEqual({ x: (size.width - size.picture) / 2, y: 5, side: size.picture });
    expect(bare.lines).toEqual([]);
    expect(bare.height).toBe(5 + size.picture + 2 + 7);
    const named = cardBox(size, ["a scarf"], "A");
    expect(named.lines.map((l) => [l.look, l.text])).toEqual([
      ["id", "A"],
      ["words", "a scarf"],
    ]);
    expect(named.lines[0]?.y).toBeCloseTo(5 + size.picture + 2 + (size.label * LEADING) / 2);
    expect(named.height).toBeCloseTo(bare.height + (size.label + size.words) * LEADING);
    for (const line of named.lines) expect(line.x).toBe(size.width / 2);
    const long = cardBox(CARD_SIZES.phone.small, ["a striped scarf"], "creature-01");
    expect(long.lines.filter((l) => l.look === "words").length).toBeGreaterThan(1);
    expect(long.lines.filter((l) => l.look === "id").length).toBeGreaterThan(1);
    expect(
      long.lines
        .filter((l) => l.look === "id")
        .map((l) => l.text)
        .join(""),
    ).toBe("creature-01");
    for (const line of long.lines) {
      expect(reckon(line.text) * line.size).toBeLessThanOrEqual(CARD_SIZES.phone.small.width - 4);
    }
  });

  test("of a task's card hold its text within its frame, at least a large card's size", () => {
    const text = "Which basket holds three apples and no pears?";
    const within = (box: ReturnType<typeof taskBox>) => {
      for (const line of box.lines) {
        expect(line.look).toBe("text");
        expect(line.x + usual(line.text) * line.size).toBeLessThanOrEqual(box.width - line.x);
        expect(line.room).toBe(box.width - 2 * line.x);
        expect(line.y + (line.size * LEADING) / 2).toBeLessThanOrEqual(box.height);
      }
    };
    for (const on of ["ipad", "phone"] as const) {
      const box = taskBox(text, 96, on);
      expect(box.width).toBeGreaterThanOrEqual(CARD_SIZES[on].large.width);
      expect(box.height).toBeGreaterThanOrEqual(cardBox(CARD_SIZES[on].large, [], "A").height);
      expect(box.lines.map((l) => l.text).join(" ")).toBe(text);
      within(box);
      within(taskBox("Шишка жужжит: ЖЖЖЖЖЖЖЖЖЖЖЖ ШИШКА", 104, on));
      within(taskBox("WWWWWWWWWWWWWWWWW mmmmmmmmmmmm 🍎🍎🍎🍎🍎🍎🍎🍎🍎", 104, on));
    }
    expect(taskBox(text, 20, "phone").width).toBe(CARD_SIZES.phone.large.width);
    expect(taskBox("Short?", 200, "ipad").height).toBe(
      cardBox(CARD_SIZES.ipad.large, [], "A").height,
    );
    expect(taskBox(text.repeat(6), 200, "ipad").height).toBeGreaterThan(200);
  });

  test("of a task's card across the panel is as high as its text, an option's at least", () => {
    const text = "Сложи 27 и 45 столбиком. Какая цифра в десятках ответа?";
    const beside = taskBox(text, 286, "phone");
    const across = taskBox(text, 286, "phone", true);
    expect(across.width).toBe(286);
    expect(across.lines.map((l) => l.text).join(" ")).toBe(text);
    // The letters are larger than side by side, and the first line stays under the chosen tag.
    expect(across.lines[0]?.size).toBeGreaterThan(beside.lines[0]?.size ?? 0);
    expect(across.lines[0]?.x).toBeGreaterThan(beside.lines[0]?.x ?? 0);
    const first = across.lines[0] as { x: number; size: number };
    expect(across.height).toBeCloseTo(2 * first.x + across.lines.length * first.size * LEADING);
    expect(taskBox("Да?", 286, "phone", true).height).toBe(36);
    expect(taskBox("Да?", 700, "ipad", true).height).toBe(48);
  });

  test("of a task's card a tap chooses from leaves its tag room above the text on a phone alone", () => {
    const text = "Which basket holds three apples and no pears? And which holds one of each?";
    const still = taskBox(text, 96, "phone");
    const picked = taskBox(text, 96, "phone", false, true);
    const lower = (picked.lines[0]?.y ?? 0) - (still.lines[0]?.y ?? 0);
    expect(lower).toBeGreaterThan(0);
    expect(picked.height).toBeCloseTo(still.height + lower);
    expect(picked.lines.map((l) => ({ ...l, y: l.y - lower }))).toEqual(
      still.lines.map((l) => ({ ...l, y: expect.closeTo(l.y) })),
    );
    for (const [on, across] of [
      ["phone", true],
      ["ipad", true],
      ["ipad", false],
    ] as const) {
      expect(taskBox(text, 230, on, across, true)).toEqual(taskBox(text, 230, on, across));
    }
  });

  test("of a task's card reckon a letter at its usual width, any other sign at its widest", () => {
    expect(usual("basket")).toBeLessThan(reckon("basket"));
    expect(usual("Сложи")).toBeLessThan(reckon("Сложи"));
    expect(usual("—🍎")).toBe(reckon("—🍎"));
    expect(usual("")).toBe(0);
  });

  test("of a task's card beside others tell whether it holds each word of its text", () => {
    expect(holdsWords("Add 27 and 45.", 92, "phone")).toBe(true);
    // No word breaks, but the text takes more than three lines.
    const long = "Add 27 and 45 in a column. Then tell how many tens there are.";
    expect(holdsWords(long, 92, "phone")).toBe(false);
    expect(holdsWords(long, 92, "ipad")).toBe(true);
    expect(holdsWords("Сложи 27 и 45 столбиком.", 92, "phone")).toBe(false);
    expect(holdsWords("Сложи 27 и 45 столбиком.", 230, "ipad")).toBe(true);
    // A card is a large creature's width at least, whatever it is given.
    expect(holdsWords("two", 1, "phone")).toBe(true);
    expect(holdsWords("", 92, "phone")).toBe(true);
  });
});

describe("wrapping", () => {
  test("breaks by words within the width the widest characters take", () => {
    expect(wrap("How many apples are on the tree?", 72, 10)).toEqual([
      "How many",
      "apples are",
      "on the tree?",
    ]);
    expect(wrap("  two   words ", 600, 10)).toEqual(["two words"]);
    expect(wrap("", 60, 10)).toEqual([]);
  });

  test("breaks a word wider than a line by its characters, never inside one", () => {
    expect(wrap("ab abcdefghij", 36, 10)).toEqual(["ab", "abcde", "fghij"]);
    expect(wrap("abcdefg", 1, 10)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(wrap("🍎🍎🍎", 30, 10)).toEqual(["🍎🍎", "🍎"]);
  });

  test("leaves no mark of a broken word alone on a line where its last letter fits beside it", () => {
    expect(wrap("abcde?", 36, 10)).toEqual(["abcd", "e?"]);
    expect(wrap("abcde?!", 36, 10)).toEqual(["abcd", "e?!"]);
    expect(wrap("abcde? no", 36, 10)).toEqual(["abcd", "e? no"]);
    // No room for both, and a letter that would leave its own line empty: the mark stays alone.
    expect(wrap("ab?", 8, 10)).toEqual(["a", "b", "?"]);
    // A mark that is a word of its own was broken off no word.
    expect(wrap("abcde ?", 36, 10)).toEqual(["abcde", "?"]);
  });

  test("reckons each character by its class, wide letters and Cyrillic wider than Latin", () => {
    expect(advance(" ")).toBeLessThan(advance("i") + 0.01);
    expect(advance("i")).toBeLessThan(advance("a"));
    expect(advance("a")).toBeLessThan(advance("A"));
    expect(advance("A")).toBeLessThan(advance("W"));
    expect(advance("W")).toBe(advance("m"));
    expect(advance("Б")).toBeLessThan(advance("ж"));
    expect(advance("ж")).toBeLessThan(advance("Ж"));
    expect(advance("Ж")).toBeLessThan(advance("—"));
    expect(advance("—")).toBeLessThan(advance("🍎"));
    expect(reckon("ab")).toBeCloseTo(advance("a") + advance("b"));
    expect(reckon("🍎")).toBe(advance("🍎"));
  });

  test("lists each letter, digit and mark of a class once, and reckons it at its class", () => {
    const listed = TYPE_CLASSES.slice(0, -2).flatMap((c) => Array.from(c.characters));
    expect(new Set(listed).size).toBe(listed.length);
    const range = (from: string, to: string) =>
      Array.from({ length: to.charCodeAt(0) - from.charCodeAt(0) + 1 }, (_, i) =>
        String.fromCharCode(from.charCodeAt(0) + i),
      );
    const letters = [
      ...range("a", "z"),
      ...range("A", "Z"),
      ...range("0", "9"),
      ...range("а", "я"),
      ...range("А", "Я"),
      "ё",
      "Ё",
      "?",
    ];
    expect(listed).toEqual(expect.arrayContaining(letters));
    for (const c of TYPE_CLASSES) {
      for (const character of Array.from(c.characters)) {
        expect(advance(character), `${c.name}: ${character}`).toBe(c.reckoned);
      }
    }
    // Every size a card's lines are laid at, once each.
    expect(typeSizes()).toEqual([10, 11.5, 12, 12.5, 15]);
    // A character no class lists is reckoned wider than every listed one, and one past the basic
    // plane wider still.
    const others = TYPE_CLASSES.at(-2)?.reckoned ?? 0;
    for (const c of TYPE_CLASSES.slice(0, -2)) expect(c.reckoned, c.name).toBeLessThan(others);
    expect(others).toBeLessThan(TYPE_CLASSES.at(-1)?.reckoned ?? 0);
    // The last two hold every character no class above lists.
    expect(advance("€")).toBe(advance("—"));
    expect(advance("🦊")).toBe(advance("🍎"));
    expect(Array.from(TYPE_CLASSES.at(-1)?.characters ?? "").every((c) => c.length === 2)).toBe(
      true,
    );
  });
});

describe("the look", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  // The look of a creature, which the cards' look imports and logic's too.
  const shared = readFileSync(new URL("../creatures.css", import.meta.url), "utf8");
  const tokens = (block: string) =>
    [...block.matchAll(/(--[a-z-]+):/g)].map((m) => m[1] as string).sort();
  const lightOf = (look: string) =>
    look.slice(look.indexOf(":root {"), look.indexOf(":root[data-theme"));
  const darkOf = (look: string, after: string) =>
    look.slice(look.indexOf(":root[data-theme"), look.indexOf(after));

  test("gives each token in the dark theme too", () => {
    for (const [look, after] of [
      [css, "html,"],
      [shared, ".creature"],
    ] as const) {
      expect(tokens(lightOf(look)).length).toBeGreaterThan(0);
      expect(tokens(darkOf(look, after))).toEqual(tokens(lightOf(look)));
    }
  });

  test("imports the look of a creature and of a thing, each on a line of its own", () => {
    expect(css).toContain('\n@import "../things.css";\n@import "../creatures.css";\n');
  });

  test("paints every look a shape names, every colour and a card's lines", () => {
    const named: Look[] = [
      "ground",
      "leg",
      "tail",
      "horn",
      "shade",
      "body",
      "pattern",
      "eye",
      "pupil",
      "mouth",
      "hat",
      "band",
    ];
    const [scene, card] = one({
      eyes: "1",
      legs: "3",
      horns: "yes",
      hat: "yes",
      pattern: "spots",
      tail: "yes",
    });
    expect([...new Set(looks(creature(scene, card).shapes))].sort()).toEqual([...named].sort());
    for (const look of named) expect(shared).toMatch(new RegExp(`\\.creature \\.${look}\\b`));
    for (const colour of [...COLOURS, "plain"]) {
      expect(shared).toContain(`.creature.${colour} {`);
      expect(tokens(lightOf(shared))).toContain(`--creature-${colour}`);
      expect(tokens(lightOf(shared))).toContain(`--creature-${colour}-shade`);
    }
    for (const look of ["face", "id", "words", "text"])
      expect(css).toMatch(new RegExp(`\\.${look} \\{`));
  });
});
