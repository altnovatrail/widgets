// The pictures that take the whole panel of line: every state their vectors' moves reach within the
// panel a lesson's stages leave on a phone and an iPad, its buttons a finger's size and clear of
// each other, no text over another, and nothing moved by a state or a language; what each state
// writes; the parts a move acts on; and the words, in both languages, of a refusal.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { aloneNames } from "../../kinds/line/alone.ts";
import { aloneOf, aloneParts } from "../../kinds/line/aloneParts.ts";
import { line as kind } from "../../kinds/line/index.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { overlap, within } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import { aloneLayout, aloneMoveParts, alonePanel, aloneUndoes, stepPills } from "./alone.ts";
import type { AloneTarget } from "./alonePicture.ts";
import { aloneRefusals, aloneRefused, aloneWords, signed, whole } from "./aloneText.ts";
import { bounds } from "./shapes.ts";
import type { Language } from "./text.ts";

/** A phone's narrowest panel, a wider phone's, two of a shared screen, the test host's and the widest paper's. */
const WIDTHS = [288, 298, 481, 540, PAGE_WIDTH, 800] as const;
/** The most a panel takes under a step's words, on a phone — 46 of it the learner's undo — and an iPad. */
const TALLEST = { phone: 304, ipad: 424 } as const;
const LANGUAGES: readonly Language[] = ["en", "ru"];
const OTHER = { en: "That cannot be done here.", ru: "Здесь так нельзя." } as const;

const folder = new URL("../../kinds/line/vectors/", import.meta.url);

interface Written {
  readonly scene: Record<string, unknown>;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: Move; readonly state?: State }[])[];
}

const pictured = readdirSync(folder).flatMap((file) => {
  const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as Written;
  const names = Object.keys((vector.scene.operations ?? {}) as object);
  if (vector.start === undefined || !names.some((name) => aloneNames.includes(name as never))) {
    return [];
  }
  return [{ file: file.replace(".json", ""), vector, scene: read(vector.scene) }];
});

/** A scene as the kind reads it; throws where it refuses it. */
function read(input: unknown): Scene {
  const r = kind.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

/** The scene of a picture from its operation alone. */
const given = (name: string, options: unknown): Scene =>
  read({ line: { places: 2 }, operations: { [name]: options } });

const named = (file: string): Scene => {
  const found = pictured.find((one) => one.file === file);
  if (found === undefined) throw new Error(`no vector ${file}`);
  return found.scene;
};

const play = (scene: Scene, state: State, move: Move) =>
  kind.play(scene, state, move, { version: 0, seed: "0" });

/** The state the moves lead to from the scene's start; throws at one the rules refuse. */
function stateAfter(scene: Scene, ...moves: readonly Move[]): State {
  return moves.reduce((state, move) => {
    const played = play(scene, state, move);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, kind.start(scene));
}

/** The states the vector's moves pass, suppositions among them, and those a few moves reach. */
function reached({ scene, vector }: (typeof pictured)[number]): readonly State[] {
  const all = new Map<string, State>();
  const add = (state: State) => all.set(JSON.stringify(state), state);
  add(kind.start(scene));
  for (const { state } of vector.sequences.flat()) if (state !== undefined) add(state);
  for (let round = 0; round < 2; round += 1) {
    for (const state of [...all.values()].slice(0, 12)) {
      for (const move of kind.moves(scene, state)) {
        const played = play(scene, state, move);
        if (played.ok) add(played.state);
      }
    }
  }
  return [...all.values()].slice(0, 60);
}

/** The cards a picture may have chosen beside its state: none, and where cards are chosen, two of them. */
const choices = (scene: Scene): readonly (number | undefined)[] => {
  const { picture } = aloneLayout(scene, 298);
  const cards = picture
    .targets(kind.start(scene))
    .flatMap(({ card }) => (card === undefined ? [] : [card]));
  return [undefined, ...cards.slice(0, 2)];
};

/** The texts a state writes on the picture, without the words of its buttons. */
const written = (scene: Scene, state: State, lang: Language = "en") =>
  aloneLayout(scene, 298)
    .picture.shown(state, lang)
    .flatMap((drawn) =>
      drawn.el === "text" && !drawn.look.startsWith("pic-button") ? [drawn.text] : [],
    );

/** The looks a part is named with at a state, by its ID. */
const looks = (scene: Scene, state: State, lang: Language = "en", chosen?: number) =>
  new Map(
    aloneLayout(scene, 298)
      .picture.parts(state, lang, chosen)
      .map(({ id, look }) => [id, look]),
  );

/** What a tap on a part plays at a state. */
function tap(scene: Scene, state: State, id: string, chosen?: number): AloneTarget {
  const target = aloneLayout(scene, 298)
    .picture.targets(state, chosen)
    .find((one) => one.id === id);
  if (target === undefined) throw new Error(`no target ${id}`);
  return target;
}

describe("every scene with a picture of its own", () => {
  test("keeps its parts, its figures and its words in the panel, clear of each other", {
    timeout: 120_000,
  }, () => {
    expect(pictured.length).toBeGreaterThan(30);
    for (const one of pictured) {
      const { file, scene } = one;
      const ids = new Set(aloneParts(scene)?.map(({ id }) => id));
      const sorts = ids.has("lay-up");
      for (const width of WIDTHS) {
        const l = aloneLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        expect(l.height, `${file} at ${width}`).toBeLessThanOrEqual(
          TALLEST[width < 480 ? "phone" : "ipad"],
        );
        const stands = new Map<string, Box>();
        for (const state of reached(one)) {
          for (const chosen of choices(scene)) {
            const said = `${file} at ${width}: ${JSON.stringify(state)}`;
            for (const lang of LANGUAGES) {
              const texts: [string, Box][] = [];
              for (const drawn of l.picture.shown(state, lang, chosen)) {
                const { x0, y0, x1, y1 } = bounds(drawn);
                const box = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
                if (drawn.el !== "text") {
                  expect(within(box, panel), `${said} ${drawn.look}`).toBe(true);
                  continue;
                }
                // A face wider than its room is squeezed into it.
                const wide = Math.min(box.width, drawn.room ?? box.width);
                const fitted = { ...box, x: drawn.x - wide / 2, width: wide };
                expect(within(fitted, panel), `${said} ${drawn.text}`).toBe(true);
                for (const [other, b] of texts) {
                  expect(overlap(fitted, b), `${said}: ${drawn.text} over ${other}`).toBe(false);
                }
                texts.push([drawn.text, fitted]);
              }
              const laid = l.picture.parts(state, lang, chosen);
              expect(new Set(laid.map(({ id }) => id)).size).toBe(laid.length);
              for (const part of laid) {
                expect(within(part.box, panel), `${said} ${part.id}`).toBe(true);
                expect(part.label).not.toBe("");
                expect(ids.has(part.id), `${said} ${part.id}`).toBe(true);
                // A step laid stands on whichever line the learner lays it.
                const free = sorts && part.id.startsWith("step-");
                expect(part.box, `${said} ${part.id}`).toEqual(
                  (free ? undefined : stands.get(part.id)) ?? part.box,
                );
                stands.set(part.id, part.box);
              }
            }
            const taps = l.picture.targets(state, chosen);
            for (const [i, { id, box }] of taps.entries()) {
              expect(Math.min(box.width, box.height), `${said} ${id}`).toBeGreaterThanOrEqual(24);
              expect(stands.get(id), `${said} ${id}`).toEqual(box);
              for (const other of taps.slice(i + 1)) {
                expect(overlap(box, other.box), `${said}: ${id} and ${other.id}`).toBe(false);
              }
            }
          }
        }
      }
    }
  });

  test("draws a button faint where the rules refuse its tap now, and says why in both languages", {
    timeout: 60_000,
  }, () => {
    let faint = 0;
    let refused = 0;
    for (const one of pictured) {
      const { file, scene } = one;
      const { name, picture } = aloneLayout(scene, 298);
      for (const state of reached(one)) {
        for (const chosen of choices(scene)) {
          const buttons = picture
            .shown(state, "en", chosen)
            .filter((drawn) => drawn.el === "rect" && drawn.look.startsWith("pic-button"))
            .map((drawn) => ({ drawn, at: bounds(drawn) }));
          for (const target of picture.targets(state, chosen)) {
            if (target.card !== undefined) continue;
            const played = target.plays && play(scene, state, target.plays);
            const reason = target.refused ?? (played?.ok === false ? played.reason : undefined);
            const said = `${file} ${target.id}: ${JSON.stringify(state)}`;
            if (reason !== undefined) {
              refused += 1;
              for (const lang of LANGUAGES) {
                expect(aloneRefusals(name, lang), `${said} ${reason}`).toContain(
                  aloneRefused(name, reason, lang),
                );
              }
            }
            const button = buttons.find(
              ({ at }) => at.x0 === target.box.x && at.y0 === target.box.y,
            );
            if (button === undefined) continue;
            expect(button.drawn.look.endsWith(" off"), said).toBe(reason !== undefined);
            faint += reason === undefined ? 0 : 1;
          }
        }
      }
    }
    expect(faint).toBeGreaterThan(40);
    expect(refused).toBeGreaterThan(faint);
  });

  test("marks the parts a move acts on, each a part of the picture", { timeout: 60_000 }, () => {
    for (const one of pictured) {
      const ids = new Set(aloneParts(one.scene)?.map(({ id }) => id));
      for (const state of reached(one).slice(0, 12)) {
        for (const move of kind.moves(one.scene, state)) {
          const acted = aloneMoveParts(move);
          expect(acted.length, `${one.file} ${JSON.stringify(move)}`).toBeGreaterThan(0);
          expect(acted.filter((id) => !ids.has(id))).toEqual([]);
        }
      }
    }
    expect(aloneMoveParts({ zero: { suppose: { places: 5, count: "all" } } })).toEqual([]);
    expect(aloneMoveParts({ axes: { suppose: [1, 1] } })).toEqual([]);
    expect(aloneMoveParts({ stack: { suppose: { cuts: 3, each: "half" } } })).toEqual([]);
    expect(aloneMoveParts({ beside: { suppose: [1, 2] } })).toEqual([]);
    expect(aloneMoveParts({ post: { at: 1 } })).toEqual([]);
    expect(aloneMoveParts({})).toEqual([]);
    expect(aloneMoveParts({ beside: { link: [3, 6] } })).toEqual(["card-3", "card-6"]);
    expect(aloneMoveParts({ zero: { pair: 2 } })).toEqual(["minus-2", "2"]);
  });

  test("numbers the parts of the best path in their turn, in the panel, a run by its ends", () => {
    const row = named("line-beside-row");
    const l = aloneLayout(row, 288);
    const boxes = new Map(
      l.picture.parts(kind.start(row), "en").map(({ id, box }) => [id, box] as const),
    );
    const marks = [
      { id: "card-1", kind: "path", label: "1" },
      { id: "card-3", kind: "path", label: "2 4" },
      { id: "card-4", kind: "path", label: "3 5 6 7" },
      { id: "card-2", kind: "hint" },
      { id: "no-part", kind: "path", label: "8" },
    ];
    const pills = stepPills(marks, boxes, l);
    expect(pills.flatMap((drawn) => (drawn.el === "text" ? [drawn.text] : []))).toEqual([
      ...["1", "2 4", "3 5–7"],
    ]);
    for (const drawn of pills) {
      expect(within(boxed(bounds(drawn)), { x: 0, y: 0, width: 288, height: l.height })).toBe(true);
    }
  });

  test("names the picture in both languages, and lays the learner's undo over a stack alone", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of pictured) {
      const [en, ru] = LANGUAGES.map((lang) => alonePanel(scene, lang));
      expect(en, file).toMatch(/^[A-Z]/);
      expect(ru, file).toMatch(/^[А-Я]/);
      expect(aloneUndoes(scene)).toBe(aloneOf(scene)?.name === "stack");
    }
    const plain = read({ line: { places: 4 }, operations: { post: {} } });
    expect(alonePanel(plain, "en")).toBe("");
    expect(aloneUndoes(plain)).toBe(false);
    expect(() => aloneLayout(plain, 298)).toThrow("no picture of its own");
  });

  test("words a reason no tap brings in one line for all", () => {
    for (const lang of LANGUAGES) {
      expect(aloneRefused("zero", "no-such", lang)).toBe(OTHER[lang]);
      expect(aloneWords(lang).keys).not.toBe("");
    }
    // One reason, two words: two cards joined, and a card for the row.
    expect(aloneRefused("beside", "no-fit", "en")).not.toBe(
      aloneRefused("beside", "no-fit-row", "en"),
    );
  });
});

describe("a row through zero", () => {
  const key = named("below-zero-6-key");

  test("writes a number below zero with the minus sign, in both languages", () => {
    expect([whole(-7), whole(0), whole(3), signed(-7), signed(0), signed(3)]).toEqual(
      ["−7", "0", "3", "−7", "0", "+3"], // U+2212, no hyphen
    );
    for (const lang of LANGUAGES) {
      expect(written(key, kind.start(key), lang).slice(0, 8)).toEqual(
        expect.arrayContaining(["−3", "−2", "−1", "0", "1", "2", "3"]),
      );
      expect(written(key, kind.start(key), lang).join(" ")).not.toContain("-");
    }
  });

  test("sums the row where the scene writes the sum, a question where it does not", () => {
    expect(written(key, kind.start(key))).toContain("Sum: 0");
    const on = stateAfter(key, { zero: { pair: 3 } }, { zero: { end: "more" } });
    expect(written(key, on, "ru")).toContain("Сумма: 4");
    expect(looks(key, on).get("minus-3")).toBe("out, with its pair it makes 0");
    const riddle = named("below-zero-6-riddle");
    expect(written(riddle, kind.start(riddle))).toContain("Sum: ?");
    expect(looks(riddle, kind.start(riddle)).get("sum")).toBe("Sum: ?");
  });

  test("numbers the numbers of an option in the order it counts them", () => {
    const fork = named("below-zero-6-fork");
    const tried = (count: string) =>
      stateAfter(fork, { zero: { suppose: { places: 8, count } } } as Move);
    expect(written(fork, tried("no-zero"))).toContain("Numbers counted: 7");
    expect(written(fork, tried("tail"), "ru")).toContain("Посчитано чисел: 3");
    expect(looks(fork, tried("no-zero")).get("0")).toBe("");
    expect(looks(fork, tried("all")).get("0")).toBe("counted as number 3");
  });

  test("takes the pairs of a long row out by one button, and no card of it by a tap", () => {
    const long = named("below-zero-6-own-sum");
    const { picture } = aloneLayout(long, 288);
    expect(picture.targets(kind.start(long)).map(({ id }) => id)).toEqual(["pairs"]);
    const out = stateAfter(long, tap(long, kind.start(long), "pairs").plays as Move);
    expect(tap(long, out, "pairs").plays).toEqual({ zero: { pairs: "back" } });
  });
});

describe("steps along two lines", () => {
  test("writes each step with its sign and where each line stands", () => {
    const up = named("coordinates-6-key-up");
    expect(written(up, kind.start(up))).toEqual(
      expect.arrayContaining(["across", "up", "+1", "−3", "−5", "+7", "= 0", "= 12"]),
    );
    const turned = stateAfter(up, { axes: { turn: 6 } });
    expect(written(up, turned, "ru")).toEqual(expect.arrayContaining(["вбок", "−6", "= 0"]));
    expect(looks(up, turned).get("step-6")).toBe("goes down");
    expect(looks(up, turned).get("way")).toBe("ends 0 across and 0 up");
  });

  test("keeps the end to the learner where the scene asks it, and names one supposed", () => {
    const fork = named("coordinates-6-fork");
    const tried = stateAfter(fork, { axes: { suppose: [7, 0] } });
    expect(written(fork, tried)).toContain("= ?");
    expect(looks(fork, tried).get("way")).toBe("supposed 7 across and 0 up");
    expect(looks(fork, tried, "ru").get("way")).toBe("догадка: вбок 7, вверх 0");
    expect(looks(fork, kind.start(fork)).get("step-1")).toBe("not walked yet");
  });

  test("stands apart from the start where the way begins elsewhere", () => {
    const from = named("coordinates-6-own-from");
    expect(written(from, kind.start(from))).toEqual(expect.arrayContaining(["from −3", "from 5"]));
  });

  test("keeps a finger's width to ten steps on a screen of any width", () => {
    const ten = given("axes", { steps: Array.from({ length: 10 }, () => 2), write: true });
    for (let width = 288; width <= 800; width += 8) {
      const l = aloneLayout(ten, width);
      const taps = l.picture.targets(kind.start(ten));
      expect(taps).toHaveLength(10);
      for (const { box } of taps) expect(box.width, String(width)).toBeGreaterThanOrEqual(24);
      expect(l.height, String(width)).toBeLessThanOrEqual(TALLEST[width <= 480 ? "phone" : "ipad"]);
    }
  });

  test("lays the steps to sort on two lines in their turn", () => {
    const sort = named("coordinates-6-key-sort");
    const laid = stateAfter(sort, { axes: { lay: "across" } }, { axes: { lay: "up" } });
    expect(written(sort, laid)).toContain("Step 3, length 3: where does it go?");
    expect(looks(sort, laid).get("up")).toBe("2");
    const all = stateAfter(
      sort,
      ...["across", "up", "across", "up", "across", "up", "across"].map(
        (lay): Move => ({ axes: { lay } }),
      ),
    );
    expect(written(sort, all, "ru")).toContain("Все шаги разложены");
  });
});

describe("a strip cut in a stack", () => {
  test("writes the cuts and the pieces, and the most there can be where the scene writes it", () => {
    const key = named("weighings-6-key");
    expect(written(key, kind.start(key))).toEqual(
      expect.arrayContaining(["Cuts: 0 · Pieces: 1", "At most: 1"]),
    );
    const two = stateAfter(key, { stack: { cut: "halves" } }, { stack: { cut: "halves" } });
    expect(written(key, two, "ru")).toEqual(
      expect.arrayContaining(["Разрезов: 2 · Кусков: 4", "Не больше: 2 → 4"]),
    );
    expect(looks(key, two).get("strip")).toBe("4 of length 3");
    const fork = named("weighings-6-fork");
    const asked = stateAfter(fork, { stack: { cut: "halves" } });
    expect(written(fork, asked)).toContain("Questions: 1 · Numbers left: 13");
    const fifty = named("weighings-6-own-50");
    expect(written(fifty, stateAfter(fifty, { stack: { cut: "halves" } }))).toContain(
      "Enough for: 2",
    );
  });

  test("lays one bar for each piece, at most sixteen on each other", () => {
    const thirty = named("weighings-6-own-30");
    const cut: Move = { stack: { cut: "halves" } };
    const state = stateAfter(thirty, cut, cut, cut, cut, cut);
    const bars = aloneLayout(thirty, 288)
      .picture.shown(state, "en")
      .filter((drawn) => drawn.look === "alone-piece")
      .map((drawn) => bounds(drawn));
    expect(bars).toHaveLength(30);
    expect(new Set(bars.map(({ x0 }) => Math.round(x0))).size).toBe(2);
    expect(bars.some((a, i) => bars.slice(i + 1).some((b) => overlap(boxed(a), boxed(b))))).toBe(
      false,
    );
  });

  test("cuts at a place by its button, up to the middle of the strip", () => {
    const at = named("weighings-6-key-place");
    const start = kind.start(at);
    expect(tap(at, start, "cut-6").plays).toEqual({ stack: { at: 6 } });
    const off = (state: State) =>
      aloneLayout(at, 288)
        .picture.shown(state, "en")
        .filter((drawn) => drawn.el === "rect" && drawn.look === "pic-button off").length;
    expect(off(start)).toBe(0);
    expect(off(stateAfter(at, { stack: { at: 6 } }))).toBeGreaterThan(0);
  });
});

describe("cards with a rule for two neighbours", () => {
  test("draws a line between two cards clear of every other card", () => {
    for (const count of [4, 5, 6, 7, 8]) {
      // Any two of these fit, so a line goes between each pair.
      const cards = Array.from({ length: count }, (_, i) => 2 * i + 1);
      const scene = given("beside", { cards, rule: { apart: 2 }, play: "lay", drawn: true });
      for (const width of WIDTHS) {
        const { picture } = aloneLayout(scene, width);
        const state = kind.start(scene);
        const boxes = picture.parts(state, "en").filter(({ id }) => id.startsWith("card-"));
        const lines = picture.shown(state, "en").filter(({ look }) => look === "alone-join");
        expect(lines.length).toBe((cards.length * (cards.length - 1)) / 2);
        for (const drawn of lines) {
          const { x0, y0, x1, y1 } = bounds(drawn);
          const ends = boxes.filter(({ box }) => touches(box, [x0, y0, x1, y1]));
          expect(ends.length).toBeGreaterThanOrEqual(2);
        }
        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) {
            for (const c of boxes) {
              if (c === a || c === b) continue;
              expect(crosses(middleOf(a.box), middleOf(b.box), c.box), `${cards}: ${c.id}`).toBe(
                false,
              );
            }
          }
        }
      }
    }
  });

  test("chooses a card, joins it with a second, or with all that fit it", () => {
    const key = named("paths-6-key");
    const start = kind.start(key);
    expect(tap(key, start, "card-1")).toMatchObject({ card: 1 });
    expect(tap(key, start, "card-3", 1).plays).toEqual({ beside: { link: [1, 3] } });
    expect(tap(key, start, "card-1", 1).card).toBe(1);
    expect(tap(key, start, "all").refused).toBe("choose-first");
    expect(tap(key, start, "all", 1).plays).toEqual({ beside: { all: 1 } });
    expect(looks(key, start, "en", 1).get("card-1")).toBe("chosen, lines: 0");
    const joined = stateAfter(key, { beside: { all: 1 } });
    expect(looks(key, joined).get("card-1")).toBe("lines: 3");
    expect(looks(key, joined, "ru").get("line-1-3")).toBe("проведена");
  });

  test("lays a card at the end it fits, and says so of one that fits at neither", () => {
    const riddle = named("paths-6-riddle");
    const one = stateAfter(riddle, { beside: { lay: 1 } });
    expect(tap(riddle, one, "card-2").refused).toBe("no-fit-row");
    expect(tap(riddle, one, "card-3").plays).toEqual({ beside: { lay: 3 } });
    expect(tap(riddle, one, "place-1").plays).toEqual({ beside: { take: 1 } });
    expect(looks(riddle, one, "ru").get("place-1")).toBe("карточка 1");
    expect(looks(riddle, one).get("card-1")).toBe("in the row");
    // The widget does not name the cards that fit before the learner lays them.
    expect([...looks(riddle, one).keys()].some((id) => id.startsWith("line-"))).toBe(false);
  });

  test("rings the cards an option stands at the ends, and those it leaves inside", () => {
    const fork = named("paths-6-fork");
    const tried = looks(fork, stateAfter(fork, { beside: { suppose: [2, 12] } }));
    expect(tried.get("card-2")).toContain("supposed at an end");
    expect(tried.get("card-9")).toContain("cannot stand inside");
    const right = looks(fork, stateAfter(fork, { beside: { suppose: [9, 8] } }));
    expect([...right.values()].join()).not.toContain("cannot stand inside");
  });
});

/** A figure's bounds as a box, a hair within them. */
function boxed({ x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }): Box {
  return { x: x0 + 0.1, y: y0 + 0.1, width: x1 - x0 - 0.2, height: y1 - y0 - 0.2 };
}

function middleOf(b: Box): readonly [number, number] {
  return [b.x + b.width / 2, b.y + b.height / 2];
}

/** Whether one of a line's ends lies in a box, whichever way its bounds were drawn. */
function touches(b: Box, [x0, y0, x1, y1]: readonly number[]): boolean {
  const [x, y] = middleOf(b);
  const near = (n: number, a = 0, c = 0) => Math.min(Math.abs(n - a), Math.abs(n - c)) < 4;
  return near(x, x0, x1) && near(y, y0, y1);
}

/** Whether the line between two points passes through a box, read at a hundred points of it. */
function crosses(a: readonly [number, number], b: readonly [number, number], box: Box): boolean {
  return Array.from({ length: 101 }, (_, i) => i / 100).some((t) => {
    const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height;
  });
}
