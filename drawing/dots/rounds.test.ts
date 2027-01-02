// Half circles on the panel of dots, on a figure and on a line: every scene vector of them laid at
// a phone's panel, a phone's width and an iPad's, each word within the panel and clear of every
// other and of the half circles, and nothing moved by a state; every target a finger's size and
// none over another; a bulge moved by two taps, and why one of another radius does not go; a
// dividing point moved by an arrow while its side's way stays as long; a length written; what a
// part says, what an option reads, and what the tutor shows of the answer and of the next move.
import { describe, expect, test } from "vitest";
import { fraction } from "../../cores/arith.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { parts as kindParts } from "../../kinds/dots/parts.ts";
import type { Box, Point } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { wordsWidth } from "../line/words.ts";
import { Clear } from "./clear.ts";
import { movedParts, refusalWords, type Target, tap, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { arcLaid, type LaidArcs, type LaidHalves } from "./roundsForm.ts";
import { roundRefusal } from "./roundsText.ts";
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

const pictures = allVectors.filter(({ scene }) => scene.rounds !== null);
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

const figuresAt = (scene: Scene, state: State, width: number = PANEL, chosen?: string) =>
  stateLaid(layout(scene, width), heldOf(scene, state), chosen).lengths;
const partOf = (
  scene: Scene,
  state: State,
  id: string,
  lang: "en" | "ru" = "en",
  chosen?: string,
) => {
  const l = layout(scene, PANEL);
  const held = heldOf(scene, state);
  const all = shownParts(l, held, stateLaid(l, held, chosen), lang);
  return all.find((part) => part.id === id) ?? expect.fail(id);
};
const reachOf = (scene: Scene, state: State, chosen?: string, width: number = PANEL) => {
  const { turned } = heldOf(scene, state);
  return targets(scene, layout(scene, width), null, [], chosen, [], [], [], turned);
};
const tapped = (reach: readonly Target[], id: string): Target => {
  const { x, y, width, height } = (reach.find((one) => one.id === id) ?? expect.fail(id)).box;
  const at = { x: x + width / 2, y: y + height / 2 };
  return tap(reach, at, at) ?? expect.fail(id);
};
type Text = Extract<Drawn, { el: "text" }>;
const textsOf = (figures: readonly Drawn[]): Text[] =>
  figures.flatMap((one) => (one.el === "text" ? [one] : []));
const textOf = (figures: readonly Drawn[]): string[] => textsOf(figures).map((one) => one.text);
const count = (figures: readonly Drawn[], look: string): number =>
  figures.filter((one) => one.look === look).length;
const roomOf = ({ x, y, size, text }: Text): Box => {
  const width = wordsWidth(text, size);
  return { x: x - width / 2, y: y - size * 0.36, width, height: size * 0.72 };
};
const shownOf = (scene: Scene, showing: Showing | string, state: State): readonly Drawn[] => {
  if (typeof showing === "string") throw new Error(showing);
  const l = layout(scene, PANEL);
  const { apart, worked, turned } = heldOf(scene, state);
  return shownLaid(l, l.height, showing, { apart, areas: worked, turned, lang: "en" }).over;
};
const toldOn = (scene: Scene, state: State, showing: Showing | string, id: string) => {
  if (typeof showing === "string") throw new Error(showing);
  const l = layout(scene, PANEL);
  const held = heldOf(scene, state);
  const { apart, worked, turned } = held;
  const told = shownLaid(l, l.height, showing, { apart, areas: worked, turned, lang: "ru" });
  const all = shownParts(l, held, stateLaid(l, held), "ru", told);
  return all.find((part) => part.id === id)?.look ?? expect.fail(id);
};
const answerAt = (scene: Scene, state: State = dots.start(scene)) =>
  shownOf(scene, answerOf(scene, state, solver), state);

describe("every picture of half circles", () => {
  test.each(pictures.map(({ file, scene, states }) => [file, scene, states] as const))(
    "lays %s within the panel, its words clear of each other, and no state moves it",
    (_file, scene, states) => {
      for (const width of ALL) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const ids = new Set<string>();
        for (const state of [dots.start(scene), ...states]) {
          const held = heldOf(scene, state);
          const reach = reachOf(scene, state, undefined, width);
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

  test("keeps its words off every half circle of a line, at every state", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of pictures) {
      for (const width of ALL) {
        const laid = layout(scene, width).rounds;
        if (laid?.of !== "halves") continue;
        for (const state of [dots.start(scene), ...states]) {
          const lines = new Clear();
          for (const side of ["above", "below"] as const) {
            const places = heldOf(scene, state).turned.dots[side];
            if (places === null) continue;
            const ends = [0, ...places, laid.halves.length];
            for (const [i, to] of ends.slice(1).entries()) {
              const arc = { part: "", side, from: ends[i] as number, to, pi: fraction(1) };
              lines.line(arcLaid(laid, arc));
            }
          }
          for (const one of textsOf(figuresAt(scene, state, width))) {
            expect(lines.over(roomOf(one), 0), `${file}: ${one.text} at ${width}`).toBe(0);
          }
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

  test("writes no decimal, and π alone in every length of a round line", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of pictures) {
      for (const state of states) {
        const said = [
          ...textOf(figuresAt(scene, state)),
          ...layout(scene, PANEL).sums.map(({ words }) => (words.el === "text" ? words.text : "")),
        ];
        for (const one of said) expect(one, file).not.toMatch(/\d[.,]\d|pi/);
      }
      if (scene.rounds?.of !== "halves") continue;
      const { sums } = layout(scene, PANEL);
      for (const { words } of sums) expect(words.el === "text" && words.text).toMatch(/π$/);
      expect(sums).toHaveLength(scene.box.length);
    }
  });
});

describe("a bulge moved into a hollow", () => {
  const scene = named("circles-6-key-second");
  const start = dots.start(scene);

  test("takes a tap on each, either first, the chosen one showing its radius", () => {
    expect(tapped(reachOf(scene, start), "bulge-1")).toMatchObject({ lift: "bulge-1" });
    expect(tapped(reachOf(scene, start, "bulge-1"), "hollow-1").move).toEqual({
      fit: { bulge: 1, hollow: 1 },
    });
    expect(tapped(reachOf(scene, start, "hollow-1"), "bulge-1").move).toEqual({
      fit: { bulge: 1, hollow: 1 },
    });
    expect(textOf(figuresAt(scene, start))).toEqual([]);
    expect(textOf(figuresAt(scene, start, PANEL, "bulge-1"))).toEqual(["2"]);
    expect(textOf(figuresAt(scene, start, PANEL, "hollow-2"))).toEqual(["1"]);
    expect(partOf(scene, start, "bulge-1", "ru", "bulge-1").look).toBe("радиус 2; выбрано");
    // Another of the same sort is chosen in its place.
    expect(tapped(reachOf(scene, start, "bulge-1"), "bulge-2")).toMatchObject({ lift: "bulge-2" });
  });

  test("goes into no hollow of another radius, and the panel says both radii", () => {
    const refused = tapped(reachOf(scene, start, "bulge-2"), "hollow-1");
    expect(refused).toMatchObject({ refused: "misfit:1:2" });
    for (const [lang, said] of [
      ["en", "Radius 1 does not fit a hollow of radius 2."],
      ["ru", "Радиус 1 не подходит к вырезу радиуса 2."],
    ] as const) {
      expect(tapSaid(refused, [], refused.refused, lang)).toBe(said);
      expect(refusalWords(scene, layout(scene, PANEL), lang)).toContain(said);
    }
    expect(roundRefusal("a-side", "en")).toBeUndefined();
  });

  test("lies in its hollow and leaves its trace, and goes back by a tap on either", () => {
    const state = reached(scene, { fit: { bulge: 1, hollow: 1 } });
    const figures = figuresAt(scene, state);
    expect(count(figures, "half-joined")).toBe(1);
    expect(count(figures, "step-was")).toBe(count(figuresAt(scene, start), "step-was") + 1);
    expect(partOf(scene, state, "bulge-1").look).toBe("radius 2; moved into hollow 1");
    expect(partOf(scene, state, "hollow-1").look).toBe("radius 2; filled by bulge 1");
    expect(partOf(scene, state, "bulge-1").box).toEqual(partOf(scene, state, "hollow-1").box);
    expect(tapped(reachOf(scene, state), "bulge-1").move).toEqual({ back: 1 });
    expect(tapped(reachOf(scene, state), "hollow-1").move).toEqual({ back: 1 });
    const over = tapped(reachOf(scene, state, "bulge-2"), "hollow-1");
    expect(over).toMatchObject({ refused: "filled-already" });
    expect(movedParts({ move: { fit: { bulge: 1, hollow: 1 } } })).toEqual(["bulge-1", "hollow-1"]);
    expect(movedParts({ move: { back: 2 } })).toEqual(["bulge-2"]);
    const all = shownParts(
      layout(scene, PANEL),
      heldOf(scene, state),
      stateLaid(layout(scene, PANEL), heldOf(scene, state)),
      "en",
    );
    const said = { id: "hollow-1", box: partOf(scene, state, "hollow-1").box };
    const moved = { ...said, move: { fit: { bulge: 1, hollow: 1 } } };
    expect(tapSaid(moved, all, undefined, "en")).toContain("moved into hollow 1");
    expect(tapSaid({ ...said, move: { back: 1 } }, all, undefined, "en")).toContain("Bulge 1");
  });

  test("is shown by the tutor: the next one, then each still out", () => {
    const next = shownOf(scene, moveShown(scene, start, solver), start);
    expect(count(next, "area-from")).toBe(1);
    expect(count(next, "area-shown")).toBe(1);
    expect(count(answerAt(scene), "area-from")).toBe(2);
    expect(toldOn(scene, start, answerOf(scene, start, solver), "hollow-2")).toContain("Выступ 2");
    const one = reached(scene, { fit: { bulge: 1, hollow: 1 } });
    expect(count(answerAt(scene, one), "area-from")).toBe(1);
    const done = reached(scene, { fit: { bulge: 1, hollow: 1 } }, { fit: { bulge: 2, hollow: 2 } });
    expect(moveShown(scene, done, solver)).toBe("no-move");
  });
});

describe("a bulge astray", () => {
  const scene = sceneOf({
    arcs: {
      sheet: [8, 8],
      parts: [
        { side: "left", at: 4, radius: 2, way: "in" },
        { side: "right", at: 4, radius: 2, way: "in" },
        { side: "top", at: 4, radius: 2, way: "out" },
      ],
    },
    operations: { fit: {} },
    goal: { fitted: [1] },
  });

  test("in a hollow not asked, goes back as the next move, and to the one asked as the answer", () => {
    const astray = reached(scene, { fit: { bulge: 1, hollow: 2 } });
    const next = moveShown(scene, astray, solver);
    expect(count(shownOf(scene, next, astray), "area-from")).toBe(1);
    expect(toldOn(scene, astray, next, "hollow-2")).toContain("ответ: пусто");
    const { hollows } = layout(scene, PANEL).rounds as LaidArcs;
    const from = answerAt(scene, astray).find(({ look }) => look === "area-from");
    const d = from?.el === "path" ? from.d : "";
    expect(d).toContain(`M${hollows[1]?.points[0]?.x} `);
    expect(toldOn(scene, astray, answerOf(scene, astray, solver), "hollow-1")).toContain(
      "Выступ 1",
    );
  });

  test("is tapped in the small hollow it is tapped in, and not in the large one beside that", () => {
    const beside = sceneOf({
      arcs: {
        sheet: [4, 6],
        parts: [
          { side: "left", at: 3, radius: 3, way: "in" },
          { side: "top", at: 3, radius: 1, way: "in" },
          { side: "right", at: 3, radius: 3, way: "out" },
        ],
      },
      operations: { fit: {} },
    });
    for (const width of ALL) {
      const { bulges, hollows } = layout(beside, width).rounds as LaidArcs;
      const reach = reachOf(beside, dots.start(beside), undefined, width);
      for (const { id, middle, out, radius } of [...bulges, ...hollows]) {
        const at = { x: middle.x + (out.x * radius) / 2, y: middle.y + (out.y * radius) / 2 };
        expect(tap(reach, at, at)?.id, `${id} at ${width}`).toBe(id);
      }
    }
  });
});

describe("a figure's area with half circles", () => {
  test("is the plain figure's in the tutor's answer, its product under it", () => {
    const fork = named("circles-6-fork");
    expect(textOf(answerAt(fork))).toContain("6 × 6 = 36");
    expect(
      toldOn(fork, dots.start(fork), answerOf(fork, dots.start(fork), solver), "shape"),
    ).toContain("6 × 6 = 36");
    expect(textOf(answerAt(named("circles-6-moons")))).toContain("5 × 12 ÷ 2 = 30");
    const more = named("dots-arcs-more");
    expect(textOf(answerAt(more))).toContain("40 − π/2 + 9π/2 = 40 + 4π");
    expect(moveShown(fork, dots.start(fork), solver)).toBe("no-move");
  });

  test("is what an option counts, each half circle tinted", () => {
    const fork = named("circles-6-fork");
    const supposed = reached(fork, { suppose: { counted: { bulges: [1], hollows: [1, 2] } } });
    const figures = figuresAt(fork, supposed);
    expect(textOf(figures)).toEqual(["36 − 2π − 2π + 2π = 36 − 2π"]);
    expect([count(figures, "half-joined"), count(figures, "area-less")]).toEqual([1, 2]);
    expect(partOf(fork, supposed, "hollow-2", "ru").look).toBe("радиус 2; посчитано");
    expect(partOf(fork, supposed, "bulge-2", "ru").look).toBe("радиус 2");
    const counted = { suppose: { counted: { bulges: [1], hollows: [2] } } };
    expect(movedParts({ move: counted })).toEqual(["bulge-1", "hollow-2"]);
    // A sum of one sort alone is said once.
    const four = named("dots-arcs-four");
    const one = reached(four, { suppose: { counted: { bulges: [], hollows: [2] } } });
    expect(textOf(figuresAt(four, one))).toEqual(["64 − 2π"]);
  });

  test("is of two moons and a triangle, its legs' lengths in it", () => {
    const moons = named("circles-6-moons");
    const figures = figuresAt(moons, dots.start(moons));
    expect(count(figures, "painted yellow")).toBe(2);
    expect(textOf(figures)).toEqual(["5", "12"]);
    const { corners, hollows } = layout(moons, PANEL).rounds as LaidArcs;
    const [half] = hollows;
    const corner = corners[2] as Point;
    // The half circle of the longest side passes the square corner, so each moon is a moon.
    const away = Math.hypot(corner.x - (half?.middle.x ?? 0), corner.y - (half?.middle.y ?? 0));
    expect(away).toBeCloseTo(half?.radius ?? 0, 6);
  });
});

describe("a dividing point moved", () => {
  const scene = named("wheels-6-key-shift");
  const start = dots.start(scene);
  const laid = layout(scene, PANEL).rounds as LaidHalves;

  test("is chosen by a tap and goes by one on an arrow", () => {
    expect(tapped(reachOf(scene, start), "button-right")).toMatchObject({ refused: "dot-first" });
    expect(tapped(reachOf(scene, start), "dot-above-1")).toMatchObject({ lift: "dot-above-1" });
    const chosen = reachOf(scene, start, "dot-above-1");
    expect(tapped(chosen, "button-right").move).toEqual({ shift: { dot: "dot-above-1", to: 3 } });
    expect(tapped(chosen, "button-left").move).toEqual({ shift: { dot: "dot-above-1", to: 1 } });
    expect(count(figuresAt(scene, start, PANEL, "dot-above-1"), "point-chosen")).toBe(1);
    expect(partOf(scene, start, "dot-above-1", "en", "dot-above-1").look).toBe("at 2; chosen");
    expect(movedParts({ move: { shift: { dot: "dot-above-1", to: 3 } } })).toEqual(["dot-above-1"]);
  });

  test("stops at the line's end and beside another point, and the panel says which", () => {
    const end = reached(scene, { shift: { dot: "dot-above-1", to: 1 } });
    expect(tapped(reachOf(scene, end, "dot-above-1"), "button-left").refused).toBe("line-end");
    const beside = reached(scene, { shift: { dot: "dot-above-1", to: 5 } });
    expect(tapped(reachOf(scene, beside, "dot-above-1"), "button-right").refused).toBe("past-dot");
    const room = refusalWords(scene, layout(scene, PANEL), "ru");
    for (const reason of ["dot-first", "line-end", "past-dot"]) {
      expect(room).toContain(roundRefusal(reason, "ru"));
    }
  });

  test("of the only one, is ready with no tap on it", () => {
    const one = named("dots-halves-one");
    expect(tapped(reachOf(one, dots.start(one)), "button-right").move).toMatchObject({
      shift: { dot: "dot-above-1" },
    });
  });

  test("leaves the way straightened as long, in the colours of its half circles", () => {
    const [bar] = laid.bars;
    const ways = (state: State) =>
      figuresAt(scene, state).flatMap((one) =>
        one.el === "path" && one.look.startsWith("way ") ? [one] : [],
      );
    const moved = reached(
      scene,
      { shift: { dot: "dot-above-1", to: 3 } },
      { shift: { dot: "dot-above-2", to: 7 } },
    );
    for (const state of [start, moved]) {
      const all = ways(state);
      expect(all.map(({ look }) => look)).toEqual(["way blue", "way orange", "way purple"]);
      expect(all[0]?.d).toContain((bar?.bar.x ?? 0).toFixed(2));
      const bands = figuresAt(scene, state).filter(({ look }) => look.startsWith("band "));
      expect(bands.map(({ look }) => look.slice(5))).toEqual(["blue", "orange", "purple"]);
    }
    // As long as the half circles are, at the picture's own scale.
    expect(bar?.bar.width).toBeCloseTo((laid.halves.length * laid.unit * Math.PI) / 2, 6);
    expect(partOf(scene, start, "sum-above").look).toBe("π + 2π + 3π = 6π");
    expect(partOf(scene, moved, "sum-above").look).toBe("3π/2 + 2π + 5π/2 = 6π");
    expect(partOf(scene, moved, "sum-below").look).toBe("6π");
  });

  test("is moved by the tutor's call alone where the panel is a host's picture", () => {
    const hosted = layout(scene, PANEL, undefined, true);
    expect(targets(scene, hosted, null).filter(({ id }) => /^(dot|button)/.test(id))).toEqual([]);
  });

  test("is shown by the tutor at the places of one order of the pieces", () => {
    expect(count(answerAt(scene), "node-ring")).toBe(2);
    expect(count(shownOf(scene, moveShown(scene, start, solver), start), "node-ring")).toBe(1);
    expect(toldOn(scene, start, answerOf(scene, start, solver), "dot-above-1")).toContain("3");
    const done = reached(
      scene,
      { shift: { dot: "dot-above-1", to: 3 } },
      { shift: { dot: "dot-above-2", to: 7 } },
    );
    expect(moveShown(scene, done, solver)).toBe("no-move");
  });

  test("leaves out a point that a finger would take for its neighbour, until that has moved", () => {
    const close = sceneOf({
      halves: { length: 24, above: [1, 2, 3, 4], below: [], sum: true },
      operations: { shift: {} },
    });
    const ids = (state: State) =>
      reachOf(close, state, undefined, NARROWEST)
        .map(({ id }) => id)
        .filter((id) => id.startsWith("dot-"));
    const from = dots.start(close);
    expect(ids(from)).toEqual(["dot-above-4"]);
    const apart = reached(close, { shift: { dot: "dot-above-4", to: 20 } });
    expect(ids(apart)).toEqual(["dot-above-3", "dot-above-4"]);
  });
});

describe("a half circle's length written", () => {
  const scene = named("wheels-6-key-small");
  const start = dots.start(scene);

  test("takes a tap on the half circle, or on its place, and one on the number", () => {
    const reach = reachOf(scene, start);
    expect(tapped(reach, "above-1")).toMatchObject({ lift: "above-1" });
    const label = (layout(scene, PANEL).rounds as LaidHalves).labels.find(
      ({ part }) => part === "above-2",
    );
    const at = { x: (label?.box.x ?? 0) + 4, y: (label?.box.y ?? 0) + 4 };
    expect(tap(reach, at, at)).toMatchObject({ lift: "above-2" });
    expect(tapped(reach, "box-2")).toMatchObject({ refused: "arc-first" });
    expect(tapped(reach, "below-1")).toMatchObject({ refused: "known-arc" });
    expect(tapped(reachOf(scene, start, "above-2"), "box-2").move).toEqual({
      arc: { at: "above-2", pi: 2 },
    });
    expect(movedParts({ move: { arc: { at: "above-2", pi: 2 } } })).toEqual(["above-2", "box-2"]);
  });

  test("stands in its place, which the picture keeps for it from the start", () => {
    expect(count(figuresAt(scene, start), "place-length")).toBe(3);
    const state = reached(scene, { arc: { at: "above-2", pi: 4 } });
    const figures = figuresAt(scene, state);
    expect(count(figures, "place-length")).toBe(2);
    expect(count(figures, "place-length written-in")).toBe(1);
    expect(textOf(figures)).toContain("4π");
    expect(partOf(scene, state, "above-2").look).toBe("over 4 m; 4π");
    expect(partOf(scene, start, "above-2", "ru").look).toBe("над частью 4 m; длины пока нет");
    expect(partOf(scene, start, "below-1", "ru").look).toBe("над частью 12 m; 6π");
    const said = tapped(reachOf(scene, start, "above-2"), "box-4");
    const l = layout(scene, PANEL);
    const all = shownParts(l, heldOf(scene, state), stateLaid(l, heldOf(scene, state)), "en");
    expect(tapSaid(said, all, undefined, "en")).toBe("Half circle above 2, over 4 m; 4π");
  });

  test("of no whole number of π, is written by no tap", () => {
    const odd = named("dots-halves-odd-open");
    const refused = tapped(reachOf(odd, dots.start(odd)), "above-2");
    expect(refused).toMatchObject({ refused: "half-pi" });
    expect(tapSaid(refused, [], refused.refused, "ru")).toContain("не целое число π");
  });

  test("is shown by the tutor in green, one or every one", () => {
    expect(textOf(answerAt(scene))).toEqual(["π", "2π", "3π"]);
    expect(textOf(shownOf(scene, moveShown(scene, start, solver), start))).toEqual(["π"]);
    expect(toldOn(scene, start, answerOf(scene, start, solver), "above-3")).toContain("3π");
  });
});

describe("any line", () => {
  type Dots = readonly number[] | undefined;
  const sides: readonly (readonly [Dots, Dots])[] = [
    [[2], undefined],
    [[1, 2, 3, 4], []],
    [[2, 6], [4]],
    [[], [3, 5, 6]],
    [
      [4, 8],
      [2, 4, 6],
    ],
    [
      [1, 2, 3],
      [1, 2],
    ],
    [undefined, [16, 18, 19]],
    [[10], [1, 2, 3, 4]],
  ];
  const scenes = [4, 7, 12, 20, 24].flatMap((length) =>
    sides.flatMap(([above, below]) => {
      if ([...(above ?? []), ...(below ?? [])].some((at) => at >= length)) return [];
      const halves = { length, unit: "cm", ...(above && { above }), ...(below && { below }) };
      const box = [1, 2, 12];
      const half = (dots: Dots) => {
        const ends = [0, ...(dots ?? []), length];
        return ends.slice(1).map((to, i) => `${to - (ends[i] as number)}/2`);
      };
      const lengths = (dots: Dots) =>
        half(dots).map((one) => one.replace(/^(\d*[02468])\/2$/, (_, n) => `${Number(n) / 2}`));
      const taken = {
        ...(above && { above: lengths(above) }),
        ...(below && { below: lengths(below) }),
      };
      return [
        [{ halves, box, operations: { arc: {} } }, []],
        [
          { halves: { ...halves, sum: true }, operations: { suppose: {} } },
          [{ suppose: { taken } }],
        ],
        [{ halves: { ...halves, sum: true }, operations: { shift: {} } }, []],
      ] as const;
    }),
  );

  test("has its words within the panel and apart, and a place to tap for each length to write", () => {
    let laid = 0;
    for (const [raw, moves] of scenes) {
      const read = dots.read(raw);
      if (!read.ok) continue;
      laid += 1;
      const { scene } = read;
      const at = JSON.stringify(raw);
      for (const width of ALL) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const texts = textsOf(
          figuresAt(scene, reached(scene, ...(moves as readonly Move[])), width),
        );
        for (const [i, one] of texts.entries()) {
          expect(within(roomOf(one), panel), `${one.text} at ${width} of ${at}`).toBe(true);
          for (const other of texts.slice(i + 1)) {
            expect(
              overlap(roomOf(one), roomOf(other)),
              `${one.text} and ${other.text} at ${width} of ${at}`,
            ).toBe(false);
          }
        }
        if (!scene.plays.has("arc")) continue;
        const reach = reachOf(scene, dots.start(scene), undefined, width);
        for (const { part } of (l.rounds as LaidHalves).labels) {
          const { box } = reach.find(({ id }) => id === part) ?? expect.fail(`${part} of ${at}`);
          expect(Math.min(box.width, box.height), part).toBeGreaterThanOrEqual(24);
          const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
          expect(tap(reach, middle, middle)?.id, `${part} at ${width} of ${at}`).toBe(part);
        }
      }
    }
    expect(laid).toBeGreaterThan(60);
  });
});

describe("the way round a line", () => {
  test("is the tutor's in green with its sum, framed in the row of options", () => {
    const round = named("wheels-6-key-round");
    const answer = answerOf(round, dots.start(round), solver);
    expect(answer).toMatchObject({ framed: 12 });
    const shown = answerAt(round);
    expect(textOf(shown)).toEqual(["3π/2 + 2π + 5π/2 + 6π = 12π"]);
    expect(count(shown, "line shown")).toBe(4);
    expect(toldOn(round, dots.start(round), answer, "line")).toContain("= 12π");
    expect(partOf(round, dots.start(round), "box-12", "ru").label).toContain("12π");
  });

  test("is what an option takes each half circle for, with their sum", () => {
    const fork = named("wheels-6-fork");
    const taken = { suppose: { taken: { above: ["4"], below: ["3", "5"] } } };
    const figures = figuresAt(fork, reached(fork, taken));
    expect(textOf(figures)).toEqual(
      expect.arrayContaining(["4π", "3π", "5π", "4π + 3π + 5π = 12π"]),
    );
    expect(partOf(fork, reached(fork, taken), "below-1").look).toBe("over 3 m; 3π");
    expect(movedParts({ move: taken })).toEqual(["above-1", "below-1", "below-2"]);
  });

  test("is of the pieces as they stand, where a point has moved", () => {
    const scene = sceneOf({
      halves: { length: 12, above: [2, 6] },
      box: [6, 12],
      operations: { shift: {}, choose: {} },
      goal: { way: "above" },
    });
    const moved = reached(
      scene,
      { shift: { dot: "dot-above-2", to: 10 } },
      { shift: { dot: "dot-above-1", to: 4 } },
    );
    expect(textOf(answerAt(scene, moved))).toEqual(["2π + 3π + π = 6π"]);
    const own = figuresAt(scene, moved).flatMap((one) => (one.look === "line" ? [one] : []));
    const shown = answerAt(scene, moved).flatMap((one) => (one.look === "line shown" ? [one] : []));
    expect(shown.map((one) => one.el === "path" && one.d)).toEqual(
      own.map((one) => one.el === "path" && one.d),
    );
    expect(toldOn(scene, moved, answerOf(scene, moved, solver), "line")).toContain("2π + 3π + π");
  });

  test("of two sides to compare, is both with one sum, and nothing framed", () => {
    const riddle = named("wheels-6-riddle");
    expect(textOf(answerAt(riddle))).toEqual(["2π + 3π = 5π"]);
    expect(count(answerAt(riddle), "line shown")).toBe(3);
    const both = sceneOf({ halves: { length: 12, above: [4], below: [6] }, goal: { compare: {} } });
    expect(textOf(answerAt(both))).toEqual(["2π + 4π = 3π + 3π = 6π"]);
    expect(moveShown(riddle, dots.start(riddle), solver)).toBe("no-move");
    expect(answerOf(riddle, dots.start(riddle), solver)).toMatchObject({ framed: null });
  });
});
