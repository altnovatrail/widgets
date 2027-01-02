// The pictures that take the whole flat panel of cells: every state their vectors' moves reach
// within the panel a lesson's stages leave on a phone and an iPad, its buttons a finger's size and
// clear of each other, no text over another, and nothing moved by a state or a language; what each
// state writes; the parts a move acts on; and the words, in both languages, of a refusal.
import { describe, expect, test } from "vitest";
import { aloneNames } from "../../kinds/cells/alone.ts";
import { aloneOf } from "../../kinds/cells/aloneParts.ts";
import { corners } from "../../kinds/cells/bounce.ts";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { overlap } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { bounceMoveParts, MIRROR_MS, RUN_MS } from "./aloneBounce.ts";
import { buttonRow } from "./alonePicture.ts";
import { GLIDE_MS } from "./alonePinwheel.ts";
import { PULL_MS } from "./alonePull.ts";
import { aloneRefusals, hundredths, percents, signed } from "./aloneText.ts";
import { flatVectors, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import { pictureMotion, pictureMoveParts, pictureSaid } from "./flatAlone.ts";
import { refusesTap, tapOn, targets } from "./flatGesture.ts";
import { moveParts } from "./flatShowing.ts";
import { flatTapSaid, type Language, refusal } from "./text.ts";

/** A phone's narrowest panel, the briefs' one, the test host's and the widest paper's. */
const WIDTHS = [288, PANEL, PAGE_WIDTH, 800] as const;
/** The most a panel takes beside a fork's words, on a phone and an iPad, and where it is tapped. */
const TALLEST = { phone: 350, ipad: 470 } as const;
const TAPPED = 510;
const LANGUAGES: readonly Language[] = ["en", "ru"];

const pictured = flatVectors.filter(({ scene }) => aloneOf(scene) !== undefined);

/** The states a few moves reach from a scene's start, and those its suppositions lay. */
function reached(scene: Scene): readonly State[] {
  const supposed: Record<string, readonly Move[]> = {
    strips: [
      [6, 9],
      [7, 13],
      [12, 117],
    ].map((suppose) => ({ strips: { suppose } })),
    pinwheel: ["frame", "triangles", "slant"].map((suppose) => ({ pinwheel: { suppose } })),
    pull: [
      [100, 100],
      [-50, 100],
      [100, -50],
      [-50, -50],
    ].map((suppose) => ({ pull: { suppose } })),
    bounce: corners.map((suppose) => ({ bounce: { suppose } })),
    // Two squares of every board: too few shots, and pots that touch.
    shots: [["A1"], ["A1", "A2"]].map((suppose) => ({ shots: { suppose } })),
  };
  const all = new Map<string, State>();
  const add = (state: State) => all.set(JSON.stringify(state), state);
  add(kind.start(scene));
  for (let round = 0; round < 4; round += 1) {
    for (const state of [...all.values()].slice(0, 60)) {
      for (const move of kind.moves(scene, state)) {
        const played = kind.play(scene, state, move, { version: 0, seed: "0" });
        if (played.ok) add(played.state);
      }
    }
  }
  const { name } = aloneOf(scene) as { name: string };
  const boxes = scene.operations.some(
    ({ options }) => (options as { readonly tap?: string }).tap === "box",
  );
  for (const move of boxes ? [] : (supposed[name] ?? [])) add(stateAfter(scene, move));
  return [...all.values()];
}

/** The texts a state writes on the picture, without the words of the buttons. */
const written = (scene: Scene, state: State, lang: Language = "en", width = PANEL) =>
  (flatLayout(scene, width).picture?.shown(state, lang) ?? []).flatMap((drawn) =>
    drawn.el === "text" && !drawn.look.startsWith("pic-button") ? [drawn.text] : [],
  );

/** The state the taps on parts lead to, each taken by the rules. */
function tappedOn(scene: Scene, ...ids: readonly string[]): State {
  const l = flatLayout(scene, PANEL);
  return ids.reduce((state, id) => {
    const target = targets(scene, l, state).find((t) => t.id === id);
    if (target === undefined) throw new Error(`no target ${id}`);
    return stateAfterFrom(scene, state, tapOn(target, null).move as Move);
  }, kind.start(scene));
}

function stateAfterFrom(scene: Scene, state: State, move: Move): State {
  const played = kind.play(scene, state, move, { version: 0, seed: "0" });
  if (!played.ok) throw new Error(played.reason);
  return played.state;
}

describe("every scene with a picture of its own", () => {
  test("keeps its parts, its figures and its words in the panel, clear of each other", {
    timeout: 120_000,
  }, () => {
    expect(pictured.length).toBeGreaterThan(20);
    for (const { file, scene } of pictured) {
      for (const width of WIDTHS) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        expect(l.height, `${file} at ${width}`).toBeLessThanOrEqual(
          l.device === "ipad" && parts(scene).some(({ id }) => id === "pair-1")
            ? TAPPED
            : TALLEST[l.device],
        );
        expect(l.cells).toEqual([]);
        expect(refusesTap(scene, l)).toBe(true);
        for (const state of reached(scene)) {
          const said = `${file} at ${width}: ${JSON.stringify(state)}`;
          for (const lang of LANGUAGES) {
            const figures = l.picture?.shown(state, lang) ?? [];
            const texts: [string, Box][] = [];
            for (const drawn of figures) {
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
            const laid = flatParts(scene, state, l, lang);
            expect(new Set(laid.map(({ id }) => id)).size).toBe(laid.length);
            for (const part of laid) {
              expect(within(part.box, panel), `${said} ${part.id}`).toBe(true);
              expect(part.label).not.toBe("");
            }
          }
          const taps = targets(scene, l, state);
          for (const [i, { id, box }] of taps.entries()) {
            expect(Math.min(box.width, box.height), `${said} ${id}`).toBeGreaterThanOrEqual(24);
            for (const other of taps.slice(i + 1)) {
              expect(overlap(box, other.box), `${said}: ${id} and ${other.id}`).toBe(false);
            }
          }
          expect(taps.map(({ id, box }) => [id, box])).toEqual(
            targets(scene, l).map(({ id, box }) => [id, box]),
          );
        }
      }
    }
  });

  test("draws a button faint where the rules refuse its move now, and only there", {
    timeout: 60_000,
  }, () => {
    let faint = 0;
    for (const { file, scene } of pictured) {
      const l = flatLayout(scene, PANEL);
      for (const state of reached(scene)) {
        const buttons = (l.picture?.shown(state, "en") ?? []).filter(
          (drawn) => drawn.el === "rect" && drawn.look.startsWith("pic-button"),
        );
        for (const target of targets(scene, l, state)) {
          const button = buttons
            .map((drawn) => ({ drawn, at: bounds(drawn) }))
            .find(({ at }) => at.x0 === target.box.x && at.y0 === target.box.y);
          // The corner is tapped on the picture too, and the pair chosen says so in place.
          if (button === undefined || button.drawn.look.endsWith("chosen")) continue;
          const move = tapOn(target, null).move as Move;
          const played = kind.play(scene, state, move, { version: 0, seed: "0" });
          const off = button.drawn.look.endsWith(" off");
          expect(off, `${file} ${target.id}: ${JSON.stringify(state)}`).toBe(!played.ok);
          faint += off ? 1 : 0;
        }
      }
    }
    expect(faint).toBeGreaterThan(20);
  });
});

describe("a rectangle with strips", () => {
  const key = named("into-a-product-6-key");
  const fork = named("into-a-product-6-fork");

  test("writes what the learner has come to, and no more", () => {
    const start = ["?", "?", "1", "1", "Without the corner: 76", "Not to scale"];
    expect(written(key, kind.start(key))).toEqual(start);
    const corner = tappedOn(key, "corner");
    expect(written(key, corner)).toEqual([
      ...["?", "?", "1", "1", "?", "?", "Without the corner: 76", "76 + 1 = 77", "Not to scale"],
    ]);
    const bed = stateAfter(
      key,
      { strips: { corner: "on" } },
      { strips: { sides: [7, 11] } },
      { strips: { strip: "off" } },
    );
    expect(written(key, bed).slice(0, 4)).toEqual(["10", "6", "11", "7"]);
    // A scene that does not count leaves the sum to the learner.
    expect(written(fork, tappedOn(fork, "turn-corner"), "ru")).toContain("87 + уголок");
  });

  test("tries an option against what is told, in the panel's own sum", () => {
    const tried = (...suppose: number[]) =>
      written(fork, stateAfter(fork, { strips: { suppose } }));
    expect(tried(6, 9)).toContain("6 × 9 + 2 × 6 + 2 × 9 = 84");
    expect(tried(7, 13)).toContain("7 × 13 + 2 × 7 + 2 × 13 = 131");
    expect(tried(11, 5)).toContain("5 × 11 + 2 × 5 + 2 × 11 = 87");
    expect(written(key, stateAfter(key, { strips: { suppose: [6, 10] } }))).toContain(
      "6 × 10 + 6 + 10 = 76",
    );
  });

  test("is played by its buttons, the pairs of factors among them", () => {
    const sides = named("into-a-product-6-sides");
    const done = tappedOn(sides, "turn-corner", "pair-1", "pair-7", "turn-strip");
    expect(done.strips).toEqual({ corner: true, sides: [7, 17], off: true });
    const l = flatLayout(sides, PANEL);
    const looks = (state: State) =>
      new Map(flatParts(sides, state, l, "en").map(({ id, label, look }) => [id, [label, look]]));
    expect(looks(kind.start(sides)).get("across")).toEqual(["the side across", "not told"]);
    expect(looks(done).get("across")).toEqual([
      "the side across",
      "of the whole 17, of the rectangle inside 16",
    ]);
    expect(looks(done).get("pair-7")).toEqual(["sides of 7 and 17", "chosen"]);
    expect(looks(done).get("strip-right")).toEqual(["the strip at the right", "off"]);
    expect(tappedOn(sides, "turn-corner", "corner").strips).toEqual({ corner: false, off: false });
  });
});

describe("a slanting square", () => {
  const key = named("right-triangle-6-key");
  const fork = named("right-triangle-6-fork");
  const counted = (scene: Scene, suppose: string) =>
    written(scene, stateAfter(scene, { pinwheel: { suppose } })).filter((text) =>
      text.includes("="),
    );

  test("writes an area only where a supposition counts it", () => {
    expect(written(key, kind.start(key))).toEqual(["3", "5"]);
    expect(written(key, tappedOn(key, "lay-triangles", "move-triangles"))).toEqual([
      ...["3", "5", "3", "5"],
    ]);
    expect(["frame", "triangles", "slant"].map((area) => counted(key, area))).toEqual([
      ["8 × 8 = 64"],
      ["2 × 15 = 30"],
      ["64 − 30 = 34"],
    ]);
    expect(["frame", "triangles", "slant"].map((area) => counted(fork, area))).toEqual([
      ["9 × 9 = 81"],
      ["4 × 7 = 28"],
      ["28 + 25 = 53"],
    ]);
  });

  test("gives nothing of the legs the scene asks, neither a number nor the drawing's own sides", () => {
    const legs = named("right-triangle-6-legs");
    const hole = named("right-triangle-6-hole");
    const moved = tappedOn(legs, "move-triangles");
    for (const state of [
      kind.start(legs),
      moved,
      stateAfter(legs, { pinwheel: { suppose: "slant" } }),
    ]) {
      expect(written(legs, state)).toEqual([
        ...["?", "?", "?", "?", "9", "Slanting square: 41", "Not to scale"],
      ]);
    }
    expect(written(hole, kind.start(hole), "ru")).toEqual([
      ...["?", "?", "1 × 1", "Косой квадрат: 25", "Не в масштабе"],
    ]);
    const box = (scene: Scene, id: string) =>
      flatParts(scene, moved, flatLayout(scene, PANEL), "en").find((part) => part.id === id)?.box;
    const other = read({
      ...{ sheet: { rows: 1, cols: 1 }, view: "flat" },
      operations: { pinwheel: { frame: 13, slant: 89, triangles: "outside" } },
    });
    expect(box(other, "square-long")).toEqual(box(legs, "square-long"));
    const slant = flatParts(legs, moved, flatLayout(legs, PANEL), "en")[0];
    expect(slant?.look).toBe("Slanting square: 41, in a frame of side 9");
  });

  test("leaves the squares on the legs in its place once two triangles are moved", () => {
    for (const scene of [key, fork]) {
      const l = flatLayout(scene, PANEL);
      const moved = tappedOn(scene, "lay-triangles", "move-triangles");
      const at = new Map(flatParts(scene, moved, l, "en").map((p) => [p.id, p.box]));
      const [short, long] = [at.get("square-short"), at.get("square-long")] as [Box, Box];
      const unit = l.picture === null ? 0 : (at.get("slant") as Box).width;
      const [a, b] = scene === key ? [3, 5] : [2, 7];
      expect(short.width / unit).toBeCloseTo(a / (a + b), 6);
      expect(long.width / unit).toBeCloseTo(b / (a + b), 6);
      expect(overlap(short, long)).toBe(false);
      for (const n of [1, 2, 3, 4]) {
        const triangle = at.get(`triangle-${n}`) as Box;
        // Round the square the triangles leave the two squares bare; within it they fill them.
        const bare = !overlap(triangle, short) && !overlap(triangle, long);
        expect(bare, `triangle ${n}`).toBe(scene === key);
      }
    }
  });

  test("glides its two triangles, and only them", () => {
    const l = flatLayout(key, PANEL);
    const laid = tappedOn(key, "lay-triangles");
    const moved = tappedOn(key, "lay-triangles", "move-triangles");
    expect(pictureMotion(key, laid, moved)).toBe(GLIDE_MS);
    expect(pictureMotion(key, kind.start(key), laid)).toBe(0);
    // Taken away or laid back at once, they have nothing left to glide.
    expect(pictureMotion(key, moved, kind.start(key))).toBe(0);
    const cut = named("right-triangle-6-fork");
    const apart = tappedOn(cut, "lay-triangles", "move-triangles");
    expect(pictureMotion(cut, apart, tappedOn(cut, "lay-triangles"))).toBe(GLIDE_MS);
    expect(pictureMotion(cut, apart, kind.start(cut))).toBe(0);
    const triangles = (share: number) =>
      (l.picture?.shown(moved, "en", { state: laid, share }) ?? [])
        .filter(({ look }) => look.startsWith("pic-triangle"))
        .map(bounds);
    const [start, half, end] = [triangles(0), triangles(0.5), triangles(1)];
    expect(half.slice(0, 2)).toEqual(start.slice(0, 2));
    for (const i of [2, 3]) {
      const [from, at, to] = [start[i], half[i], end[i]].map((b) => b?.x0 ?? 0) as [
        number,
        number,
        number,
      ];
      expect((at - from) * (to - at)).toBeGreaterThan(0);
    }
  });
});

describe("a square pulled", () => {
  const key = named("percents-6-key");

  test("grows from its first outline by its percents, and writes what it covers where it counts", () => {
    const l = flatLayout(key, PANEL);
    const pulled = tappedOn(key, ...Array(5).fill("across-more"), ...Array(4).fill("up-less"));
    const at = new Map(flatParts(key, pulled, l, "en").map((p) => [p.id, p]));
    const [now, first] = [at.get("rectangle")?.box, at.get("outline")?.box] as [Box, Box];
    expect(now.width / first.width).toBeCloseTo(1.5, 9);
    expect(now.height / first.height).toBeCloseTo(0.6, 9);
    expect(at.get("rectangle")?.look).toBe("Covers 90 of 100");
    expect(at.get("up-less")?.label).toBe("Pull the side up by −10\u00a0%");
    expect(written(key, pulled, "ru")).toEqual([
      ...["150\u00a0%", "60\u00a0%", "Накрывает 90 из 100", "+50\u00a0%", "−40\u00a0%"],
    ]);
    const riddle = named("percents-6-riddle");
    expect(written(riddle, tappedOn(riddle, "across-more", "up-less"))).toContain(
      "Covers ? of 100",
    );
  });

  test("moves a side from where it was", () => {
    const l = flatLayout(key, PANEL);
    const [before, after] = [kind.start(key), tappedOn(key, "across-more")];
    expect(pictureMotion(key, before, after)).toBe(PULL_MS);
    expect(pictureMotion(key, after, after)).toBe(0);
    const wide = (share: number) => {
      const [drawn] = l.picture?.shown(after, "en", { state: before, share }) ?? [];
      return drawn?.el === "rect" ? drawn.width : 0;
    };
    expect(wide(0)).toBeCloseTo(112, 9);
    expect(wide(0.5)).toBeCloseTo(112 * 1.05, 9);
    expect(wide(1)).toBeCloseTo(112 * 1.1, 9);
  });

  test("writes hundredths by the language, and a change with its sign", () => {
    expect([9000, 11_025, 10_450, 101, 25].map((n) => hundredths(n, "ru"))).toEqual([
      ...["90", "110,25", "104,5", "1,01", "0,25"],
    ]);
    expect(hundredths(11_025, "en")).toBe("110.25");
    expect([percents(150), signed(10), signed(-5), signed(0)]).toEqual([
      ...["150\u00a0%", "+10\u00a0%", "−5\u00a0%", "0\u00a0%"],
    ]);
  });
});

describe("a triangle of small ones", () => {
  const key = named("colourings-6-key-lay");

  test("is painted by taps within each small triangle, one or all alike", () => {
    const paint = named("colourings-6-key-paint");
    const one = tappedOn(paint, "B2", "D7", "B2");
    expect(one.triangles).toEqual({ painted: ["D7"], laid: [] });
    expect(written(paint, one)).toEqual([]);
    const alike = named("colourings-6-key-alike");
    expect(written(alike, tappedOn(alike, "B2"))).toEqual(["Painted: 6 · Bare: 10"]);
    const l = flatLayout(paint, PANEL);
    const [first, second] = targets(paint, l).filter(({ id }) => id === "B1" || id === "B2");
    // A tap's box keeps within its triangle, so that none paints the neighbour.
    const [a, b] = [first?.box, second?.box] as [Box, Box];
    expect(a.y + a.height).toBeGreaterThan(b.y + b.height);
    expect(a.x + a.width).toBeLessThan(b.x + b.width);
  });

  test("lays a diamond and takes it off by a tap on one place, and counts what it covers", () => {
    const two = tappedOn(key, "side-B1-C2", "side-C3-C4");
    expect(written(key, two)).toEqual(["Diamonds: 4", "Under them: painted 4, bare 4"]);
    const back = tappedOn(key, "side-B1-C2", "side-C3-C4", "side-B1-C2");
    expect(back.triangles).toEqual({ painted: [], laid: [["C3", "C4"]] });
    const l = flatLayout(key, PANEL);
    const looks = new Map(flatParts(key, two, l, "en").map(({ id, look }) => [id, look]));
    expect(looks.get("B1")).toBe("stands on a side, painted, under a diamond");
    expect(looks.get("D4")).toBe("hangs");
    expect(looks.get("side-B1-C2")).toBe("a diamond over it");
    const dots = (state: State) =>
      (l.picture?.shown(state, "en") ?? []).filter(({ look }) => look === "pic-dot").length;
    expect(dots(kind.start(key))).toBe(12);
    // A diamond more leaves no dot on any side of the two it covers.
    expect(dots(two)).toBeLessThan(dots(back));
    expect(written(named("colourings-6-riddle"), kind.start(named("colourings-6-riddle")))).toEqual(
      [],
    );
  });
});

describe("a table with a ball", () => {
  const key = named("symmetry-6-key");

  test("keeps the ball on the line square by square, bent in the table and straight over its sheets", () => {
    const l = flatLayout(key, PANEL);
    const at = (state: State) =>
      new Map(flatParts(key, state, l, "en").map((part) => [part.id, part]));
    const bent = at(tappedOn(key, ...Array<string>(6).fill("run")));
    expect(bent.get("ball")?.box).toEqual(bent.get("upper-left")?.box);
    expect(bent.get("ball")?.look).toBe("Bounces: 5 · Squares: 10");
    expect(bent.get("upper-left")?.look).toBe("the ball is in it");
    expect(bent.get("lower-left")?.look).toBe("the ball starts here");
    const straight = at(tappedOn(key, "run", ...Array<string>(5).fill("unfold")));
    const way = straight.get("way");
    expect(way?.look).toBe("straight over the mirrored tables");
    expect(way?.box.width).toBeCloseTo(way?.box.height as number, 6);
    // The corner it ends in is not told: the learner reads it off the sides' colours.
    expect(straight.get("upper-left")?.look).toBe("");
    expect(straight.get("upper-left")?.box).toEqual(straight.get("ball")?.box);
    const told = stateAfter(key, { bounce: { suppose: "upper-right" } });
    expect(at(told).get("upper-right")?.look).toBe("supposed");
    expect(written(named("symmetry-6-riddle"), kind.start(named("symmetry-6-riddle")))).toEqual([]);
  });

  test("ends the straight way at the corner whose sides carry the table's own colours", () => {
    for (const [file, corner] of [
      ["symmetry-6-key", "upper-left"],
      ["symmetry-6-fork", "lower-right"],
      ["cells-bounce-from-above", "upper-left"],
    ] as const) {
      const scene = named(file);
      const l = flatLayout(scene, PANEL);
      let state = tappedOn(scene, "run");
      for (;;) {
        const played = kind.play(
          ...[scene, state, { bounce: { unfold: "on" } } as Move, { version: 0, seed: "0" }],
        );
        if (!played.ok) break;
        state = played.state;
      }
      const figures = l.picture?.shown(state, "en") ?? [];
      const ball = bounds(figures.find(({ look }) => look === "pic-ball") as never);
      const [x, y] = [(ball.x0 + ball.x1) / 2, (ball.y0 + ball.y1) / 2];
      const meets = (look: string): boolean =>
        figures
          .filter((drawn) => drawn.look === look)
          .map(bounds)
          .some((b) => x > b.x0 - 3 && x < b.x1 + 3 && y > b.y0 - 3 && y < b.y1 + 3);
      expect([meets("pic-upper"), meets("pic-right")], file).toEqual([
        corner.startsWith("upper"),
        corner.endsWith("right"),
      ]);
    }
  });

  test("runs to the next side, and is mirrored by shrinking and then straightening", () => {
    const l = flatLayout(key, PANEL);
    const [start, one] = [kind.start(key), tappedOn(key, "run")];
    const two = tappedOn(key, "run", "unfold");
    const back = tappedOn(key, "run", "unfold", "back");
    expect(pictureMotion(key, start, one)).toBe(RUN_MS);
    expect(pictureMotion(key, one, two)).toBe(MIRROR_MS);
    expect(pictureMotion(key, two, back)).toBe(MIRROR_MS);
    expect(pictureMotion(key, one, one)).toBe(0);
    const supposed = stateAfter(key, { bounce: { suppose: "upper-left" } });
    expect(pictureMotion(key, one, supposed)).toBe(0);
    // The ball of one bounce starts from its corner once a supposition is let go, not backwards.
    const riddle = named("symmetry-6-riddle");
    const tried = stateAfter(riddle, { bounce: { suppose: "upper-left" } });
    const anew = stateAfterFrom(riddle, tried, { bounce: { run: "on" } });
    expect(pictureMotion(riddle, tried, anew)).toBe(0);
    expect(pictureMotion(key, { ...start, bounce: null }, one)).toBe(0);
    const panel = { x: 0, y: 0, width: PANEL, height: l.height };
    const shown = (share: number) => l.picture?.shown(two, "en", { state: one, share }) ?? [];
    for (let share = 0; share <= 1; share += 0.05) {
      for (const drawn of shown(share)) {
        const { x0, y0, x1, y1 } = bounds(drawn);
        const box = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
        expect(within(box, panel), `${drawn.look} at ${share}`).toBe(true);
      }
    }
    const sheets = (share: number) => shown(share).filter(({ look }) => look === "pic-face").length;
    expect([sheets(0), sheets(0.4), sheets(1)]).toEqual([1, 1, 2]);
    expect(bounceMoveParts({})).toEqual([]);
  });
});

describe("a board of shots", () => {
  const key = named("sure-to-get-6-key");

  test("shows a ship that still fits only once as many shots stand as are enough", () => {
    const four = tappedOn(key, "A1", "B2", "C3", "D4");
    expect(written(key, four)).toEqual(["Shots: 4"]);
    const five = tappedOn(key, "A1", "B2", "C3", "D4", "D1");
    expect(written(key, five, "ru")).toEqual(["Выстрелов: 5", "Здесь корабль ещё поместится"]);
    const ship = flatParts(key, five, flatLayout(key, PANEL), "en").filter(({ look }) =>
      look.includes("a ship still fits here"),
    );
    expect(ship.map(({ id }) => id)).toEqual(["A2", "A3", "A4"]);
    expect(ship[0]?.look).toBe("in the box from A1, a ship still fits here");
    expect(written(key, tappedOn(key, "A3", "B2", "C1", "C4", "D3"))).toContain(
      "No ship fits any more",
    );
    // An option is tried whole, however few its shots.
    expect(written(key, stateAfter(key, { shots: { suppose: ["A1"] } }))).toContain(
      "Here a ship still fits",
    );
  });

  test("outlines a ship round a corner, its notch where the fourth square is not its own", () => {
    const board = named("sure-to-get-6-round-a-corner");
    const outline = (...suppose: string[]) =>
      flatLayout(board, PANEL)
        .picture?.shown(stateAfter(board, { shots: { suppose } }), "en")
        .find(({ look }) => look === "pic-ship");
    for (const left of ["A1", "A2", "B1", "B2"]) {
      const rest = ["A", "B", "C", "D"].flatMap((row) => [1, 2, 3, 4].map((n) => `${row}${n}`));
      const open = ["A1", "A2", "B1", "B2"].filter((cell) => cell !== left);
      const drawn = outline(...rest.filter((cell) => !open.includes(cell)));
      if (drawn?.el !== "path") throw new Error("no ship");
      expect(drawn.d.split("L")).toHaveLength(6);
      const points = drawn.d
        .slice(1, -1)
        .split("L")
        .map((point) => point.split(" ").map(Number) as [number, number]);
      // Round the outline no side slants, and the area is that of three squares drawn in a little.
      points.forEach(([x, y], i) => {
        const [x1, y1] = points[(i + 1) % points.length] as [number, number];
        expect(Math.min(Math.abs(x - x1), Math.abs(y - y1)), left).toBeLessThan(1e-6);
      });
    }
  });

  test("joins pots that touch and refuses none, and lays and turns a box by taps", () => {
    const pots = named("sure-to-get-6-fork");
    const close = tappedOn(pots, "A1", "B2", "C5");
    expect(written(pots, close)).toEqual(["Pots: 3"]);
    const looks = (scene: Scene, state: State) =>
      new Map(
        flatParts(scene, state, flatLayout(scene, PANEL), "en").map(({ id, look }) => [id, look]),
      );
    expect(looks(pots, close).get("B2")).toBe("a pot, touches another");
    expect(looks(pots, close).get("C5")).toBe("a pot");
    const boxes = named("sure-to-get-6-key-boxes");
    const turned = tappedOn(boxes, "B2", "B3");
    expect(written(boxes, turned, "ru")).toEqual(["Рамок: 1"]);
    expect(looks(boxes, turned).get("D2")).toBe("in the box from B2");
    expect(written(boxes, tappedOn(boxes, "B2", "B3", "C2"), "ru")).toEqual(["Рамок: 0"]);
  });
});

describe("the panel of a picture", () => {
  test("names the parts a move acts on, each laid in the state after it", () => {
    for (const [file, before, move, ids] of [
      ["into-a-product-6-key", [], { strips: { corner: "on" } }, ["corner"]],
      [
        "into-a-product-6-key",
        [{ strips: { corner: "on" } }],
        { strips: { sides: [7, 11] } },
        ["across", "up"],
      ],
      ["into-a-product-6-key", [], { strips: { suppose: [6, 10] } }, []],
      ["right-triangle-6-key", [], { pinwheel: { lay: "on" } }, ["slant"]],
      [
        "right-triangle-6-key",
        [{ pinwheel: { lay: "on" } }],
        { pinwheel: { move: "on" } },
        ["triangle-1", "triangle-2"],
      ],
      ["right-triangle-6-key", [], { pinwheel: { suppose: "slant" } }, []],
      ["percents-6-key", [], { pull: { side: "up", by: 10 } }, ["up"]],
      ["percents-6-key", [], { pull: { suppose: [10, 10] } }, []],
      ["colourings-6-key-paint", [], { triangles: { paint: "B2" } }, ["B2"]],
      ["colourings-6-riddle", [], { triangles: { lay: ["A1", "B2"] } }, ["A1", "B2"]],
      ["symmetry-6-key", [], { bounce: { run: "on" } }, ["ball"]],
      ["symmetry-6-key", [], { bounce: { suppose: "upper-left" } }, ["upper-left"]],
      ["sure-to-get-6-key", [], { shots: { mark: "A1" } }, ["A1"]],
      ["sure-to-get-6-key-boxes", [], { shots: { box: "B2" } }, ["B2"]],
      ["sure-to-get-6-riddle", [], { shots: { suppose: ["A3", "A6"] } }, ["A3", "A6"]],
    ] as const) {
      const scene = named(file);
      expect(moveParts(scene, move as Move)).toEqual(ids);
      const after = stateAfter(scene, ...([...before, move] as Move[]));
      const laid = flatParts(scene, after, flatLayout(scene, PANEL), "en").map(({ id }) => id);
      expect(laid).toEqual(expect.arrayContaining([...ids]));
    }
    expect(pictureMoveParts("strips", { strip: "off" })).toEqual(["strip-right", "strip-bottom"]);
    expect(pictureMoveParts("step", { to: "A1" })).toBeUndefined();
    expect(pictureMoveParts("toString", {})).toBeUndefined();
  });

  test("says what it is, and why the rules refused a move, in both languages", {
    timeout: 60_000,
  }, () => {
    for (const lang of LANGUAGES) {
      const general = refusal("no-such-reason", lang);
      for (const name of aloneNames) {
        const scene = pictured.find((v) => aloneOf(v.scene)?.name === name)?.scene as Scene;
        expect(pictureSaid(scene, lang)?.panel).not.toBe("");
        expect(pictureSaid(scene, lang)?.refusals).toEqual(aloneRefusals(name, lang));
      }
      // Every refusal a tap may bring has words of its own.
      for (const { file, scene } of pictured) {
        const l = flatLayout(scene, PANEL);
        for (const state of reached(scene)) {
          for (const target of targets(scene, l, state)) {
            const { move } = tapOn(target, null);
            const played = kind.play(scene, state, move as Move, { version: 0, seed: "0" });
            if (played.ok) continue;
            const said = flatTapSaid({ move: move as never }, "", played.reason, lang);
            expect(said, `${file} ${target.id}: ${played.reason}`).not.toBe(general);
          }
        }
      }
    }
    expect(refusal("no-rest", "ru", "strips")).toBe(
      "Сторона станет 0: внутри ничего не останется.",
    );
    expect(pictureSaid(named("positions-key"), "en")).toBeUndefined();
    expect(pictureMotion(named("positions-key"), { marks: {} }, { marks: {} })).toBe(0);
  });

  test("shares the width among buttons whose words are longer than it", () => {
    const long = ["a button of very many words indeed, more than a phone has room for"];
    const { boxes } = buttonRow([long, long, ["short"]], 288, 0, "phone", 9);
    expect(boxes.every((b) => b.x >= 9 && b.x + b.width <= 279)).toBe(true);
    expect((boxes[0] as Box).width).toBe((boxes[1] as Box).width);
    expect(overlap(boxes[1] as Box, boxes[2] as Box)).toBe(false);
  });
});
