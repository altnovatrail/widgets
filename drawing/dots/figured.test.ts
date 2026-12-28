// A sheet cut apart, a triangle in its rectangle and a ring of points on the panel of dots: every
// scene vector of them laid at a phone's panel, a phone's width and an iPad's with every part within
// the panel and nothing moved by a state; every target a finger's size and none over another; the
// drawing to scale; what a tap plays, what a part says, what an option lays, and what the tutor
// shows of the answer.
import { describe, expect, test } from "vitest";
import { countsOf, maxJoined, maxRing } from "../../kinds/dots/degrees.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { parts as kindParts } from "../../kinds/dots/parts.ts";
import type { Drawn } from "../line/shapes.ts";
import { wordsWidth } from "../line/words.ts";
import type { StagePart } from "../panel.ts";
import { holds, movedParts, refusalWords, tap, tapSaid, targets } from "./gesture.ts";
import { type Layout, layout } from "./layout.ts";
import { heldOf, heldUnder, shownParts, stateLaid } from "./showing.ts";
import { joined, NOTHING, type Showing, shownLaid } from "./shown.ts";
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

const own = ({ sheet, triangle, ring }: Scene) => (sheet ?? triangle ?? ring) !== null;
const figured = allVectors.filter(({ scene }) => own(scene));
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
const partsAt = (
  scene: Scene,
  state: State,
  width: number = PANEL,
  chosen?: string,
): StagePart[] => {
  const l = layout(scene, width);
  const held = heldOf(scene, state);
  return shownParts(l, held, stateLaid(l, held, chosen), "en");
};
const lookOf = (scene: Scene, state: State, id: string): string | undefined =>
  partsAt(scene, state).find((part) => part.id === id)?.look;
/** What the parts say while the tutor's answer lies at a scene's start. */
const toldAt = (scene: Scene): Map<string, string> => {
  const start = dots.start(scene);
  const [l, held] = [layout(scene, PANEL), heldOf(scene, start)];
  const told = shownOf(scene, answerOf(scene, start, solver), start);
  return new Map(
    shownParts(l, held, stateLaid(l, held), "en", told).map(({ id, look }) => [id, look]),
  );
};
const textOf = (figures: readonly Drawn[]): string[] =>
  figures.flatMap((one) => (one.el === "text" ? [one.text] : []));
const looks = (figures: readonly Drawn[]): string[] => figures.map((one) => one.look);
const laidOf = (scene: Scene, state: State, l: Layout = layout(scene, PANEL), lang?: "en" | "ru") =>
  stateLaid(l, heldOf(scene, state), undefined, lang).lengths;
const shownOf = (
  scene: Scene,
  showing: Showing | string,
  state: State,
  lang: "en" | "ru" = "en",
) => {
  if (typeof showing === "string") throw new Error(showing);
  const l = layout(scene, PANEL);
  const apart = heldOf(scene, state).apart;
  return shownLaid(l, l.height, showing, { apart, lang });
};

describe("every scene of them", () => {
  test("is at least one of each picture", { timeout: 60_000 }, () => {
    for (const ground of ["sheet", "triangle", "ring"] as const) {
      expect(
        figured.some(({ scene }) => scene[ground] !== null),
        ground,
      ).toBe(true);
    }
  });

  test.each(figured.map(({ file, scene, states }) => [file, scene, states] as const))(
    "lays %s within the panel, its words too, and no state moves what a tap acts on",
    (_file, scene, states) => {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const reach = targets(scene, l, null);
        for (const [i, target] of reach.entries()) {
          const at = `${target.id} at ${width}`;
          expect(target.box.width, at).toBeGreaterThanOrEqual(24 - 1e-6);
          expect(target.box.height, at).toBeGreaterThanOrEqual(24 - 1e-6);
          expect(within(target.box, panel), at).toBe(true);
          for (const other of reach.slice(i + 1)) {
            expect(overlap(target.box, other.box), `${at} and ${other.id}`).toBe(false);
          }
        }
        for (const state of states) {
          const held = heldOf(scene, state);
          for (const lang of ["en", "ru"] as const) {
            const laid = stateLaid(l, held, undefined, lang);
            expect(laid.height).toBe(l.height);
            const parts = shownParts(l, held, laid, lang);
            expectOutlines(parts, String(width));
            for (const part of parts) {
              expect(within(part.box, panel), `${part.id} at ${width}`).toBe(true);
              expect(part.label).not.toBe("");
            }
            for (const one of laid.lengths) {
              if (one.el !== "text") continue;
              const wide = wordsWidth(one.text, one.size);
              const box = {
                x: one.x - wide / 2,
                y: one.y - one.size / 2,
                width: wide,
                height: one.size,
              };
              expect(within(box, panel), `${one.text} at ${width}`).toBe(true);
            }
          }
        }
      }
    },
  );

  test("fits the step of a lesson, its row of options under it", { timeout: 60_000 }, () => {
    for (const { file, scene } of figured) {
      expect(layout(scene, PANEL).height, file).toBeLessThanOrEqual(400);
      expect(layout(scene, 640).height, file).toBeLessThanOrEqual(510);
    }
  });

  test("lays no button where the host takes every touch, nor its room", { timeout: 60_000 }, () => {
    for (const { scene } of figured) {
      const [own, hosted] = [layout(scene, PANEL), layout(scene, PANEL, [], true)];
      const pressed = scene.plays.has("apart") || scene.plays.has("height");
      expect(hosted.height < own.height).toBe(pressed);
      expect(targets(scene, hosted, null).some(({ id }) => id.startsWith("button-"))).toBe(false);
    }
  });

  test("names in a move's marks parts the panel lays", () => {
    const moves: [string, Move, string[]][] = [
      ["lengths-5-key", { apart: {} }, ["button-apart"]],
      ["lengths-5-fork", { suppose: { cut: 20 } }, ["cut-1"]],
      ["area-5-key", { height: {} }, ["button-height"]],
      ["area-5-key", { slide: 10 }, ["top:10"]],
      ["area-5-fork", { suppose: { area: "rectangle" } }, ["rectangle-1"]],
      ["paths-5-fork", { link: ["A", "C"] }, ["point:A", "point:C"]],
      [
        "paths-5-fork",
        {
          suppose: {
            links: [
              ["A", "B"],
              ["B", "C"],
            ],
          },
        },
        ["point:A", "point:B", "point:C"],
      ],
    ];
    for (const [file, move, ids] of moves) {
      expect(movedParts({ move })).toEqual(ids);
      const laid = kindParts(named(file)).map(({ id }) => id);
      for (const id of ids) expect(laid).toContain(id);
    }
  });
});

describe("a sheet cut apart", () => {
  const scene = named("lengths-5-key");

  test("is to scale, whole and apart, with a gap a finger tells its edges by", () => {
    for (const width of WIDTHS) {
      const { whole, apart } = layout(scene, width).sheet ?? {};
      if (whole === undefined || apart === undefined) throw new Error("a sheet");
      expect(whole.box.width / whole.box.height).toBeCloseTo(12 / 9);
      for (const [i, piece] of apart.pieces.entries()) {
        const same = whole.pieces[i]?.box;
        expect(piece.box.width).toBeCloseTo(same?.width ?? 0);
        expect(piece.box.height).toBeCloseTo(same?.height ?? 0);
      }
      const parts = partsAt(scene, reached(scene, { apart: {} }), width);
      const box = (id: string) => parts.find((part) => part.id === id)?.box ?? expect.fail(id);
      for (const cut of [1, 2, 3]) {
        const [one, two] = [box(`cut-${cut}:1`), box(`cut-${cut}:2`)];
        expect(overlap(one, two), `cut ${cut} at ${width}`).toBe(false);
        for (const edge of [one, two]) {
          expect(Math.min(edge.width, edge.height)).toBeCloseTo(width < 640 ? 26 : 30);
        }
      }
    }
  });

  test("is drawn apart and put together by its button, which says what the next tap does", () => {
    const l = layout(scene, PANEL);
    const button = targets(scene, l, null).find(({ id }) => id === "button-apart");
    expect(button?.move).toEqual({ apart: {} });
    const apart = reached(scene, { apart: {} });
    expect(textOf(laidOf(scene, dots.start(scene)))).toContain("Pull apart");
    expect(textOf(laidOf(scene, apart, l, "ru"))).toContain("Сдвинуть");
    expect(looks(laidOf(scene, dots.start(scene)))).toContain("cut-line");
    expect(looks(laidOf(scene, apart))).not.toContain("cut-line");
    // Two edges of each cut, one for each part along it.
    expect(looks(laidOf(scene, apart)).filter((look) => look === "cut-edge")).toHaveLength(14);
    expect(tapSaid(button as never, partsAt(scene, apart), undefined, "en")).toBe(
      "Sheet, parts drawn apart; across 12 cm, down 9 cm",
    );
  });

  test("writes no length it leaves blank, but asks it, and lays an option's on every cut", () => {
    const fork = named("lengths-5-fork");
    expect(textOf(laidOf(fork, dots.start(fork))).filter((text) => text.includes("cm"))).toEqual([
      "14 cm",
    ]);
    expect(textOf(laidOf(fork, dots.start(fork)))).toContain("?");
    expect(lookOf(fork, dots.start(fork), "edge-left")).toBe("");
    const supposed = reached(fork, { suppose: { cut: 20 } });
    expect(textOf(laidOf(fork, supposed)).filter((text) => text === "20 cm")).toHaveLength(2);
    expect(textOf(laidOf(fork, supposed))).toContain("4 × 20 = 80");
    expect(lookOf(fork, supposed, "cut-2")).toBe("counted: 20 cm");
  });

  test("shows the answer as a sum, with the cuts' lengths, the option let go", () => {
    const state = reached(scene, { apart: {} });
    const answer = answerOf(scene, state, solver) as Showing;
    expect(answer).toEqual({ ...NOTHING, worked: true, framed: 102 });
    const told = shownOf(scene, answer, state);
    expect(textOf(told.over)).toEqual(["9 cm", "9 cm", "12 cm", "42 + 2 × 30 = 102"]);
    const part = named("lengths-5-key-part");
    const shown = shownOf(part, answerOf(part, dots.start(part), solver), dots.start(part));
    expect(textOf(shown.over)).toEqual(["2 × (4 + 5) = 18"]);
    const cut = named("lengths-5-key-cut");
    expect(
      textOf(shownOf(cut, answerOf(cut, dots.start(cut), solver), dots.start(cut)).over),
    ).toEqual(["12 cm"]);
    const fork = named("lengths-5-fork");
    const supposed = reached(fork, { suppose: { cut: 20 } });
    const forked = answerOf(fork, supposed, solver) as Showing;
    expect(textOf(shownOf(fork, forked, supposed).over)).toEqual(["10 cm", "10 cm", "40 = 4 × 10"]);
    expect(heldUnder(fork, supposed, forked).supposed).toBeNull();
  });

  test("says the answer on the parts, the cuts by their lengths and the sheet by the sum", () => {
    const told = toldAt(scene);
    expect(told.get("sheet")).toBe("whole; across 12 cm, down 9 cm; answer: 42 + 2 × 30 = 102");
    expect(told.get("cut-1")).toBe("answer: 9 cm");
    const cut = toldAt(named("lengths-5-key-cut"));
    expect([cut.get("cut-3"), cut.get("cut-1")]).toEqual(["asked; answer: 12 cm", ""]);
  });

  test("works its answer back from all the ways round, with the blank side's cuts", () => {
    const over = (name: string) => {
      const at = named(name);
      return textOf(shownOf(at, answerOf(at, dots.start(at), solver), dots.start(at)).over);
    };
    const four = (length: string) => Array.from({ length: 4 }, () => length);
    expect(over("lengths-5-wallpaper")).toEqual([...four("36 cm"), "520 = 160 + 10 × 36"]);
    expect(over("lengths-5-gingerbread")).toEqual([...four("50 cm"), "4 × (600 ÷ 12) = 200"]);
    expect(over("lengths-5-back-to-round")).toEqual(["22 cm", "2 × (18 + 22) = 80"]);
    const side = sceneOf({
      ...(jsonOf("lengths-5-gingerbread") as object),
      goal: { whole: { sum: 600, ask: "down" } },
    });
    const start = dots.start(side);
    expect(textOf(shownOf(side, answerOf(side, start, solver), start).over).at(-1)).toBe(
      "600 = 12 × 50",
    );
  });

  test("lays its parts in their colours, whole and apart, and names them by those", () => {
    const panes = named("lengths-5-two-panes");
    const colours = (looks_: string[]) => looks_.filter((look) => look.startsWith("piece-colour"));
    const start = dots.start(panes);
    expect(colours(looks(laidOf(panes, start)))).toEqual([
      "piece-colour green",
      "piece-colour orange",
    ]);
    const [l, held] = [layout(panes, PANEL), heldOf(panes, start)];
    const labels = (lang: "en" | "ru") =>
      shownParts(l, held, stateLaid(l, held, undefined, lang), lang)
        .filter(({ id }) => id.startsWith("piece-"))
        .map(({ label }) => label);
    expect(labels("en")).toEqual(["Piece 1, green", "Piece 2, orange"]);
    expect(labels("ru")).toEqual(["Кусок 1, зелёный", "Кусок 2, оранжевый"]);
    expect(colours(looks(laidOf(scene, dots.start(scene))))).toEqual([]);
  });

  test("keeps each part a finger wide on a phone, with the most cuts it is drawn apart with", () => {
    const most = layout(named("dots-sheet-most-apart"), PANEL).sheet?.apart.pieces ?? [];
    expect(most).toHaveLength(9);
    for (const { box } of most) expect(Math.min(box.width, box.height)).toBeGreaterThan(20);
  });
});

describe("a triangle in its rectangle", () => {
  const scene = named("area-5-key");

  test("stops its top at the ends, where it stands and at every place a finger tells apart", () => {
    const slides = (width: number) =>
      targets(scene, layout(scene, width), null).flatMap(({ move }) =>
        move !== undefined && "slide" in move ? [move.slide] : [],
      );
    expect(slides(PANEL)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(slides(640)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    // Every whole place is a part all the same.
    expect(
      partsAt(scene, dots.start(scene)).filter(({ id }) => id.startsWith("top:")),
    ).toHaveLength(11);
  });

  test("takes a finger half way to the next place, and none past it", () => {
    for (const width of [PANEL, 640]) {
      const list = targets(scene, layout(scene, width), null).filter(({ id }) =>
        id.startsWith("top:"),
      );
      const boxes = list.map(({ box }) => box).sort((a, b) => a.x - b.x);
      for (const [i, box] of boxes.entries()) {
        expect(box.width).toBeGreaterThan(width === PANEL ? 40 : 38);
        expect(box.height).toBeGreaterThan(30);
        expect(box.y).toBeGreaterThanOrEqual(0);
        const next = boxes[i + 1];
        if (next !== undefined) expect(box.x + box.width).toBeLessThanOrEqual(next.x + 0.01);
      }
    }
  });

  test("stands in one place with its height to draw and with its top to slide", () => {
    const frames = ["area-5-key-left", "area-5-key-triangle", "area-5-key-slide"].map(
      (name) => layout(named(name), PANEL).triangles?.rectangles,
    );
    expect(new Set(frames.map((frame) => JSON.stringify(frame))).size).toBe(1);
  });

  test("paints a figure in its colour, says it, and dashes a height given from the start", () => {
    const fin = named("area-5-shark-fin");
    const start = dots.start(fin);
    expect(looks(laidOf(fin, start))).toEqual(
      expect.arrayContaining(["painted gray", "figure-line", "height-line dashed"]),
    );
    expect(textOf(laidOf(fin, start))).toEqual(["30 cm", "18 cm"]);
    expect(lookOf(fin, start, "height")).toBe("18 cm");
    const labels = (at: Scene, id: string) =>
      (["en", "ru"] as const).map((lang) => {
        const [l, held] = [layout(at, PANEL), heldOf(at, dots.start(at))];
        const parts = shownParts(l, held, stateLaid(l, held, undefined, lang), lang);
        return parts.find((part) => part.id === id)?.label;
      });
    expect(labels(fin, "triangle-1")).toEqual(["Triangle 1, grey", "Треугольник 1, серый"]);
    const scarf = named("area-5-yellow-scarf");
    expect(labels(scarf, "figure-1")).toEqual(["Figure 1, yellow", "Фигура 1, жёлтый"]);
    expect(labels(scene, "triangle-1")).toEqual(["Triangle 1", "Треугольник 1"]);
    const two = sceneOf({ triangle: { base: 12, height: 7, tops: [0, 4], dashed: true } });
    const lines = looks(laidOf(two, dots.start(two)));
    expect(lines.filter((look) => look === "height-line dashed")).toHaveLength(2);
  });

  test("says of a tap where the top stands that it is there, and slides it by any other", () => {
    const l = layout(scene, PANEL);
    const list = targets(scene, l, null);
    const place = list.find(({ id }) => id === "top:4") ?? expect.fail("top:4");
    const middle = { x: place.box.x + 12, y: place.box.y + 12 };
    expect(tap(list, middle, middle)).toBe(place);
    expect(holds(place, { x: middle.x + 40, y: middle.y })).toBe(false);
    expect(tapSaid(place, [], "there", "en")).toBe("The top is there already.");
    expect(refusalWords(scene, l, "ru")).toContain("Вершина уже здесь.");
    const slid = reached(scene, { slide: 10 });
    expect(lookOf(scene, slid, "top:10")).toBe("the top is here");
    expect(lookOf(scene, slid, "triangle-1")).toBe("top above: 10 cm");
  });

  test("draws the height with the lengths it cuts the base in, and none at an end", () => {
    const drawn = reached(scene, { height: {} });
    expect(textOf(laidOf(scene, drawn))).toEqual([
      "10 cm",
      "6 cm",
      "4 cm",
      "6 cm",
      "Take the height away",
    ]);
    expect(lookOf(scene, dots.start(scene), "height")).toBe("not drawn");
    expect(lookOf(scene, drawn, "height")).toBe("6 cm");
    const end = reached(scene, { height: {} }, { slide: 0 });
    expect(textOf(laidOf(scene, end))).toEqual(["10 cm", "6 cm", "Take the height away"]);
  });

  test("keeps the words of a short stretch of the base on its own side of the height", () => {
    const thin = sceneOf({
      triangle: { base: 10, height: 6, tops: [1], unit: "cm" },
      operations: { height: {}, slide: {} },
    });
    for (const top of [1, 9]) {
      const state = reached(thin, { height: {} }, ...(top === 1 ? [] : [{ slide: top }]));
      const cut = laidOf(thin, state).flatMap((one) =>
        one.el === "text" && one.look === "length cut" ? [one] : [],
      );
      const [left, right] = cut.map((one) => {
        const half = wordsWidth(one.text, one.size) / 2;
        return { from: one.x - half, to: one.x + half };
      });
      expect(left?.to).toBeLessThan(right?.from ?? 0);
    }
  });

  test("tints the rectangle an option takes, and the area the tutor shows with its sum", () => {
    const fork = named("area-5-fork");
    const supposed = reached(fork, { suppose: { area: "rectangle" } });
    expect(looks(laidOf(fork, supposed)).filter((look) => look === "plane supposed")).toHaveLength(
      2,
    );
    expect(lookOf(fork, supposed, "rectangle-1")).toBe("across 12 cm, down 7 cm; counted");
    const both = answerOf(fork, supposed, solver) as Showing;
    expect(both).toEqual({
      ...NOTHING,
      worked: true,
      framed: 42,
      area: { of: "triangle", tops: [0, 4] },
    });
    const told = shownOf(fork, both, supposed);
    expect(looks(told.over)).toEqual(["area-shown", "area-shown", "told"]);
    expect(textOf(told.over)).toEqual(["12 × 7 ÷ 2 = 42"]);
    const l = layout(fork, PANEL);
    const held = heldUnder(fork, supposed, both);
    const parts = shownParts(l, held, stateLaid(l, held), "en", told);
    expect(parts.find(({ id }) => id === "triangle-2")?.look).toBe("top above: 4 cm; answer");
  });

  test.each([
    ["rectangle", 60, "10 × 6 = 60"],
    ["left", 24, "4 × 6 = 24"],
    ["right", 36, "6 × 6 = 36"],
    ["left-half", 12, "4 × 6 ÷ 2 = 12"],
    ["right-half", 18, "6 × 6 ÷ 2 = 18"],
  ])("tints the %s where the goal asks it, %i", (of, value, sum) => {
    const asked = sceneOf({
      triangle: { base: 10, height: 6, tops: [4] },
      box: [value, 99],
      operations: { choose: {} },
      goal: { area: { of } },
    });
    const start = dots.start(asked);
    const showing = answerOf(asked, start, solver) as Showing;
    expect(showing.framed).toBe(value);
    const told = shownOf(asked, showing, start);
    expect(textOf(told.over)).toEqual([sum]);
    const l = layout(asked, PANEL);
    const held = heldOf(asked, start);
    const parts = shownParts(l, held, stateLaid(l, held), "en", told);
    expect(parts.find(({ id }) => id === "rectangle-1")?.look).toBe("across 10, down 6; answer");
  });
});

describe("a ring of points", () => {
  const scene = named("paths-5-key-drawn");
  const lines = (...ends: readonly string[]): Move[] =>
    ends.map((two): Move => ({ link: [...two] as [string, string] }));

  test("joins the point chosen to the next one tapped, and lets it go by a tap on itself", () => {
    const l = layout(scene, PANEL);
    const at = (chosen?: string) =>
      targets(scene, l, null, [], chosen).map(({ move, lift }) => lift ?? move);
    expect(at()).toEqual(["point:A", "point:B", "point:C", "point:D", "point:E"]);
    expect(at("point:B")).toEqual([
      { link: ["B", "A"] },
      "point:B",
      { link: ["B", "C"] },
      { link: ["B", "D"] },
      { link: ["B", "E"] },
    ]);
    const parts = partsAt(scene, dots.start(scene), PANEL, "point:B");
    expect(parts.find(({ id }) => id === "point:B")?.look).toBe("lines: 0 of 3; chosen");
    const state = reached(scene, ...lines("BA"));
    const joinedB = targets(scene, l, null, [], "point:B")[0] as never;
    expect(tapSaid(joinedB, partsAt(scene, state), undefined, "en")).toBe(
      "Point B, lines: 1 of 3; Point A, lines: 1 of 4",
    );
  });

  test("keeps every number clear of every disc, and of the other numbers", () => {
    for (let count = 3; count <= maxRing; count++) {
      // Past the points whose lines are drawn a number stands alone, of two digits there.
      const counted = count <= maxJoined;
      const ring = sceneOf({
        degrees: Array.from({ length: count }, () => (counted ? 2 : count - 1)),
        ...(counted ? { operations: { link: {} } } : {}),
      });
      for (const width of WIDTHS) {
        const laid = layout(ring, width).ring ?? expect.fail("a ring");
        const wide = wordsWidth(counted ? "8 of 8" : String(count - 1), laid.size);
        const boxes = laid.points.map(({ number }) => ({
          x: number.x - wide / 2,
          y: number.y - laid.size / 2,
          width: wide,
          height: laid.size,
        }));
        for (const [i, box] of boxes.entries()) {
          for (const { at, name } of laid.points) {
            const near = {
              x: Math.max(box.x, Math.min(at.x, box.x + box.width)),
              y: Math.max(box.y, Math.min(at.y, box.y + box.height)),
            };
            const off = Math.hypot(near.x - at.x, near.y - at.y) - laid.radius;
            expect(off, `${count} points at ${width}: ${i} by ${name}`).toBeGreaterThan(0);
          }
          for (const other of boxes.slice(i + 1)) expect(overlap(box, other)).toBe(false);
        }
      }
    }
  });

  test("counts an option's lines in place of the learner's, the point left short in red", () => {
    const fork = named("paths-5-fork");
    const links = ["AB", "AC", "AD", "BC", "BE", "CF", "DE", "DF", "EG", "FG"].map(
      (two) => [...two] as [string, string],
    );
    const state = reached(fork, ...lines("AG"), { suppose: { links } });
    const figures = laidOf(fork, state);
    expect(looks(figures).filter((look) => look === "link supposed")).toHaveLength(10);
    expect(looks(figures)).not.toContain("drawn-line");
    const short = figures.filter((one) => one.look === "length off");
    expect(textOf(short)).toEqual(["2 of 3"]);
    expect(textOf(laidOf(fork, state, layout(fork, PANEL), "ru"))).toContain("3 из 3");
  });

  test("shows the next line, and the lines whole, the learner's kept where they can be finished", () => {
    const begun = reached(scene, ...lines("BE"));
    const next = moveShown(scene, begun, solver) as Showing;
    expect(next.links).toHaveLength(1);
    const answer = answerOf(scene, begun, solver) as Showing;
    expect(answer.links).toContain("seg:B-E");
    expect(answer.drawn).toBe(true);
    const held = heldUnder(scene, begun, answer);
    expect(countsOf(5, held.links)).toEqual([4, 3, 3, 2, 2]);
    expect(looks(shownOf(scene, answer, begun).under)).toHaveLength(7);
    // The two showings of one reply lie as the whole.
    expect(joined(next, answer).links).toEqual(answer.links);
    expect(joined(answer, next).links).toEqual(answer.links);
    // Of a goal that shows no lines, the next one stays beside the sum.
    const key = named("paths-5-key");
    const start = dots.start(key);
    const [line, sum] = [moveShown(key, start, solver), answerOf(key, start, solver)] as Showing[];
    expect(line?.links).toHaveLength(1);
    expect(joined(line as Showing, sum as Showing).links).toEqual(line?.links);
    expect(heldUnder(scene, begun, next).links).toHaveLength(2);
  });

  test("lays a whole way in place of lines that cannot be finished, and refuses their next", () => {
    const stuck = reached(scene, ...lines("DE", "DC", "DB"));
    expect(moveShown(scene, stuck, solver)).toBe("no-move");
    const answer = answerOf(scene, stuck, solver) as Showing;
    expect(countsOf(5, answer.links)).toEqual([4, 3, 3, 2, 2]);
    expect(heldUnder(scene, stuck, answer).links).toEqual(
      expect.arrayContaining([...answer.links]),
    );
  });

  test("says of numbers no lines meet that they never do, by their sum", () => {
    const never = named("paths-5-key-never");
    const start = dots.start(never);
    const answer = answerOf(never, start, solver) as Showing;
    expect(answer).toEqual({ ...NOTHING, worked: true });
    expect(textOf(shownOf(never, answer, start).over)).toEqual(["4 + 3 + 3 + 2 + 1 = 13 — never"]);
    expect(textOf(shownOf(never, answer, start, "ru").over)).toEqual([
      "4 + 3 + 3 + 2 + 1 = 13 — никогда",
    ]);
    expect(moveShown(never, start, solver)).toBe("no-move");
    expect(toldAt(never).get("point:C")).toBe("lines: 0 of 3; answer: never");
  });

  test("says of an even sum no lines meet which points ask for more than there is", () => {
    const few = named("paths-5-few-ask-too-much");
    const told = shownOf(few, answerOf(few, dots.start(few), solver), dots.start(few));
    expect(textOf(told.over)).toEqual(["3 + 3 > 2 + 1 + 1 — never"]);
  });

  test("writes many equal numbers of a sum as a product, so that twelve fit a phone", () => {
    const sums = [
      ["paths-5-globe-of-sticks-and-clay", "12 × 4 = 48 = 2 × 24"],
      ["paths-5-airline-with-a-big-airport", "10 + 4 × 3 + 6 × 4 = 46 = 2 × 23"],
      ["paths-5-fork", "7 × 3 = 21 — never"],
      ["paths-5-riddle", "2 + 2 + 2 = 6 = 2 × 3"],
    ] as const;
    for (const [name, sum] of sums) {
      const scene_ = named(name);
      const told = answerOf(scene_, dots.start(scene_), solver);
      expect(textOf(shownOf(scene_, told, dots.start(scene_)).over)).toEqual([sum]);
      const line = layout(scene_, PANEL).ring?.sum ?? expect.fail("a sum");
      expect(wordsWidth(sum, line.size), name).toBeLessThanOrEqual(line.room);
    }
  });

  test("lets an option's lines go once the learner joins two points", () => {
    const fork = named("paths-5-fork");
    const state = reached(fork, { suppose: { links: [["A", "B"]] } }, ...lines("CD"));
    expect(looks(laidOf(fork, state))).not.toContain("link supposed");
    expect(looks(laidOf(fork, state)).filter((look) => look === "drawn-line")).toHaveLength(1);
  });

  test("works out the number of lines, and the number of the point asked", () => {
    const key = named("paths-5-key");
    const counted = answerOf(key, dots.start(key), solver) as Showing;
    expect(counted.framed).toBe(7);
    expect(textOf(shownOf(key, counted, dots.start(key)).over)).toEqual([
      "4 + 3 + 3 + 2 + 2 = 14 = 2 × 7",
    ]);
    const asked = named("paths-5-one-asked");
    const told = answerOf(asked, dots.start(asked), solver);
    expect(textOf(shownOf(asked, told, dots.start(asked)).over)).toEqual(["2 × 7 − 12 = 2"]);
    expect(lookOf(asked, dots.start(asked), "point:E")).toBe("asked");
    expect(toldAt(asked).get("point:E")).toBe("asked; answer: 2");
    expect(moveShown(asked, dots.start(asked), solver)).toBe("no-move");
  });
});

describe("numbers said of sides beside those that answer", () => {
  const scene = named("lengths-5-side-beside-numbers");

  test("each take their own tap, the ones a side first, the others at once", () => {
    const l = layout(scene, PANEL);
    const does = (chosen?: string) =>
      Object.fromEntries(
        targets(scene, l, null, [], chosen)
          .filter(({ id }) => id.startsWith("box-"))
          .map(({ id, move, refused }) => [id, move ?? refused]),
      );
    const answers = Object.fromEntries([14, 21, 24, 28].map((n) => [`box-${n}`, { choose: n }]));
    expect(does()).toEqual({ ...answers, "box-1": "side-first", "box-3": "side-first" });
    expect(does("side-1")).toEqual({
      ...answers,
      "box-1": { measure: { side: "side-1", shorts: 1 } },
      "box-3": { measure: { side: "side-1", shorts: 3 } },
    });
  });

  test("leave the places on the sides to the numbers said there, however long an answer is", () => {
    const wide = sceneOf({
      ...(jsonOf("lengths-5-side-beside-numbers") as object),
      box: [1, 3, 400, 1200, 1600],
      goal: { "side-length": { part: 3200 } },
    });
    const near = layout(wide, PANEL).plane?.within.measures ?? [];
    expect(near.length).toBeGreaterThan(0);
    expect(new Set(near.map(({ box }) => box.width))).toEqual(new Set([24]));
    expect(targets(wide, layout(wide, PANEL), null).some(({ id }) => id === "side-1")).toBe(true);
  });

  test("frame the answer among the others", () => {
    expect(answerOf(scene, dots.start(scene), solver)).toMatchObject({ framed: 21 });
  });
});
