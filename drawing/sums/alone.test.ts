// The pictures of sums that take the whole panel: every state their vectors' moves reach within the
// panel a lesson's stages leave on a phone and an iPad, each tap a finger's size and clear of the
// others, no text over another, and nothing moved by a state, a place chosen or a language; what a
// state writes; what a tap means with a place chosen and with none; the parts a move acts on; what a
// step hides; what a showing of the solver lays; and the words, in both languages, of a refusal.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Move, Scene, State } from "../../kinds/sums/kind.ts";
import { parts as partsOf } from "../../kinds/sums/parts.ts";
import type { Alone } from "../../kinds/sums/pictures.ts";
import { answer } from "../../kinds/sums/showings.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { aloneButtons, aloneLaid, aloneMoveParts, alonePanel, frameFrom } from "./alone.ts";
import type { PictureTap } from "./alonePicture.ts";
import { aloneRefusals, aloneRefused } from "./aloneText.ts";
import { mayRefuse, movedParts, refusalWords } from "./gesture.ts";
import { panelLayout } from "./layout.ts";
import { panelMarks } from "./marks.ts";
import { answerShown, shownLaid, stepsShown } from "./showings.ts";
import type { Language } from "./text.ts";
import { aloneVectors, named, overlap, sceneOf, within } from "./vectors.fixture.ts";

/** A phone's narrowest panel, a wider phone's, two of a shared screen, the test host's and the widest paper's. */
const WIDTHS = [288, 298, 481, 540, PAGE_WIDTH, 800] as const;
/** The most a panel takes under a step's words, on a phone and an iPad. */
const TALLEST = { phone: 304, ipad: 424 } as const;
const LANGUAGES: readonly Language[] = ["en", "ru"];

const aloneOf = (scene: Scene): Alone => {
  if (scene.alone === null) throw new Error("the scene has no picture of its own");
  return scene.alone;
};
const play = (scene: Scene, state: State, move: Move) =>
  sums.play(scene, state, move, { version: 0, seed: "0" });
const next = (scene: Scene, state: State, move: Move): State => {
  const played = play(scene, state, move);
  if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
  return played.state;
};
const stateAt = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => next(scene, state, move), sums.start(scene));

const lay = (letter: string, digit: number): Move => ({ weights: { lay: { letter, digit } } });
const count = (sum: number): Move => ({ tally: { count: sum } });
const on: Move = { window: { slide: "on" } };

/** The looks a picture draws at a state, of its figures and its texts. */
const drawn = (scene: Scene, state: State, chosen?: string, lang: Language = "en") =>
  aloneLaid(aloneOf(scene), 288).picture.shown({ state, lang, chosen });
/** The texts a look names at a state. */
const written = (scene: Scene, state: State, look: string, lang: Language = "en") =>
  drawn(scene, state, undefined, lang).flatMap((one) =>
    one.el === "text" && one.look.split(" ")[0] === look ? [one.text] : [],
  );
const looks = (scene: Scene, state: State, chosen?: string) =>
  new Map(
    aloneLaid(aloneOf(scene), 288)
      .picture.parts({ state, lang: "en", chosen })
      .map(({ id, look }) => [id, look]),
  );
const tap = (scene: Scene, state: State, id: string, chosen?: string): PictureTap => {
  const target = aloneLaid(aloneOf(scene), 288)
    .picture.targets({ state, lang: "en", chosen })
    .find((one) => one.id === id);
  if (target === undefined) throw new Error(`no target ${id}`);
  return target.tap;
};

describe("every scene with a picture of its own", () => {
  test("keeps its parts, its figures and its words in the panel, clear of each other", {
    timeout: 120_000,
  }, () => {
    expect(aloneVectors.length).toBeGreaterThan(40);
    for (const { file, scene, states } of aloneVectors) {
      const alone = aloneOf(scene);
      const ids = partsOf(scene).map(({ id }) => id);
      for (const width of WIDTHS) {
        const l = aloneLaid(alone, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        expect(l.height, `${file} at ${width}`).toBeLessThanOrEqual(TALLEST[l.device]);
        const stands = new Map<string, Box>();
        const choices = [
          undefined,
          ...l.picture
            .targets({ state: sums.start(scene), lang: "en" })
            .flatMap(({ tap: { chooses } }) => chooses ?? [])
            .slice(0, 2),
        ];
        for (const state of [sums.start(scene), ...states]) {
          for (const chosen of choices) {
            const said = `${file} at ${width}: ${JSON.stringify(state)}`;
            for (const lang of LANGUAGES) {
              const view = { state, lang, chosen };
              const texts: [string, Box][] = [];
              for (const one of l.picture.shown(view)) {
                const { x0, y0, x1, y1 } = bounds(one);
                const box = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
                if (one.el !== "text") {
                  expect(within(box, panel), `${said} ${one.look}`).toBe(true);
                  continue;
                }
                // A face wider than its room is squeezed into it.
                const wide = Math.min(box.width, one.room ?? box.width);
                const fitted = { ...box, x: one.x - wide / 2, width: wide };
                expect(within(fitted, panel), `${said} ${one.text}`).toBe(true);
                for (const [other, b] of texts) {
                  expect(overlap(fitted, b), `${said}: ${one.text} over ${other}`).toBe(false);
                }
                texts.push([one.text, fitted]);
              }
              const laid = l.picture.parts(view);
              expect(
                laid.map(({ id }) => id),
                said,
              ).toEqual(ids);
              for (const part of laid) {
                expect(within(part.box, panel), `${said} ${part.id}`).toBe(true);
                expect(part.label).not.toBe("");
                // The frame alone goes along the row.
                if (part.id === "frame") continue;
                expect(part.box, `${said} ${part.id}`).toEqual(stands.get(part.id) ?? part.box);
                stands.set(part.id, part.box);
              }
            }
            const taps = l.picture.targets({ state, lang: "en", chosen });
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

  test("plays each of its moves by the taps of its parts, and a supposition by none", {
    timeout: 60_000,
  }, () => {
    let played = 0;
    for (const { file, scene } of aloneVectors) {
      const { picture } = aloneLaid(aloneOf(scene), 288);
      let state = sums.start(scene);
      for (let n = 0; n < 12; n += 1) {
        const [move] = sums.moves(scene, state);
        if (move === undefined || sums.meets(scene, state)) break;
        let chosen: string | undefined;
        let plays: Move | undefined;
        for (const id of aloneMoveParts(aloneOf(scene), move)) {
          const target = picture
            .targets({ state, lang: "en", chosen })
            .find((one) => one.id === id);
          chosen = target?.tap.chooses;
          plays = target?.tap.plays;
        }
        expect(plays, `${file}: ${JSON.stringify(move)}`).toEqual(move);
        const next = play(scene, state, move);
        if (!next.ok) throw new Error(next.reason);
        state = next.state;
        played += 1;
      }
    }
    expect(played).toBeGreaterThan(50);
    const supposed: readonly [string, Move][] = [
      ["digits-6-fork", { weights: { suppose: 142 } }],
      ["number-puzzles-6-fork", { window: { suppose: { cell: 10, number: 3 } } }],
      ["impossible-6-fork", { tally: { suppose: { share: 3 } } }],
    ];
    for (const [file, move] of supposed) {
      expect(aloneMoveParts(aloneOf(named(file)), move)).toEqual([]);
    }
  });

  test("says why the rules refuse a tap, in both languages, in the room of its line", {
    timeout: 60_000,
  }, () => {
    let refused = 0;
    for (const { scene, states } of aloneVectors) {
      const { picture } = aloneLaid(aloneOf(scene), 288);
      for (const state of [sums.start(scene), ...states]) {
        const targets = picture.targets({ state, lang: "en" });
        for (const chosen of [undefined, ...targets.flatMap(({ tap: t }) => t.chooses ?? [])]) {
          for (const target of picture.targets({ state, lang: "en", chosen })) {
            const made =
              target.tap.plays === undefined ? undefined : play(scene, state, target.tap.plays);
            const reason = target.tap.refused ?? (made?.ok === false ? made.reason : undefined);
            if (reason === undefined) continue;
            refused += 1;
            for (const lang of LANGUAGES) {
              // Each has words of its own, none the line's last resort.
              expect(aloneRefusals(lang).slice(0, -1), reason).toContain(
                aloneRefused(reason, lang),
              );
            }
          }
        }
      }
      expect(mayRefuse(scene)).toBe(true);
      expect(refusalWords(scene, "ru")).toEqual(aloneRefusals("ru"));
    }
    expect(refused).toBeGreaterThan(100);
    expect(aloneRefused("no-such-reason", "en")).toBe(aloneRefusals("en").at(-1));
  });

  test("is named in both languages, and its buttons are the learner's moves", {
    timeout: 60_000,
  }, () => {
    for (const { scene } of aloneVectors) {
      const [en, ru] = LANGUAGES.map((lang) => alonePanel(aloneOf(scene), lang));
      expect(en).toMatch(/^[A-Z][a-z ]+$/);
      expect(ru).toMatch(/^[А-Я][а-я, ]+$/);
    }
    expect(aloneButtons(named("number-puzzles-6-key"))).toEqual(["back", "on"]);
    expect(aloneButtons(named("impossible-6-key"))).toEqual(["can", "never"]);
    expect(aloneButtons(named("sums-key"))).toEqual([]);
  });
});

describe("digits with their weights", () => {
  const key = named("digits-6-key");

  test("write what each digit makes and what there is so far, and no more", () => {
    const state = stateAt(key, lay("A", 6), lay("B", 7));
    expect(written(key, state, "pic-line")).toEqual([
      ...["× 111", "= 666", "× 11", "= 77", "× 1", "So far: 743"],
    ]);
    expect(looks(key, state).get("digit-A")).toBe("6, makes 666");
    expect(looks(key, state).get("number-1")).toBe("ABC");
    expect(looks(key, state).get("number-2")).toBe("AB, 67");
    // Where the scene tells no weight, the panel writes none.
    const bare = named("digits-6-own-year");
    expect(written(bare, stateAt(bare, lay("A", 5)), "pic-line")).toEqual([]);
  });

  test("write a fork's numbers added up, red where they miss the sum", () => {
    const fork = named("digits-6-fork");
    const says = (number: number) =>
      drawn(fork, stateAt(fork, { weights: { suppose: number } })).flatMap((one) =>
        one.el === "text" && /breaks|holds/.test(one.look) ? [[one.text, one.look]] : [],
      );
    expect(says(169)).toEqual([["169 + 69 + 9 = 247", "pic-line breaks"]]);
    expect(says(142)).toEqual([["142 + 42 + 2 = 186", "pic-line holds"]]);
    expect(looks(fork, stateAt(fork, { weights: { suppose: 169 } })).get("digit-B")).toBe(
      "6, supposed, makes 120",
    );
  });

  test("write what cards come to once each letter has one, and dim a card in its place", () => {
    const scene = named("digits-6-own-largest");
    const all = [lay("A", 3), lay("B", 8), lay("C", 6), lay("D", 1)];
    expect(looks(scene, stateAt(scene, ...all.slice(0, 3))).get("sum")).toBe("?");
    expect(looks(scene, stateAt(scene, ...all)).get("sum")).toBe("185");
    const spent = drawn(scene, stateAt(scene, lay("A", 3))).filter(
      (d) => d.look === "pic-card spent",
    );
    expect(spent).toHaveLength(1);
  });

  test("light every tile of the letter chosen, and take a digit off by its card or a second tap", () => {
    const start = sums.start(key);
    const lit = drawn(key, start, "digit-A").filter(({ look }) => look === "pic-tile chosen");
    expect(lit).toHaveLength(3);
    const six = stateAt(key, lay("A", 6));
    const off = { plays: { weights: { take: "A" } } };
    expect(tap(key, start, "box-6")).toEqual({ refused: "place-first" });
    expect(tap(key, six, "digit-A")).toEqual({ chooses: "digit-A" });
    expect(tap(key, six, "digit-A", "digit-A")).toEqual(off);
    expect(tap(key, six, "box-6", "digit-A")).toEqual(off);
    expect(tap(key, six, "box-7", "digit-A")).toEqual({ plays: lay("A", 7) });
    expect(aloneMoveParts(aloneOf(key), { weights: { take: "A" } })).toEqual([
      "digit-A",
      "digit-A",
    ]);
  });
});

describe("a frame along a row", () => {
  const key = named("number-puzzles-6-key");

  test("marks the cell it let go and the one it took alike, once it has moved", () => {
    const swapped = (state: State) =>
      drawn(key, state).filter(({ look }) => look === "pic-swapped").length;
    expect(swapped(sums.start(key))).toBe(0);
    const moved = stateAt(key, on, on);
    expect(swapped(moved)).toBe(2);
    expect(looks(key, moved).get("cell-2")).toBe("4, given, just left the frame");
    expect(looks(key, moved).get("cell-5")).toBe("empty, just came into the frame");
    expect(looks(key, moved).get("frame")).toBe("holds cells 3, 4, 5: ? + ? + ? = 20");
  });

  test("marks the two cells by the way the frame came, back and round a ring too", () => {
    const back: Move = { window: { slide: "back" } };
    const ring = named("number-puzzles-6-own-ring");
    const marked = (scene: Scene, ...moves: readonly Move[]) => {
      let state = sums.start(scene);
      let from: State | undefined;
      for (const move of moves) {
        const to = next(scene, state, move);
        from = frameFrom(scene, state, to, from);
        state = to;
      }
      const { picture } = aloneLaid(aloneOf(scene), 288);
      const parts = picture.parts({ state, lang: "en", from });
      const cellOf = (words: string) => parts.find(({ look }) => look.endsWith(words))?.id;
      return [cellOf("just left the frame"), cellOf("just came into the frame")];
    };
    expect(marked(key, on, on, back)).toEqual(["cell-5", "cell-2"]);
    expect(marked(key, on, back)).toEqual(["cell-4", "cell-1"]);
    // A number carried leaves the frame, and its marks, where they were.
    expect(marked(key, on, back, { window: { carry: { from: 2, to: 5 } } })).toEqual([
      "cell-4",
      "cell-1",
    ]);
    expect(marked(ring, back)).toEqual(["cell-3", "cell-8"]);
    expect(marked(ring, back, on)).toEqual(["cell-8", "cell-3"]);
    // A figure has no frame.
    expect(frameFrom(named("sums-key"), {}, {}, undefined)).toBeUndefined();
  });

  test("writes what its numbers make once each is there, as they are", () => {
    const wrong = stateAt(
      key,
      { window: { write: { cell: 1, number: 8 } } },
      {
        window: { write: { cell: 3, number: 7 } },
      },
    );
    expect(written(key, wrong, "pic-line").at(-1)).toBe("8 + 4 + 7 = 19");
    const product = named("number-puzzles-6-own-product");
    expect(written(product, sums.start(product), "pic-line")).toEqual([
      "Every 3 in a row multiply to 60",
      "3 × ? × ? = 60",
    ]);
    const riddle = named("number-puzzles-6-riddle");
    expect(written(riddle, sums.start(riddle), "pic-line", "ru")).toEqual([
      "Сумма любых 3 подряд одна и та же",
      "5 + ? + ?",
    ]);
  });

  test("puts a fork's number in the last frame, red where the frame misses its sum", () => {
    const fork = named("number-puzzles-6-fork");
    const state = stateAt(fork, { window: { suppose: { cell: 10, number: 3 } } });
    expect(written(fork, state, "pic-line").at(-1)).toBe("5 + 6 + 3 + 3 = 17");
    expect(drawn(fork, state).some(({ look }) => look === "pic-line breaks")).toBe(true);
    expect(looks(fork, state).get("cell-10")).toBe("3, supposed");
    const right = stateAt(fork, { window: { suppose: { cell: 10, number: 8 } } });
    expect(drawn(fork, right).some(({ look }) => look === "pic-line holds")).toBe(true);
  });

  test("carries the number of the cell chosen, and takes a written one off by a second tap", () => {
    const state = stateAt(key, { window: { carry: { from: 2, to: 5 } } });
    expect(tap(key, state, "cell-5")).toEqual({ chooses: "cell-5" });
    expect(tap(key, state, "cell-8", "cell-5")).toEqual({
      plays: { window: { carry: { from: 5, to: 8 } } },
    });
    expect(tap(key, state, "cell-2", "cell-5")).toEqual({ chooses: "cell-2" });
    expect(tap(key, state, "cell-5", "cell-5")).toEqual({ plays: { window: { take: 5 } } });
    expect(tap(key, state, "box-4", "cell-5")).toEqual({ plays: { window: { take: 5 } } });
    expect(tap(key, state, "box-9", "cell-7")).toEqual({
      plays: { window: { write: { cell: 7, number: 9 } } },
    });
    expect(tap(key, state, "cell-1", "cell-7")).toEqual({ chooses: "cell-1" });
    const fork = named("number-puzzles-6-fork");
    expect(tap(fork, sums.start(fork), "cell-2")).toEqual({ refused: "number-first" });
    expect(aloneMoveParts(aloneOf(key), { window: { take: 5 } })).toEqual(["cell-5", "cell-5"]);
  });

  test("goes on from one line of a phone to the next, and bends along a ring", () => {
    const long = named("number-puzzles-6-own-twelve");
    const bands = (state: State) => drawn(long, state).filter(({ look }) => look === "pic-frame");
    expect(bands(sums.start(long))).toHaveLength(1);
    expect(bands(stateAt(long, on, on, on, on))).toHaveLength(2);
    const ring = named("number-puzzles-6-own-ring");
    const [band] = drawn(ring, sums.start(ring)).filter(({ look }) => look === "pic-frame");
    expect(band?.el).toBe("path");
    expect(written(ring, sums.start(ring), "pic-line").slice(-2)).toEqual(["? + ? + ?", "= 15"]);
  });
});

describe("a tally of sums", () => {
  const key = named("impossible-6-key");

  test("puts a mark under each number a sum counted adds, and adds the sums up", () => {
    const two = stateAt(key, count(1), count(2));
    expect(looks(key, two).get("card-2")).toBe("empty, marks: 2");
    expect(looks(key, two).get("card-4")).toBe("empty");
    expect(looks(key, two).get("sum-1")).toBe("8, counted");
    expect(looks(key, two).get("total")).toBe("Together so far: 19");
    expect(drawn(key, two).filter(({ look }) => look === "pic-tick")).toHaveLength(3);
    expect(looks(key, stateAt(key, count(1), count(1))).get("sum-1")).toBe("8");
    const untold = named("impossible-6-own-five");
    expect(looks(untold, stateAt(untold, count(1))).get("sum-1")).toBe("not told, counted");
    expect(looks(untold, stateAt(untold, count(1))).get("total")).toBe(
      "All the sums together: 126",
    );
  });

  test("shares the sums as a fork supposes, red where some is left over", () => {
    const fork = named("impossible-6-fork");
    const shared = (share: number) =>
      drawn(fork, stateAt(fork, { tally: { suppose: { share } } })).flatMap((one) =>
        one.el === "text" && one.look.startsWith("pic-line") ? [[one.text, one.look]] : [],
      );
    expect(shared(2)).toEqual([["94 ÷ 2 = 47", "pic-line"]]);
    expect(shared(3)).toEqual([["94 ÷ 3 = 31, 1 left over", "pic-line breaks"]]);
  });

  test("takes its answer by a button, and a number by a place and a card", () => {
    expect(tap(key, sums.start(key), "never")).toEqual({ plays: { tally: { say: "never" } } });
    expect(looks(key, stateAt(key, { tally: { say: "never" } })).get("never")).toBe("chosen");
    const three = named("impossible-6-own-three");
    const state = stateAt(three, { tally: { lay: { at: 1, number: 3 } } });
    expect(tap(three, state, "card-1", "card-1")).toEqual({ plays: { tally: { take: 1 } } });
    expect(tap(three, state, "box-3", "card-1")).toEqual({ plays: { tally: { take: 1 } } });
    expect(tap(three, state, "box-6", "card-2")).toEqual({
      plays: { tally: { lay: { at: 2, number: 6 } } },
    });
    expect(aloneMoveParts(aloneOf(three), { tally: { take: 1 } })).toEqual(["card-1", "card-1"]);
  });
});

describe("the panel round a picture of its own", () => {
  test("is laid by the picture alone, without what a step hides", () => {
    const scene = named("number-puzzles-6-key");
    const l = panelLayout(scene, 288);
    expect(l).toMatchObject({ form: "alone", target: null, places: [], cards: [] });
    const hidden = panelLayout(scene, 288, ["box"]);
    expect(hidden.height).toBeLessThan(l.height);
    const ids = (hide: readonly string[], of = scene) =>
      panelLayout(of, 288, hide)
        .alone?.parts({ state: sums.start(of), lang: "en" })
        .map(({ id }) => id);
    expect(ids(["box"])?.at(-1)).toBe("on");
    expect(ids(["box-3"])).not.toContain("box-3");
    const key = named("impossible-6-key");
    expect(ids(["can"], key)?.slice(-2)).toEqual(["total", "never"]);
    expect(ids(["can", "never"], key)?.at(-1)).toBe("total");
    expect(panelLayout(key, 288, ["can", "never"]).height).toBeLessThan(
      panelLayout(key, 288).height,
    );
  });

  test("lays the solver's numbers in green with their steps, and refuses where it has none", () => {
    const scene = named("digits-6-key");
    const showing = stepsShown(scene);
    if (typeof showing === "string") throw new Error(showing);
    expect(showing.steps).toEqual(["digit-A", "digit-B", "digit-C"]);
    const { picture } = aloneLaid(aloneOf(scene), 288);
    const view = { state: sums.start(scene), lang: "en", shows: showing.numbers } as const;
    const boxes = new Map(picture.parts(view).map(({ id, box }) => [id, box] as const));
    expect(shownLaid(panelLayout(scene, 288), showing, boxes).figures).toHaveLength(6);
    expect(picture.shown(view).some(({ look }) => look === "pic-number shown")).toBe(true);
    for (const file of ["number-puzzles-6-key", "impossible-6-own-three", "digits-6-key-worth"]) {
      const other = named(file);
      const shows = new Map(Object.entries(answer(other)?.numbers ?? {}));
      const laid = aloneLaid(aloneOf(other), 288).picture;
      const greens = laid
        .shown({ state: sums.start(other), lang: "en", shows })
        .filter(({ look }) => look === "pic-number shown");
      expect(greens, file).toHaveLength(shows.size);
    }
    expect(stepsShown(named("impossible-6-key"))).toBe("no-steps");
    expect(answerShown(named("impossible-6-key"))).toBe("no-answer");
  });

  test("marks a move's parts once each, for a lesson's next tap", () => {
    const scene = named("digits-6-key");
    const alone = aloneOf(scene);
    const move: Move = { weights: { take: "A" } };
    expect(movedParts({ move }, false, alone)).toEqual(["digit-A", "digit-A"]);
    const lesson = { bestPath: [{ move, state: sums.start(scene) }] } as never;
    const marks = panelMarks(null, [], lesson, [], undefined, false, alone);
    expect(new Set(marks.map(({ id }) => id)).size).toBe(marks.length);
  });

  test("lays cards too wide for one line in two, and four numbers of letters in one", () => {
    const scene = sceneOf({
      window: {
        cells: [null, null, null, null],
        frame: 3,
        numbers: [100, 200, 300, 400, 500, 600, 700, 800, 900, 999],
      },
    });
    const cards = aloneLaid(aloneOf(scene), 288)
      .picture.parts({ state: sums.start(scene), lang: "en" })
      .filter(({ id }) => id.startsWith("box-"));
    expect(new Set(cards.map(({ box }) => box.y)).size).toBe(2);
    const wide = sceneOf({
      weights: { numbers: ["ABCD", "ABC", "AB", "A"], cards: [1, 2, 3, 4, 5] },
    });
    for (const width of WIDTHS) {
      const numbers = aloneLaid(aloneOf(wide), width)
        .picture.parts({ state: sums.start(wide), lang: "en" })
        .filter(({ id }) => id.startsWith("number-"));
      for (const { box } of numbers) expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  });
});
