// Points and lines with angles marked on the panel of dots: every scene vector of them laid at a
// phone's panel, a phone's width and an iPad's, each word within the panel and clear of every other,
// and nothing moved by a state; every target a finger's size and none over another; the drawing to
// scale; what a tap plays, what a part says, what an option lays, and what the tutor shows of the
// answer and of the next move.
import { describe, expect, test } from "vitest";
import { fraction } from "../../cores/arith.ts";
import { stretchesOf } from "../../kinds/dots/angles.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { parts as kindParts } from "../../kinds/dots/parts.ts";
import { inside } from "../../kinds/dots/pieces.ts";
import type { Box, Point } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { wordsWidth } from "../line/words.ts";
import type { StagePart } from "../panel.ts";
import { cornerLaid } from "./angles.ts";
import { type LaidAngles, towards } from "./anglesForm.ts";
import { angleRefusal } from "./anglesText.ts";
import { sumOf } from "./anglesWords.ts";
import { Clear } from "./clear.ts";
import { movedParts, refusalWords, type Target, tap, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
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

const angled = allVectors.filter(({ scene }) => scene.angles !== null);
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

const pictureOf = (scene: Scene, width: number = PANEL): LaidAngles =>
  layout(scene, width).angles as LaidAngles;
const figuresAt = (scene: Scene, state: State, width: number = PANEL, chosen?: string) =>
  stateLaid(layout(scene, width), heldOf(scene, state), chosen).lengths;
const partsAt = (scene: Scene, state: State, lang: "en" | "ru" = "en", chosen?: string) => {
  const l = layout(scene, PANEL);
  const held = heldOf(scene, state);
  return shownParts(l, held, stateLaid(l, held, chosen), lang);
};
const lookOf = (parts: readonly StagePart[], id: string): string | undefined =>
  parts.find((part) => part.id === id)?.look;
type Text = Extract<Drawn, { el: "text" }>;
const textsOf = (figures: readonly Drawn[]): Text[] =>
  figures.flatMap((one) => (one.el === "text" ? [one] : []));
const textOf = (figures: readonly Drawn[]): string[] => textsOf(figures).map((one) => one.text);
const count = (figures: readonly Drawn[], look: string): number =>
  figures.filter((one) => one.look === look).length;
/** The room the letters of words have, without the air over and under them. */
const roomOf = ({ x, y, size, text }: Text): Box => {
  const width = wordsWidth(text, size);
  return { x: x - width / 2, y: y - size * 0.36, width, height: size * 0.72 };
};
const reachOf = (scene: Scene, state: State, width: number = PANEL, chosen?: string) => {
  const led = heldOf(scene, state).marks.led;
  return targets(scene, layout(scene, width), null, [], chosen, [], [], led);
};
const middleOf = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 });
const tapped = (reach: readonly Target[], id: string): Target | undefined => {
  const at = middleOf((reach.find((one) => one.id === id) ?? expect.fail(id)).box);
  return tap(reach, at, at);
};
const shownOf = (scene: Scene, showing: Showing | string, state: State) => {
  if (typeof showing === "string") throw new Error(showing);
  const l = layout(scene, PANEL);
  const { apart, marks } = heldOf(scene, state);
  return shownLaid(l, l.height, showing, { apart, led: marks.led, lang: "en" });
};

describe("every picture of angles", () => {
  test.each(angled.map(({ file, scene, states }) => [file, scene, states] as const))(
    "lays %s within the panel, its words clear of each other, and no state moves it",
    (_file, scene, states) => {
      for (const width of ALL) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const ids = new Set<string>();
        for (const state of [dots.start(scene), ...states]) {
          const held = heldOf(scene, state);
          const reach = reachOf(scene, state, width);
          for (const [i, { id, box }] of reach.entries()) {
            const at = `${id} at ${width}`;
            expect(Math.min(box.width, box.height), at).toBeGreaterThanOrEqual(24 - 1e-6);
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

  test("keeps its words off every line of it", { timeout: 60_000 }, () => {
    for (const { file, scene } of angled) {
      for (const width of ALL) {
        const { sides, points, corners, lengths, name, type } = pictureOf(scene, width);
        const lines = new Clear();
        for (const { from, to, stretch } of sides) if (stretch) lines.line([from, to]);
        const words = [
          ...points.map((one) => ({ at: one.label, text: one.name, size: name })),
          ...corners.map((one) => ({ at: one.label, text: one.words, size: type })),
          ...lengths.map((one) => ({ at: one.at, text: one.words, size: type })),
        ];
        for (const { at, text, size } of words) {
          if (text === "") continue;
          const room = roomOf({ el: "text", look: "", x: at.x, y: at.y, size, text } as Text);
          expect(lines.over(room, 0), `${file}: ${text} at ${width}`).toBe(0);
        }
      }
    }
  });

  test("is as tall as a step of a lesson has room for, its row of options under it", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of angled) {
      const asks = scene.plays.has("suppose") ? 470 : 400;
      expect(layout(scene, NARROWEST).height, file).toBeLessThanOrEqual(310);
      expect(layout(scene, 640).height, file).toBeLessThanOrEqual(asks);
    }
  });

  test("is to scale, and each arc turns from one side of its angle to the other", {
    timeout: 60_000,
  }, () => {
    for (const { scene } of angled) {
      const { points, corners, angles } = pictureOf(scene);
      const at = new Map(points.map((one) => [one.name, one.at] as const));
      const given = new Map(angles.points.map((one) => [one.name, one] as const));
      const long = (two: readonly (Point | undefined)[]) => {
        const [a, b] = two as [Point, Point];
        return Math.hypot(b.x - a.x, b.y - a.y);
      };
      const scales = stretchesOf(angles).map((side) => {
        const names = [...side];
        return long(names.map((n) => at.get(n))) / long(names.map((n) => given.get(n)));
      });
      for (const scale of scales) expect(scale).toBeCloseTo(scales[0] as number, 6);
      for (const { at: three, vertex, from, turn } of corners) {
        for (const [name, way] of [
          [three[0], from],
          [three[2], from + turn],
        ] as const) {
          const end = at.get(name as string) as Point;
          const ray = towards(way);
          const far = Math.hypot(end.x - vertex.x, end.y - vertex.y);
          expect((end.x - vertex.x) / far).toBeCloseTo(ray.x, 2);
          expect((end.y - vertex.y) / far).toBeCloseTo(ray.y, 2);
        }
      }
    }
  });

  test("takes the taps its scene plays on a phone, as every lesson's scene does", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of angled) {
      if (file.startsWith("dots-")) continue;
      const { taps } = pictureOf(scene, NARROWEST);
      for (const name of ["prolong", "carry", "tick", "fill"] as const) {
        expect(taps.has(name), `${file} ${name}`).toBe(scene.plays.has(name));
      }
    }
    // Five angles and seven stretches are more than a phone tells apart, so the pen does the work
    // there, and a tap no part of it.
    const dense = named("dots-angles-parallel");
    expect([...pictureOf(dense, NARROWEST).taps]).toEqual([]);
    expect([...pictureOf(dense, 640).taps]).toEqual(["prolong", "carry", "fill"]);
  });
});

describe("a side led on", () => {
  const scene = named("angles-6-key-led");
  const start = dots.start(scene);

  test("is drawn and says so once a tap leads it on, with the point it leads to", () => {
    const before = figuresAt(scene, start);
    expect(textOf(before)).not.toContain("E");
    expect(count(before, "line led")).toBe(0);
    expect(lookOf(partsAt(scene, start), "point:E")).toBe("not drawn yet");
    expect(lookOf(partsAt(scene, start, "ru"), "seg:D-E")).toBe("ещё не проведено");
    const tap = tapped(reachOf(scene, start), "seg:B-D");
    expect(tap?.move).toEqual({ prolong: "BD" });
    const led = reached(scene, { prolong: "BD" });
    const after = figuresAt(scene, led);
    expect(textOf(after)).toContain("E");
    expect(count(after, "line led")).toBe(1);
    expect(lookOf(partsAt(scene, led), "point:E")).toBe("");
    expect(lookOf(partsAt(scene, led), "seg:B-D")).toContain("led on");
    expect(lookOf(partsAt(scene, led, "ru"), "seg:D-E")).toBe("продолжена");
  });

  test("takes no tap on what is not drawn, and says why a side does not lead on", () => {
    expect(reachOf(scene, start).map(({ id }) => id)).not.toContain("seg:D-E");
    expect(reachOf(scene, reached(scene, { prolong: "BD" })).map(({ id }) => id)).toContain(
      "seg:D-E",
    );
    const other = tapped(reachOf(scene, start), "seg:A-B") as Target;
    const words = tapSaid(other, partsAt(scene, start), "nothing-ahead", "ru");
    expect(words).toBe("Эту сторону продолжать некуда.");
    expect(refusalWords(scene, layout(scene, PANEL), "ru")).toContain(words);
  });

  test("is shown by the tutor in green, with its point", () => {
    const shown = shownOf(scene, moveShown(scene, start, solver), start);
    expect(count(shown.over, "line shown")).toBe(1);
    expect(textOf(shown.over)).toEqual(["E"]);
    expect(moveShown(scene, reached(scene, { prolong: "BD" }), solver)).toBe("no-move");
  });
});

describe("an angle carried", () => {
  const scene = named("isosceles-6-key-carry");
  const start = dots.start(scene);

  test("is chosen by a tap and carried by the next, and its number is the learner's", () => {
    const first = tapped(reachOf(scene, start), "angle:EAD");
    expect(first).toMatchObject({ lift: "angle:EAD" });
    expect(count(figuresAt(scene, start, PANEL, "angle:EAD"), "angle-sector chosen")).toBe(1);
    expect(lookOf(partsAt(scene, start, "en", "angle:EAD"), "angle:EAD")).toBe("50°; chosen");
    const chosen = reachOf(scene, start, PANEL, "angle:EAD");
    expect(tapped(chosen, "angle:EAD")).toMatchObject({ lift: "angle:EAD" });
    const next = tapped(chosen, "angle:BEA") as Target;
    expect(next.move).toEqual({ carry: { from: "EAD", to: "BEA" } });
    const carried = reached(scene, next.move as Move);
    const written = textsOf(figuresAt(scene, carried)).filter(({ look }) => look === "written");
    expect(written.map(({ text }) => text)).toEqual(["50°"]);
    expect(lookOf(partsAt(scene, carried), "angle:BEA")).toBe("written 50°");
    expect(tapSaid(next, partsAt(scene, carried), undefined, "en")).toContain("Angle BEA");
  });

  test("brings its letter where its number is not told", () => {
    const lettered = named("dots-angles-carry-led");
    const state = reached(lettered, { prolong: "MN" }, { carry: { from: "BPQ", to: "DQN" } });
    expect(lookOf(partsAt(lettered, state), "angle:DQN")).toBe("written a");
    const shown = shownOf(
      lettered,
      moveShown(lettered, dots.start(lettered), solver),
      dots.start(lettered),
    );
    // The angle stands on a stretch not drawn yet, so the answer draws it too.
    expect(count(shown.over, "line shown")).toBe(2);
    expect(textOf(shown.over)).toEqual(expect.arrayContaining(["M", "N", "a"]));
  });
});

describe("a side ticked", () => {
  const scene = named("isosceles-6-key-sides");

  test("has the learner's tick, and the two that are equal meet the goal", () => {
    const start = dots.start(scene);
    expect(tapped(reachOf(scene, start), "seg:A-B")?.move).toEqual({ tick: "AB" });
    const both = reached(scene, { tick: "AB" }, { tick: "BE" });
    expect(count(figuresAt(scene, both), "tick own")).toBe(2);
    expect(dots.meets(scene, both)).toBe(true);
    expect(lookOf(partsAt(scene, both), "seg:A-B")).toBe("ticked as equal");
    expect(lookOf(partsAt(scene, both, "ru"), "seg:B-E")).toBe("отмечена как равная");
  });

  test("is shown on both sides by the tutor", () => {
    const start = dots.start(scene);
    const shown = shownOf(scene, answerOf(scene, start, solver), start);
    expect(count(shown.over, "tick shown")).toBe(2);
    expect(count(shown.over, "stroke-band shown")).toBe(2);
  });
});

describe("a number written on an angle", () => {
  const scene = named("angles-6-letters-filled");
  const start = dots.start(scene);

  test("takes an angle first, then a number", () => {
    const early = tapped(reachOf(scene, start), "box-24") as Target;
    expect(early.refused).toBe("corner-first");
    const said = tapSaid(early, partsAt(scene, start), early.refused, "en");
    expect(said).toBe("First tap an angle, then a number.");
    expect(refusalWords(scene, layout(scene, PANEL), "en")).toContain(said);
    expect(tapped(reachOf(scene, start), "angle:BCD")?.refused).toBe("known");
    expect(tapped(reachOf(scene, start), "angle:BAC")).toMatchObject({ lift: "angle:BAC" });
    const number = tapped(reachOf(scene, start, PANEL, "angle:BAC"), "box-24");
    expect(number?.move).toEqual({ fill: { at: "BAC", degrees: 24 } });
  });

  test("stands where the letter stood, and is no longer there once let go", () => {
    const [laid] = pictureOf(scene).corners;
    const filled = reached(scene, { fill: { at: "BAC", degrees: 24 } });
    const written = textsOf(figuresAt(scene, filled)).find(({ look }) => look === "written");
    expect(written).toMatchObject({ text: "24°", x: laid?.label.x, y: laid?.label.y });
    expect(textOf(figuresAt(scene, filled))).not.toContain("x");
    expect(textOf(figuresAt(scene, start))).toEqual(expect.arrayContaining(["x", "3x", "96°"]));
  });
});

describe("an option's reading", () => {
  test("lays its angles in one of the picture, and says what they come to beside it", () => {
    const scene = named("angles-6-fork");
    const laid = (...degrees: number[]) =>
      reached(scene, { suppose: { laid: { in: "BCD", degrees } } });
    for (const [degrees, sum] of [
      [[48, 67], "48° + 67° = 115°"],
      [[48, 65], "48° + 65° = 113° < 115°"],
      [[48, 163], "48° + 163° = 211° > 115°"],
      [[115], "115°"],
    ] as const) {
      const figures = figuresAt(scene, laid(...degrees));
      expect(count(figures, "angle-sector supposed")).toBe(degrees.length);
      expect(textOf(figures)).toContain(sum);
      expect(lookOf(partsAt(scene, laid(...degrees)), "angle:BCD")).toContain(sum);
    }
  });

  test("keeps its angles within the panel, however far they turn", () => {
    const scene = named("angles-6-fork");
    for (const width of ALL) {
      const { panel } = pictureOf(scene, width);
      const state = reached(scene, { suppose: { laid: { in: "BCD", degrees: [90, 90, 90, 90] } } });
      for (const one of textsOf(figuresAt(scene, state, width))) {
        if (!/^\d+°$/.test(one.text) || one.look !== "sum-supposed") continue;
        expect(within(roomOf(one), panel), `${one.text} at ${width}`).toBe(true);
      }
    }
  });

  test("keeps every letter and the sum clear of its angles, whatever they come to", () => {
    const scene = named("angles-6-fork");
    for (const width of ALL) {
      const { points } = pictureOf(scene, width);
      for (const degrees of [[48, 67], [48, 163], [90, 90, 90, 90], [170]]) {
        const state = reached(scene, { suppose: { laid: { in: "BCD", degrees } } });
        const figures = figuresAt(scene, state, width);
        const fan = new Clear();
        const sectors = figures.flatMap((one) => {
          if (one.el !== "path" || one.look !== "angle-sector supposed") return [];
          const numbers = [...one.d.matchAll(/-?[\d.]+/g)].map(Number);
          const corners = numbers.flatMap((x, i) => (i % 2 ? [] : [{ x, y: numbers[i + 1] ?? 0 }]));
          fan.line([...corners, corners[0] as Point]);
          return [corners];
        });
        expect(sectors).toHaveLength(degrees.length);
        for (const one of textsOf(figures)) {
          const isSum = one.text.includes("+") && one.look === "sum-supposed";
          if (one.look !== "point-name" && !isSum) continue;
          const at = `${one.text} beside ${degrees} at ${width}`;
          expect(fan.over(roomOf(one), isSum ? 4 : 1), at).toBe(0);
          expect(
            sectors.some((corners) => inside(one, corners)),
            at,
          ).toBe(false);
        }
        // Only a letter that an angle covers steps aside.
        const far = points.filter(({ name }) => name !== "C");
        for (const { name, label } of far) {
          const text = textsOf(figures).find((one) => one.text === name);
          expect(text, name).toMatchObject({ x: label.x, y: label.y });
        }
      }
    }
  });

  test("ticks two sides, with the angles across from them, equal or not", () => {
    const scene = named("isosceles-6-fork");
    const wrong = reached(scene, { suppose: { equal: ["AB", "AC"] } });
    expect(count(figuresAt(scene, wrong), "tick own")).toBe(2);
    expect(textOf(figuresAt(scene, wrong))).toContain("30° ≠ 120°");
    const right = reached(scene, { suppose: { equal: ["AB", "BC"] } });
    expect(textOf(figuresAt(scene, right))).toContain("30° = 30°");
    expect(lookOf(partsAt(scene, right), "angle:BAC")).toBe("30°; across from a side ticked: 30°");
  });
});

describe("what stands on a picture", () => {
  const edited = (
    file: string,
    angles: Record<string, unknown>,
    more: Record<string, unknown> = {},
  ) => {
    const raw = jsonOf(file) as { angles: Record<string, unknown> };
    return sceneOf({ ...raw, ...more, angles: { ...raw.angles, ...angles } });
  };

  test("on a stretch not drawn yet, comes with it", () => {
    const scene = edited("angles-6-key-led", {
      lengths: [
        { side: "DE", length: 34 },
        { side: "BE", length: 73 },
      ],
      equal: [["DE", "AE"]],
    });
    const start = dots.start(scene);
    const texts = textOf(figuresAt(scene, start));
    expect(texts).not.toContain("34");
    expect(texts).not.toContain("73");
    expect(count(figuresAt(scene, start), "tick")).toBe(1);
    expect(lookOf(partsAt(scene, start), "seg:B-E")).toBe("not drawn yet");
    const led = reached(scene, { prolong: "BD" });
    expect(textOf(figuresAt(scene, led))).toEqual(expect.arrayContaining(["34", "73"]));
    expect(count(figuresAt(scene, led), "tick")).toBe(2);
  });

  test("marks a right angle told in a group by its arcs and its number", () => {
    const square = sceneOf({
      angles: {
        points: { A: [0, 0], B: [700, 0], C: [700, 700], D: [0, 700] },
        lines: ["AB", "BC", "CD", "DA"],
        corners: [{ at: "DAB", degrees: 90 }, { at: "BCD" }, { at: "ABC", degrees: 90 }],
        alike: [["DAB", "BCD"]],
      },
    });
    const [told, equal, alone] = pictureOf(square).corners;
    expect([told?.arcs, equal?.arcs, alone?.arcs]).toEqual([2, 2, 0]);
    expect([told?.words, alone?.words]).toEqual(["90°", ""]);
  });

  test("brings the number of the very angle carried", () => {
    const corners = [{ at: "BPQ", letter: "a" }, { at: "APM", degrees: 65 }, { at: "DQN" }];
    const scene = edited("dots-angles-carry-led", { corners });
    const carried = (from: string) =>
      reached(scene, { prolong: "PQ" }, { carry: { from, to: "DQN" } });
    expect(lookOf(partsAt(scene, carried("APM")), "angle:DQN")).toBe("written 65°");
    expect(lookOf(partsAt(scene, carried("BPQ")), "angle:DQN")).toBe("written a");
  });

  test("is laid for a side past a point of its line, asked or ticked by an option", () => {
    // A triangle AXC of equal sides on a line of four points, B between A and C and D past C.
    const angles = {
      points: { A: [0, 520], B: [300, 520], C: [600, 520], D: [800, 520], X: [300, 0] },
      lines: ["ABCD", "AX", "CX"],
      corners: [
        { at: "XAB", degrees: 60 },
        { at: "XCB", degrees: 60 },
      ],
      lengths: [{ side: "AX", length: 10 }],
    };
    const asked = sceneOf({
      angles,
      box: [8, 10],
      operations: { choose: {} },
      goal: { side: "AC" },
    });
    const start = dots.start(asked);
    expect(lookOf(partsAt(asked, start), "seg:A-C")).toBe("asked");
    const told = answerOf(asked, start, solver);
    expect(textOf(shownOf(asked, told, start).over)).toContain("10");
    const forked = sceneOf({ angles, operations: { suppose: {} } });
    const state = reached(forked, { suppose: { equal: ["AC", "CX"] } });
    expect(count(figuresAt(forked, state), "tick own")).toBe(2);
    const { own } = pictureOf(forked).sides.find(({ side }) => side === "AC") ?? expect.fail("AC");
    for (const { at } of pictureOf(forked).points) {
      expect(Math.hypot(at.x - own.x, at.y - own.y)).toBeGreaterThan(9);
    }
  });
});

describe("the answer shown", () => {
  const sumAt = (file: string) => {
    const scene = named(file);
    const start = dots.start(scene);
    return textOf(shownOf(scene, answerOf(scene, start, solver), start).over);
  };
  test("is the number where it is asked, with the sum that gives it", () => {
    expect(sumAt("angles-6-riddle")).toEqual(["130°", "70° + 60° = 130°"]);
    expect(sumAt("isosceles-6-key-half")).toEqual(["50°", "100° ÷ 2 = 50°"]);
    expect(sumAt("isosceles-6-key-rest")).toEqual(["4 cm", "10 − 6 = 4 cm"]);
    // A length that is another's as it stands needs no sum.
    expect(sumAt("isosceles-6-riddle")).toEqual(["9 cm"]);
  });

  test("is refused where a scene asks nothing, or nothing its marks can make", () => {
    const told = named("dots-angles-told-alone");
    expect(answerOf(told, dots.start(told), solver)).toBe("no-goal");
    const riddle = named("angles-6-riddle");
    expect(moveShown(riddle, dots.start(riddle), solver)).toBe("no-move");
    const filled = named("angles-6-letters-filled");
    const shown = shownOf(
      filled,
      moveShown(filled, dots.start(filled), solver),
      dots.start(filled),
    );
    expect(textOf(shown.over)).toContain("24°");
  });

  test("says a sum in words: what is added first, a half turn, parts and many times a number", () => {
    const whole = fraction;
    const worked = (value: number, rest: number, ...terms: [number, number, number?][]) => ({
      value: whole(value),
      rest: whole(rest),
      terms: terms.map(([of, num, den]) => ({ of, by: whole(num, den) })),
    });
    expect(sumOf(worked(110, 180, [70, -1]), "°")).toBe("180° − 70° = 110°");
    expect(sumOf(worked(42, 0, [14, 3]), "°")).toBe("14° + 14° + 14° = 42°");
    expect(sumOf(worked(56, 0, [14, 4]), "°")).toBe("14° × 4 = 56°");
    expect(sumOf(worked(105, 0, [70, 3, 2]), "°")).toBe("70° × 3 ÷ 2 = 105°");
    expect(sumOf(worked(20, 0, [30, -1], [50, 1]), "°")).toBe("50° − 30° = 20°");
    expect(sumOf(worked(70, 0, [70, 1]), "°")).toBeNull();
    expect(sumOf(worked(60, 60), "°")).toBeNull();
  });
});

describe("what a move marks", () => {
  test("is a part the panel lays", () => {
    const moves: [string, Move, string[]][] = [
      ["angles-6-key-led", { prolong: "BD" }, ["seg:B-D"]],
      ["isosceles-6-key-sides", { tick: "AB" }, ["seg:A-B"]],
      ["isosceles-6-key-carry", { carry: { from: "EAD", to: "BEA" } }, ["angle:EAD", "angle:BEA"]],
      ["angles-6-letters-filled", { fill: { at: "BAC", degrees: 24 } }, ["angle:BAC", "box-24"]],
      ["angles-6-fork", { suppose: { laid: { in: "BCD", degrees: [48, 67] } } }, ["angle:BCD"]],
      ["isosceles-6-fork", { suppose: { equal: ["AB", "BC"] } }, ["seg:A-B", "seg:B-C"]],
    ];
    for (const [file, move, ids] of moves) {
      expect(movedParts({ move })).toEqual(ids);
      const laid = kindParts(named(file)).map(({ id }) => id);
      for (const id of ids) expect(laid).toContain(id);
    }
  });

  test("is found whichever side of an angle is named first", () => {
    const laid = pictureOf(named("angles-6-fork"));
    expect(cornerLaid(laid, "DCB")).toBe(cornerLaid(laid, "BCD"));
    // An angle the scene does not mark is laid where an option's equal sides may show it.
    expect(cornerLaid(laid, "ACB")?.marked).toBe(false);
    expect(cornerLaid(laid, "ABD")).toBeUndefined();
  });

  test("is refused in words of both languages, and another kind's refusal is not its own", () => {
    for (const code of ["nothing-ahead", "led", "not-led", "no-angle", "known", "not-equal"]) {
      const [en, ru] = [angleRefusal(code, "en"), angleRefusal(code, "ru")];
      expect(en).toMatch(/^[A-Z].*\.$/);
      expect(ru).toMatch(/^[А-Я].*\.$/);
    }
    expect(angleRefusal("taken", "en")).toBeUndefined();
  });
});
