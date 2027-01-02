// Pictures of areas on the panel of dots: every scene vector of them laid at a phone's panel, a
// phone's width and an iPad's, each word within the panel, clear of every other and of the lines,
// and nothing moved by a state; every target a finger's size and none over another; areas alike in
// one colour and one pattern, and any two others told apart by both; what a tap plays, what a part
// says, what an option adds, and what the tutor shows of the answer, its sum and the next move.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { parts as kindParts } from "../../kinds/dots/parts.ts";
import { inside } from "../../kinds/dots/pieces.ts";
import type { Box, Point } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { wordsWidth } from "../line/words.ts";
import { Clear } from "./clear.ts";
import { movedParts, refusalWords, type Target, tap, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { COLOURS, cornersLaid, type LaidRegions, patternLines } from "./regionsForm.ts";
import { regionsTold } from "./regionsShown.ts";
import { regionRefusal } from "./regionsText.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { type Showing, shownLaid } from "./shown.ts";
import { answerOf, moveShown } from "./stickShown.ts";
import {
  allVectors,
  expectOutlines,
  jsonOf,
  overlap,
  PANEL,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const pictures = allVectors.filter(({ scene }) => scene.regions !== null);
const named = (file: string): Scene => sceneOf(jsonOf(file));
const solver = () => {
  throw new Error("no showing of these pictures asks the solver");
};
const reached = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const played = dots.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, dots.start(scene));
/** The phone's panel of a lesson, its narrowest, and the widths every kind is laid at. */
const NARROWEST = 288;
const ALL = [NARROWEST, ...WIDTHS];

const pictureOf = (scene: Scene, width: number = PANEL): LaidRegions =>
  layout(scene, width).regions as LaidRegions;
const figuresAt = (scene: Scene, state: State, width: number = PANEL, chosen?: string) =>
  stateLaid(layout(scene, width), heldOf(scene, state), chosen).lengths;
const lookOf = (
  scene: Scene,
  state: State,
  id: string,
  lang: "en" | "ru" = "en",
  chosen?: string,
) => {
  const l = layout(scene, PANEL);
  const held = heldOf(scene, state);
  const all = shownParts(l, held, stateLaid(l, held, chosen), lang);
  return (all.find((part) => part.id === id) ?? expect.fail(id)).look;
};
type Text = Extract<Drawn, { el: "text" }>;
const textsOf = (figures: readonly Drawn[]): Text[] =>
  figures.flatMap((one) => (one.el === "text" ? [one] : []));
const textOf = (figures: readonly Drawn[]): string[] => textsOf(figures).map((one) => one.text);
const count = (figures: readonly Drawn[], look: string): number =>
  figures.filter((one) => one.look === look).length;
const roomOf = ({ x, y, size, text }: Omit<Text, "el" | "look">): Box => {
  const width = wordsWidth(text, size);
  return { x: x - width / 2, y: y - size * 0.36, width, height: size * 0.72 };
};
const reachOf = (scene: Scene, width: number = PANEL, chosen?: string) =>
  targets(scene, layout(scene, width), null, [], chosen);
const tapped = (reach: readonly Target[], id: string): Target => {
  const { x, y, width, height } = (reach.find((one) => one.id === id) ?? expect.fail(id)).box;
  const at = { x: x + width / 2, y: y + height / 2 };
  return tap(reach, at, at) ?? expect.fail(id);
};
const shownOf = (scene: Scene, showing: Showing | string, state: State): readonly Drawn[] => {
  if (typeof showing === "string") throw new Error(showing);
  const l = layout(scene, PANEL);
  const { apart, worked } = heldOf(scene, state);
  return shownLaid(l, l.height, showing, { apart, areas: worked, lang: "en" }).over;
};
const answerAt = (file: string): string[] => {
  const scene = named(file);
  const start = dots.start(scene);
  return textOf(shownOf(scene, answerOf(scene, start, solver), start));
};

describe("every picture of areas", () => {
  test.each(pictures.map(({ file, scene, states }) => [file, scene, states] as const))(
    "lays %s within the panel, its words clear of each other, and no state moves it",
    (_file, scene, states) => {
      for (const width of ALL) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const ids = new Set<string>();
        for (const state of [dots.start(scene), ...states]) {
          const held = heldOf(scene, state);
          const reach = reachOf(scene, width);
          for (const [i, { id, box }] of reach.entries()) {
            const at = `${id} at ${width}`;
            expect(Math.min(box.width, box.height), at).toBeGreaterThanOrEqual(24 - 0.02);
            expect(within(box, panel), at).toBe(true);
            for (const other of reach.slice(i + 1)) {
              expect(overlap(box, other.box), `${at} and ${other.id}`).toBe(false);
            }
          }
          for (const lang of ["en", "ru"] as const) {
            const laid = stateLaid(l, held, undefined, lang);
            expect(laid.height).toBe(l.height);
            const parts = shownParts(l, held, laid, lang);
            expectOutlines(parts, String(width));
            for (const part of parts) {
              expect(within(part.box, panel), `${part.id} at ${width}`).toBe(true);
              expect(part.label).not.toBe("");
              ids.add(part.id);
            }
            const texts = textsOf(laid.lengths);
            for (const [i, one] of texts.entries()) {
              const at = `${one.text} at ${width}`;
              expect(within(roomOf(one), panel), at).toBe(true);
              for (const other of texts.slice(i + 1)) {
                expect(overlap(roomOf(one), roomOf(other)), `${at} and ${other.text}`).toBe(false);
              }
            }
          }
        }
        for (const { id } of kindParts(scene)) expect(ids, id).toContain(id);
      }
    },
  );

  test("keeps its words off every line of it, and an area's number within its figure", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of pictures) {
      for (const width of ALL) {
        const laid = pictureOf(scene, width);
        const lines = new Clear();
        for (const { from, to, stretch } of laid.lines) if (stretch) lines.line([from, to]);
        for (const { from, foot } of laid.heights) lines.line([from, foot]);
        const words = [
          ...laid.points.map((one) => ({ ...one.label, text: one.name, size: laid.name })),
          ...[...laid.lengths, ...laid.heights].map(({ at, words: text }) => ({
            ...at,
            text,
            size: laid.type,
          })),
          ...laid.areas.flatMap(({ label }) =>
            label === null ? [] : [{ ...label.at, text: label.words, size: laid.type }],
          ),
        ].filter(({ text }) => text !== "");
        for (const one of words) {
          expect(lines.over(roomOf(one), 0), `${file}: ${one.text} at ${width}`).toBe(0);
        }
        for (const { corners, label, figure } of laid.areas) {
          if (label !== null) expect(inside(label.at, corners), `${file}: ${figure}`).toBe(true);
        }
      }
    }
  });

  test("writes a length beside its own line, with no other line between them", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of pictures) {
      for (const width of ALL) {
        const laid = pictureOf(scene, width);
        const lines = new Clear();
        for (const { from, to, stretch } of laid.lines) if (stretch) lines.line([from, to]);
        for (const { at, from, foot } of laid.heights) {
          const t =
            ((at.x - from.x) * (foot.x - from.x) + (at.y - from.y) * (foot.y - from.y)) /
            ((foot.x - from.x) ** 2 + (foot.y - from.y) ** 2);
          const near = { x: from.x + (foot.x - from.x) * t, y: from.y + (foot.y - from.y) * t };
          const off = { x: near.x + (at.x - near.x) / 8, y: near.y + (at.y - near.y) / 8 };
          expect(lines.cut(off, at), `${file} at ${width}`).toBe(false);
        }
      }
    }
  });

  test("is as tall as a step of a lesson has room for, its row of options under it", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of pictures) {
      expect(layout(scene, NARROWEST).height, file).toBeLessThanOrEqual(310);
      expect(layout(scene, 640).height, file).toBeLessThanOrEqual(430);
    }
  });

  test("takes the taps its scene plays on a phone, as every lesson's scene does", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of pictures) {
      if (file.startsWith("dots-")) continue;
      const { taps } = pictureOf(scene, NARROWEST);
      for (const name of ["slide", "link", "pass"] as const) {
        expect(taps.has(name), `${file} ${name}`).toBe(scene.plays.has(name));
      }
    }
    // Points a finger cannot tell apart are joined with the pen.
    const points = { A: [0, 0], B: [5, 0], C: [10, 0], D: [100, 0], E: [100, 100] };
    const dense = sceneOf({ slide: { points, figures: ["ADE"] }, operations: { link: {} } });
    expect([...pictureOf(dense, NARROWEST).taps]).toEqual([]);
    expect(reachOf(dense, NARROWEST)).toEqual([]);
  });
});

describe("the colours of areas", () => {
  test("are one for areas alike, and two others differ in the pattern too, side by side in order", {
    timeout: 60_000,
  }, () => {
    const looks = (file: string) =>
      Object.fromEntries(pictureOf(named(file)).areas.map(({ figure, look }) => [figure, look]));
    const key = looks("area-ratios-6-key-pass");
    expect(key.ABE).toBe(key.BDE);
    expect(key.ACD).not.toBe(key.ABE);
    for (const { file, scene } of pictures) {
      const told = pictureOf(scene).areas.filter((one) => one.told);
      for (const one of told) {
        for (const other of told) {
          const alike = one.look % COLOURS.length === other.look % COLOURS.length;
          expect(alike, `${file}: ${one.figure} and ${other.figure}`).toBe(
            one.value === other.value,
          );
        }
      }
    }
    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 60, y: 0 },
      { x: 60, y: 60 },
      { x: 0, y: 60 },
    ];
    const patterns = COLOURS.map((_, look) => JSON.stringify(patternLines(square, look)));
    for (const [i, one] of patterns.slice(1).entries()) expect(one).not.toBe(patterns[i]);
  });

  test("have a pattern of lines within the figure alone", () => {
    const bent: Point[] = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
      { x: 80, y: 80 },
      { x: 40, y: 20 },
      { x: 0, y: 80 },
    ];
    for (let look = 0; look < 5; look++) {
      const lines = patternLines(bent, look);
      expect(lines.length).toBeGreaterThan(5);
      for (const [a, b] of lines) {
        expect(inside({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bent)).toBe(true);
      }
    }
  });
});

describe("a tip slid", () => {
  const scene = named("area-6-key-slide");

  test("goes by a tap to a place of its line, and the triangle with it", () => {
    const start = dots.start(scene);
    const reach = reachOf(scene);
    expect(reach.map(({ id }) => id)).toEqual(expect.arrayContaining(["top:0", "top:7"]));
    expect(tapped(reach, "top:7").move).toEqual({ slide: 7 });
    const triangle = (state: State) =>
      figuresAt(scene, state).find((one) => one.look === "painted blue");
    expect(triangle(reached(scene, { slide: 7 }))).not.toEqual(triangle(start));
    expect(lookOf(scene, reached(scene, { slide: 7 }), "top:7")).toBe("the top is here");
    expect(lookOf(scene, start, "triangle-1")).toBe(
      "the tip at place 0".replace("place ", "place: "),
    );
    const said = tapSaid(tapped(reach, "top:0"), [], "there", "ru");
    expect(refusalWords(scene, layout(scene, PANEL), "ru")).toContain(said);
  });

  test("is shown at its place by the tutor, and at no other once it stands there", () => {
    const start = dots.start(scene);
    const shown = shownOf(scene, moveShown(scene, start, solver), start);
    expect(count(shown, "tip-shown")).toBe(1);
    expect(count(shown, "area-shown")).toBe(1);
    expect(moveShown(scene, reached(scene, { slide: 7 }), solver)).toBe("no-move");
  });

  test("has a target at the place a goal asks, however close the places lie", {
    timeout: 60_000,
  }, () => {
    const near = sceneOf({
      slide: {
        points: { A: [0, 8], B: [6, 8] },
        triangle: { base: "AB", from: [0, 0], to: [12, 0], tips: [0] },
      },
      operations: { slide: {} },
      goal: { tip: 7 },
    });
    for (const one of [near, ...pictures.map((each) => each.scene)]) {
      const goal = one.goal !== null && "regions" in one.goal ? one.goal.regions : {};
      if (!("tip" in goal)) continue;
      for (const width of ALL) {
        if (!pictureOf(one, width).taps.has("slide")) continue;
        const ids = reachOf(one, width).map(({ id }) => id);
        expect(ids, String(width)).toContain(`top:${goal.tip}`);
      }
    }
    expect(reachOf(near, NARROWEST).map(({ id }) => id)).toContain("top:7");
  });

  test("keeps its letter beside it, past the line it slides on", () => {
    const three = named("dots-slide-three");
    const { tip } = pictureOf(three);
    expect(tip?.out.down).toBeLessThan(0);
    expect(textOf(figuresAt(three, dots.start(three)))).toContain("C");
    // Three tips, one triangle each, the one that slides over the others.
    expect(
      figuresAt(three, dots.start(three)).filter((one) => one.look === "figure-line"),
    ).toHaveLength(3);
  });
});

describe("a line drawn between two points", () => {
  const scene = named("area-ratios-6-key-line");
  const start = dots.start(scene);

  test("takes a tap on each, the first chosen and ringed", () => {
    const first = tapped(reachOf(scene), "point:E");
    expect(first).toMatchObject({ lift: "point:E" });
    expect(count(figuresAt(scene, start, PANEL, "point:E"), "point-chosen")).toBe(1);
    expect(lookOf(scene, start, "point:E", "ru", "point:E")).toContain("выбран");
    const reach = reachOf(scene, PANEL, "point:E");
    expect(tapped(reach, "point:E")).toMatchObject({ lift: "point:E" });
    expect(tapped(reach, "point:C").move).toEqual({ link: ["E", "C"] });
  });

  test("is the learner's, and an area it cuts says its number under the picture", () => {
    const drawn = reached(scene, { link: ["C", "E"] });
    const figures = figuresAt(scene, drawn);
    expect(count(figures, "line led")).toBe(1);
    expect(textOf(figuresAt(scene, start)).some((one) => one.startsWith("ACD"))).toBe(false);
    expect(textOf(figures)).toContain("ACD: 16 cm²");
    expect(lookOf(scene, drawn, "point:E")).toBe("lines to: C");
    expect(lookOf(scene, drawn, "point:E", "ru")).toBe("линии к точкам: C");
  });

  test("by lengths, leaves the number of a square it cuts under the picture", () => {
    const square = sceneOf({
      slide: {
        points: { A: [0, 0], B: [10, 0], C: [10, 10], D: [0, 10] },
        figures: ["ABCD"],
        told: [{ figure: "ABCD", area: 100 }],
      },
      operations: { link: {} },
    });
    const at = dots.start(square);
    expect(textOf(figuresAt(square, at))).toContain("100");
    const cut = reached(square, { link: ["A", "C"] });
    expect(textOf(figuresAt(square, cut))).toContain("ABCD: 100");
    expect(layout(square, PANEL).height).toBe(
      stateLaid(layout(square, PANEL), heldOf(square, cut)).height,
    );
  });

  test("is shown by the tutor in green, and refused in words of both languages", () => {
    const shown = shownOf(scene, answerOf(scene, start, solver), start);
    expect(count(shown, "line shown")).toBe(1);
    const fork = named("area-ratios-6-fork-line");
    for (const lang of ["en", "ru"] as const) {
      const words = refusalWords(fork, layout(fork, PANEL), lang);
      expect(words).toContain(regionRefusal("line-there", lang));
      expect(words).toContain(regionRefusal("crosses", lang));
      expect(
        refusalWords(
          named("area-6-key-parallel"),
          layout(named("area-6-key-parallel"), PANEL),
          lang,
        ),
      ).not.toContain(regionRefusal("crosses", lang));
    }
  });
});

describe("an area passed on", () => {
  const scene = named("area-ratios-6-key-pass");
  const start = dots.start(scene);

  test("takes a tap on each piece, and its number is the learner's", () => {
    expect(tapped(reachOf(scene), "area:ABE")).toMatchObject({ lift: "area:ABE" });
    expect(count(figuresAt(scene, start, PANEL, "area:ABE"), "angle-sector chosen")).toBe(1);
    expect(lookOf(scene, start, "area:ABE", "en", "area:ABE")).toBe("4 cm²; chosen");
    expect(lookOf(scene, start, "area:ACD")).toBe("asked");
    const next = tapped(reachOf(scene, PANEL, "area:ABE"), "area:ACD");
    expect(next.move).toEqual({ pass: { from: "ABE", to: "ACD" } });
    const passed = reached(scene, next.move as Move);
    const own = textsOf(figuresAt(scene, passed)).filter(({ look }) => look.startsWith("written"));
    expect(own).toHaveLength(1);
    expect(own[0]?.text).toMatch(/^16/);
    expect(lookOf(scene, passed, "area:ACD")).toBe("passed on: 16 cm²");
    expect(lookOf(scene, passed, "area:ACD", "ru")).toBe("передано: 16 cm²");
  });

  test("is shown one pass at a time as the next move, and whole as the answer", () => {
    const two = named("dots-shares-passes");
    const begun = dots.start(two);
    const first = textOf(shownOf(two, moveShown(two, begun, solver), begun));
    expect(first.at(-1)).toBe("ABE = BDE = 4");
    const on = reached(two, { pass: { from: "BDE", to: "ABE" } });
    expect(textOf(shownOf(two, moveShown(two, on, solver), on)).at(-1)).toBe("8 × 2 = 16");
    // The parts say that pass alone, and nothing of the answer.
    const said = (move: boolean) =>
      regionsTold(pictureOf(two), heldOf(two, begun).worked, move, "en");
    expect(said(true)).toEqual([
      ["area:BDE", "ABE = BDE = 4"],
      ["area:ABE", "ABE = BDE = 4"],
    ]);
    expect(said(false)).toEqual([["area:ACD", "answer: 4 × 2 × 2 = 16"]]);
    const l = layout(two, PANEL);
    const held = heldOf(two, begun);
    const next = moveShown(two, begun, solver);
    if (typeof next === "string") throw new Error(next);
    const told = shownLaid(l, l.height, next, { apart: false, areas: held.worked, lang: "en" });
    const looks = shownParts(l, held, stateLaid(l, held), "en", told).map(({ look }) => look);
    expect(looks.join()).toContain("ABE = BDE = 4");
    expect(looks.join()).not.toContain("16");
    expect(answerAt("dots-shares-passes").at(-1)).toBe("4 × 2 × 2 = 16");
  });

  test("has its refusals in words of both languages, and another kind's is not its own", () => {
    for (const code of ["line-there", "crosses", "no-base", "no-area", "has-area"]) {
      expect(regionRefusal(code, "en")).toMatch(/^[A-Z].*\.$/);
      expect(regionRefusal(code, "ru")).toMatch(/^[А-Я].*\.$/);
    }
    expect(regionRefusal("taken", "en")).toBeUndefined();
    const words = refusalWords(scene, layout(scene, PANEL), "en");
    for (const code of ["no-base", "no-area", "has-area"]) {
      expect(words).toContain(regionRefusal(code, "en"));
    }
  });
});

describe("an option's areas", () => {
  test("are tinted and added under the picture, what is taken away left bare", () => {
    const scene = named("area-6-fork");
    const laid = (areas: { add: string[]; less?: string[] }) =>
      reached(scene, { suppose: { areas } });
    const whole = figuresAt(scene, laid({ add: ["ACD"] }));
    expect(textOf(whole)).toContain("ACD: 40 cm²");
    expect(count(whole, "angle-sector supposed")).toBe(1);
    const less = laid({ add: ["ACD"], less: ["COD"] });
    expect(textOf(figuresAt(scene, less))).toContain("40 − 25 = 15");
    expect(count(figuresAt(scene, less), "area-less")).toBe(1);
    expect(lookOf(scene, less, "area:CDO")).toBe("25 cm²; taken away");
    const ratios = named("area-ratios-6-fork");
    const added = reached(ratios, { suppose: { areas: { add: ["ACD", "ABE"] } } });
    expect(textOf(figuresAt(ratios, added))).toContain("12 + 18 = 30");
  });
});

describe("the answer shown", () => {
  test.each([
    ["area-6-riddle", ["6 × 4 ÷ 2 = 12"]],
    ["area-6-key-nine", ["6 × 6 ÷ 2 = 18"]],
    ["area-6-fork", ["15 cm²", "10 × 8 ÷ 2 − 25 = 15"]],
    ["area-6-heights", ["20 × 6 ÷ 2 + 20 × 9 ÷ 2 = 150"]],
    // Nothing on the picture tells how this one comes, so its number stands alone.
    ["area-6-ribbon", ["8"]],
    ["dots-slide-difference", ["15 − 15 = 0"]],
    ["area-ratios-6-riddle", ["10 cm²", "ACD = ABD = 10"]],
    ["area-ratios-6-key-two", ["4 + 4 = 8"]],
    ["area-ratios-6-key-pass", ["8 × 2 = 16"]],
    ["area-ratios-6-fork", ["6 × 3 × 2 = 36"]],
    ["area-ratios-6-both-sides", ["24 ÷ 12 = 2"]],
    ["area-ratios-6-across", ["8", "6 × 12 ÷ 9 = 8"]],
    ["area-ratios-6-three-sides", ["8 + 4 + 8 + 8 = 28"]],
  ])("of %s has the sum that gives it", (file, sums) => {
    expect(answerAt(file)).toEqual(expect.arrayContaining(sums));
  });

  test("has no sum where no length is told, and its number then stands alone", () => {
    const squared = sceneOf({
      slide: {
        points: { A: [0, 10], B: [10, 10] },
        squares: 5,
        triangle: { base: "AB", from: [0, 0], to: [10, 0], tips: [0] },
      },
      operations: { choose: {} },
      box: [5, 10, 50],
      goal: { area: {} },
    });
    const start = dots.start(squared);
    expect(textOf(shownOf(squared, answerOf(squared, start, solver), start))).toEqual(["10"]);
  });

  test("of two figures adds numbers, an area as large as one told among them", () => {
    const medians = sceneOf({
      shares: {
        points: {
          A: [300, 0],
          B: [0, 600],
          C: [900, 600],
          D: { on: "BC", parts: [1, 1] },
          E: { on: "AD", parts: [1, 1] },
        },
        figures: ["ABC"],
        lines: ["AD", "BE"],
        told: [{ figure: "ABE", area: 4 }],
      },
      operations: { choose: {} },
      box: [8, 12, 16],
      goal: { area: { of: ["BDE", "ACD"] } },
    });
    const start = dots.start(medians);
    const words = textOf(shownOf(medians, answerOf(medians, start, solver), start));
    expect(words.at(-1)).toBe("4 + 4 × 2 = 12");
  });

  test("draws the line it needs, and the tip where its area is plain", () => {
    const fork = named("area-ratios-6-fork");
    const start = dots.start(fork);
    expect(count(shownOf(fork, answerOf(fork, start, solver), start), "line needed")).toBe(1);
    const nine = named("area-6-key-nine");
    const at = dots.start(nine);
    const shown = shownOf(nine, answerOf(nine, at, solver), at);
    const { points } = pictureOf(nine);
    const corner = cornersLaid({ points }, "C")[0] as Point;
    const area = shown.find((one) => one.look === "area-shown");
    expect(area?.el === "path" ? area.d : "").toContain(
      `${Math.round(corner.x * 100) / 100}`.slice(0, 5),
    );
  });

  test("marks the parts it is of, each in words", () => {
    const marks = (file: string) => {
      const one = named(file);
      const { worked } = heldOf(one, dots.start(one));
      return regionsTold(pictureOf(one), worked, false, "ru").map(([id]) => id);
    };
    expect(marks("area-6-riddle")).toContain("triangle-1");
    expect(marks("area-6-key-slide")).toEqual(["top:7"]);
    expect(marks("area-ratios-6-key-line")).toEqual(["point:C", "point:E"]);
    expect(marks("area-6-heights")).toEqual(expect.arrayContaining(["area:ABP", "area:ADP"]));
  });

  test("is refused where a scene asks nothing, and no move leads to a number", () => {
    const three = named("dots-slide-three");
    expect(answerOf(three, dots.start(three), solver)).toBe("no-goal");
    const riddle = named("area-6-riddle");
    expect(moveShown(riddle, dots.start(riddle), solver)).toBe("no-move");
  });
});

describe("what a move marks", () => {
  test("is a part the panel lays", () => {
    const moves: [string, Move, string[]][] = [
      ["area-6-key-slide", { slide: 7 }, ["top:7"]],
      ["area-ratios-6-key-line", { link: ["C", "E"] }, ["point:C", "point:E"]],
      ["area-ratios-6-key-pass", { pass: { from: "ABE", to: "ACD" } }, ["area:ABE", "area:ACD"]],
      [
        "area-6-fork",
        { suppose: { areas: { add: ["ACD"], less: ["CDO"] } } },
        ["area:ACD", "area:CDO"],
      ],
    ];
    for (const [file, move, ids] of moves) {
      expect(movedParts({ move })).toEqual(ids);
      const laid = kindParts(named(file)).map(({ id }) => id);
      // A figure that an option alone adds is no part: nothing points at it.
      for (const id of ids)
        expect(laid.includes(id), id).toBe(id !== "area:ACD" || !("suppose" in move));
    }
  });
});
