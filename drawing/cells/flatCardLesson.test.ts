// The lesson of mirrors and turns of grade 2 on the flat panel of cells, in both its languages: the
// key's fourth step played by taps to the state it compares, each wrong lie of the card on the way
// and a tap on a picture refused in the panel's words; the fork's three turns; the riddle's guess
// and the box that takes none; the four tasks solved alone, each acted out by taps; and what every
// picture says, within the length of a part's label.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { flatVectors, middle, named, PANEL, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { refusesTap, tap, targets } from "./flatGesture.ts";
import { HELD_NONE } from "./flatPieces.ts";
import { flatTapRefused, flatTapSaid } from "./text.ts";

/** The longest a part's label is, by the widget protocol's schema. */
const LABEL = 200;

/** Plays the taps on the parts of a scene from its start, as the learner does: each state after. */
function taps(scene: Scene, ids: readonly string[], width = PANEL): readonly State[] {
  const l = flatLayout(scene, width);
  let state = kind.start(scene);
  return ids.map((id) => {
    const box = targets(scene, l, state).find((t) => t.id === id)?.box;
    if (box === undefined) throw new Error(`no target ${id}`);
    const at = { x: box.x + box.width / 4, y: box.y + box.height / 2 };
    const move = tap(scene, l, at, at, null, { state, held: HELD_NONE })?.move as Move;
    const played = kind.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(`${id}: ${played.reason}`);
    state = played.state;
    return state;
  });
}

const last = (scene: Scene, ids: readonly string[], width?: number): State =>
  taps(scene, ids, width).at(-1) ?? kind.start(scene);

describe.each(["", "-ru"])("the key's fourth step%s", (lang) => {
  const scene = named(`mirror-and-turn-2-key-mirror${lang}`);
  const lies = (turn: number, mirrored: boolean) => ({
    marks: { A1: { color: "yellow" } },
    card: { turn, mirrored },
    option: null,
  });

  test("is one tap on the mirror, to the state the step compares, at each width", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const state = last(scene, ["mirror"], width);
      expect(state).toEqual(lies(0, true));
      expect(kind.meets(scene, state)).toBe(true);
    }
    expect(kind.meets(scene, kind.start(scene))).toBe(false);
  });

  test("meets nothing at any other way the card lies, and each leads on to the right one", () => {
    const turned = (n: number) => Array.from({ length: n }, () => "turn");
    for (const n of [1, 2, 3]) {
      const plain = last(scene, turned(n));
      expect(plain).toEqual(lies(n, false));
      expect(kind.meets(scene, plain)).toBe(false);
      const both = last(scene, ["mirror", ...turned(n)]);
      expect(both).toEqual(lies(n, true));
      expect(kind.meets(scene, both)).toBe(false);
      expect(kind.meets(scene, last(scene, ["mirror", ...turned(4)]))).toBe(true);
      expect(kind.meets(scene, last(scene, [...turned(4), "mirror"]))).toBe(true);
    }
    // A mirror after a half turn lays the card as a mirror below would.
    expect(last(scene, ["turn", "turn", "mirror"])).toEqual(lies(2, true));
  });

  test("refuses a tap on a picture, and says why on the line it keeps under the panel", () => {
    const l = flatLayout(scene, PANEL);
    expect(refusesTap(scene, l)).toBe(true);
    const box = targets(scene, l).find((t) => t.id === "option-c")?.box;
    if (box === undefined) throw new Error("no picture");
    const tapped = tap(scene, l, middle(box), middle(box), null);
    expect(tapped?.move).toEqual({ option: "c" });
    const played = kind.play(scene, kind.start(scene), tapped?.move as Move, {
      version: 0,
      seed: "0",
    });
    expect(played).toEqual({ ok: false, reason: "no-tap" });
    expect(flatTapRefused(tapped ?? {}, "no-tap")).toBe(true);
    expect(flatTapSaid(tapped ?? { arrow: null }, "", "no-tap", lang === "" ? "en" : "ru")).toBe(
      lang === ""
        ? "The options are pictures: they take no tap."
        : "Варианты — картинки: их не нажимают.",
    );
    // The riddle's pictures take a tap, so its card refuses nothing and keeps no line.
    const riddle = named(`mirror-and-turn-2-riddle${lang}`);
    expect(refusesTap(riddle, flatLayout(riddle, PANEL))).toBe(false);
  });
});

describe("the riddle and the box", () => {
  test("take a guess by a tap, and none once the program crosses the pictures out", () => {
    for (const lang of ["", "-ru"]) {
      const riddle = named(`mirror-and-turn-2-riddle${lang}`);
      expect(last(riddle, ["option-a"])).toMatchObject({ option: "a" });
      const box = named(`mirror-and-turn-2-box${lang}`);
      expect(() => taps(box, ["option-b"])).toThrow("no-tap");
      expect(last(box, ["mirror"])).toMatchObject({ card: { turn: 0, mirrored: true } });
    }
  });
});

describe("the fork, a turn back", () => {
  const scene = named("mirror-and-turn-2-fork");
  const dot = (quarters: number) => {
    const l = flatLayout(scene, PANEL);
    const state = stateAfter(scene, { card: { turn: "clockwise", quarters } });
    const box = flatParts(scene, state, l, "en").find((p) => p.id === "sign-1")?.box;
    const at = middle(box ?? { x: 0, y: 0, width: 0, height: 0 });
    return [(at.x - l.sheet.x) / l.sheet.width, (at.y - l.sheet.y) / l.sheet.height].map(
      (share) => Math.round(share * 100) / 100,
    );
  };

  test("takes the dot of the top to the right, the bottom and the left by its three options", () => {
    expect([dot(1), dot(2), dot(3)]).toEqual([
      [1, 0.5],
      [0.5, 1],
      [0, 0.5],
    ]);
  });

  test("ends at the card of C, whose picture its next step asks for", () => {
    expect(kind.asks?.(scene)).toMatchObject({ key: "parts", parts: ["option-c"] });
    const l = flatLayout(scene, PANEL);
    const c = flatParts(scene, kind.start(scene), l, "en").find((p) => p.id === "option-c");
    expect(c?.label).toBe("C, blue top right, red bottom left, green dot middle left");
  });
});

describe("the tasks solved alone", () => {
  test("turn the card cut along its diagonal three times to the picture of a quarter back", () => {
    const scene = named("mirror-and-turn-cells-quarter-back");
    const l = flatLayout(scene, PANEL);
    const label = (state: State, id: string, lang: "en" | "ru" = "en") =>
      flatParts(scene, state, l, lang).find((p) => p.id === id)?.label;
    const start = kind.start(scene);
    expect(label(start, "A1")).toBe("green square");
    expect(label(start, "A2")).toBe("green at the top and left");
    expect(label(start, "A2", "ru")).toBe("зелёная четверть сверху и слева");
    const back = last(scene, ["turn", "turn", "turn"]);
    expect(back).toMatchObject({ card: { turn: 3, mirrored: false } });
    // The square that stood at the top right lies at the top left, its half at the left and the bottom.
    expect(label(back, "A2")).toBe("green at the bottom and left");
    const triangles = flatShown(scene, back, l).card.figures.filter((f) =>
      f.look.startsWith("flat-quarter"),
    );
    expect(triangles).toHaveLength(4);
  });

  test("lay the clear card turned over: its blue changes sides and covers the red it meets", () => {
    const scene = named("mirror-and-turn-cells-clear-card-page");
    const l = flatLayout(scene, PANEL);
    const seen = (state: State) =>
      flatParts(scene, state, l, "en")
        .slice(0, 6)
        .map((p) => p.label);
    const [red, blue, empty] = ["red tile", "blue tile", "empty"];
    expect(seen(kind.start(scene))).toEqual([empty, empty, red, empty, red, empty]);
    expect(seen(last(scene, ["card-2"]))).toEqual([empty, blue, blue, blue, red, empty]);
    expect(() => taps(scene, ["card-2", "option-c"])).toThrow("no-tap");
  });

  test("fold the tall sheet as the statement folds it, and open it as the answer's picture", () => {
    const scene = named("mirror-and-turn-cells-two-folds");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const opened = last(scene, ["h3", "v2", "A2"], width);
      expect(opened).toMatchObject({ paper: { punched: ["A2", "A3", "F2", "F3"] } });
    }
    // The lines folded the other way round come to the same sheet.
    expect(last(scene, ["v2", "h3", "A2"])).toEqual(last(scene, ["h3", "v2", "A2"]));
  });

  test("lie within their panel, every target 24 by 24, on a phone's panel no taller than its room", () => {
    const heights = Object.entries({
      "word-in-mirror": 236,
      "word-in-mirror-ru": 236,
      "quarter-back": 236,
      "clear-card-page": 360,
      "two-folds": 572,
    }).map(([slug, height]) => [`mirror-and-turn-cells-${slug}`, height] as const);
    for (const [file, height] of heights) {
      const scene = named(file);
      expect(flatLayout(scene, PANEL).height, file).toBe(height);
      for (const width of [PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const part of flatParts(scene, kind.start(scene), l, "en")) {
          expect(within(part.box, panel), `${file} ${part.id} at ${width}`).toBe(true);
        }
        for (const { id, box } of targets(scene, l, kind.start(scene))) {
          expect(Math.min(box.width, box.height), `${file} ${id}`).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });
});

test("every part of every scene seen flat says no more than a label holds, in both languages", {
  timeout: 60_000,
}, () => {
  for (const { file, scene } of flatVectors) {
    const l = flatLayout(scene, PANEL);
    for (const lang of ["en", "ru"] as const) {
      for (const part of flatParts(scene, kind.start(scene), l, lang)) {
        expect(part.label.length, `${file} ${part.id} ${lang}`).toBeLessThanOrEqual(LABEL);
      }
    }
  }
});
