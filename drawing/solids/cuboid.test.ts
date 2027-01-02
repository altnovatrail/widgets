// A closed box and its faces laid flat: the pair in sight at one scale with the box, the line over
// it straight from corner to corner and, on the box, bent at the fold; what each pair writes and
// when; a way a fork supposes; the panel kept on every width, in both languages and on boxes of odd
// proportions; what a tap plays; and the panel of a task the host plays, with no room for what is
// not there.
import { describe, expect, test } from "vitest";
import { type Cuboid, detours, layings } from "../../kinds/solids/cuboid.ts";
import type { Move } from "../../kinds/solids/kind.ts";
import { overlap } from "../boxes.fixture.ts";
import { usual } from "../cards/task.ts";
import type { Box } from "../frame.ts";
import { answerShown, type Showing } from "./answer.ts";
import { layButtons } from "./buttons.ts";
import { layCuboid } from "./cuboid.ts";
import { tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { panelAfter } from "./modes.fixture.ts";
import type { Figure } from "./net.ts";
import { SIZES } from "./sizes.ts";
import { boundsOf, named, within } from "./vectors.fixture.ts";

const key = "views-6-key";
const fork = "views-6-fork";
const laid: Move[] = [{ flat: "front-top" }, { way: true }];
const all: Move[] = [...laid, { flat: "front-right" }, { flat: "left-top" }];
// A word's box by the usual width of its letters, as the panel breaks its lines by it.
const boxOf = (f: Figure): Box => {
  if (f.el !== "text") return boundsOf(f);
  const width = usual(f.text) * f.size;
  return { x: f.x - width / 2, y: f.y - f.size / 2, width, height: f.size };
};
const plain = (text: string) => text.replaceAll("\u00a0", " ");

describe("a closed box", () => {
  test("stands with its three lengths, and asks for two faces laid flat", () => {
    const { part, words } = panelAfter(key);
    expect(plain(part("cuboid").label)).toBe("Box: 6 cm long, 5 cm wide, 3 cm high");
    expect(part("cuboid").look).toBe("");
    expect(words.map(plain)).toEqual(expect.arrayContaining(["6 cm", "5 cm", "3 cm"]));
    expect(words.join(" ")).toContain("Lay two faces flat");
    // No number of a way is told before its faces lie flat.
    for (const laying of layings) expect(part(`sides-${laying}`).look).toBe("");
    expect(words.filter((w) => w === "?")).toHaveLength(3);
  });

  test("lays two faces flat at its own scale, the top over the front", () => {
    const { part, now, looks } = panelAfter(key, [{ flat: "front-top" }]);
    const [front] = now.figures.filter((f) => f.look === "cuboid-face front").map(boundsOf);
    const [flat] = now.figures.filter((f) => f.look === "cuboid-flat front").map(boundsOf);
    const [top] = now.figures.filter((f) => f.look === "cuboid-flat top").map(boundsOf);
    expect(flat?.width).toBeCloseTo(front?.width as number, 0);
    expect(flat?.height).toBeCloseTo(front?.height as number, 0);
    expect((top?.y as number) + (top?.height as number)).toBeCloseTo(flat?.y as number);
    expect(part("flat").box.height / part("flat").box.width).toBeCloseTo((3 + 5) / 6);
    expect(looks("way")).toBe(0);
    expect(part("flat").look).toBe("");
    expect(part("sides-front-top").look).toBe("6 and 8");
    expect(part("squares-front-top").look).toBe("");
  });

  test("draws the line straight on the flat faces and bent at the fold on the box", () => {
    const { part, looks, now } = panelAfter(key, laid);
    expect(part("flat").look).toBe("straight line");
    expect(part("squares-front-top").look).toBe("36 + 64 = 100");
    // One piece on the flat faces; on the box two and the joint.
    expect(looks("way")).toBe(1 + 2 + 1);
    const straight = now.figures
      .filter((f) => f.look === "way")
      .map(boundsOf)
      .at(-1);
    const flat = part("flat").box;
    expect(straight?.width).toBeCloseTo(flat.width, -1);
    expect(straight?.height).toBeCloseTo(flat.height, -1);
  });

  test("keeps the numbers of each pair once laid, and shows the left face through the box", () => {
    const { part, looks } = panelAfter(key, all);
    expect(layings.map((l) => part(`sides-${l}`).look)).toEqual(["6 and 8", "11 and 3", "9 and 5"]);
    expect(layings.map((l) => part(`squares-${l}`).look)).toEqual([
      "36 + 64 = 100",
      "121 + 9 = 130",
      "81 + 25 = 106",
    ]);
    expect(part("flat-left-top").look).toBe("laid flat, on the picture");
    expect(part("flat-front-top").look).toBe("laid flat");
    // The box's left face and the small one of the pair's own cell.
    expect(looks("cuboid-through")).toBe(2);
    expect(panelAfter(key, laid).looks("cuboid-through")).toBe(1);
  });

  test("is drawn alone where nothing is laid flat", () => {
    const { now, looks } = panelAfter("views-6-riddle");
    expect(now.parts.map((p) => p.id).filter((id) => !id.startsWith("box"))).toEqual(["cuboid"]);
    expect(looks("pair")).toBe(0);
  });
});

describe("a way a fork supposes", () => {
  test("is drawn on the box, with the whole number of its straight piece", () => {
    const words = (along: (typeof detours)[number]) => {
      const { part, words: on } = panelAfter(fork, [{ suppose: { along } }]);
      return [part("cuboid").look, on.includes("17")];
    };
    expect(words("edges")).toEqual(["a way along the edges", false]);
    // The front of 15 by 8 has the diagonal 17; the other two faces have no whole one.
    expect(words("front")).toEqual(["a way over the front and along an edge", true]);
    expect(words("top")).toEqual(["a way along an edge and over the top", false]);
    expect(words("right")).toEqual(["a way along an edge and over the right", false]);
  });

  test("lays the pair it names flat with its numbers, in place of the state's own", () => {
    const { part } = panelAfter(fork, [{ flat: "left-top" }, { suppose: { along: "front-top" } }]);
    expect(part("flat").label).toBe("Laid flat: the front and the top");
    expect(part("squares-front-top").look).toBe("225 + 400 = 625");
    expect(part("squares-left-top").look).toBe("");
  });
});

describe("the panel", () => {
  // The brief's sheet, its edge, the test host's narrowest and an iPad.
  for (const width of [280, 288, 298, 712]) {
    test(`at ${width}: every figure of every state lies in it, no words on others`, () => {
      const states: Move[][] = [[], laid, all, [...laid, { flat: "front-right" }]];
      const odd = [
        [15, 1, 1],
        [1, 15, 1],
        [1, 1, 15],
        [15, 15, 1],
        [15, 1, 15],
        [1, 15, 15],
        [15, 15, 15],
        [15, 12, 8],
      ].map((size) => ({
        cuboid: { size, flat: true, unit: "cm" },
        suppose: true,
        box: [{ number: 25 }, { number: 29 }],
      }));
      for (const lang of ["en", "ru"] as const) {
        for (const scene of [key, fork, "views-6-box", ...odd]) {
          const supposed: Move[][] =
            typeof scene === "string" && scene !== fork
              ? []
              : [...detours, ...layings].map((along) => [{ suppose: { along } }]);
          for (const moves of [...states, ...supposed]) {
            const { now, l } = panelAfter(scene, moves, { width, lang });
            const what = `${lang} ${JSON.stringify(scene)} ${JSON.stringify(moves)}`;
            const panel = { x: 0, y: 0, width, height: l.height };
            for (const f of now.figures)
              expect(within(boxOf(f), panel, 1), `${what} ${f.look}`).toBe(true);
            const texts = now.figures.flatMap((f) =>
              f.el === "text" && f.look !== "way-words" ? [{ f, box: boxOf(f) }] : [],
            );
            for (const [i, a] of texts.entries()) {
              for (const b of texts.slice(i + 1)) {
                const met = overlap(a.box, b.box);
                expect(met, `${what} ${a.f.text} ${b.f.text}`).toBe(false);
              }
            }
          }
        }
      }
    });
  }

  test("has no room for pairs and the button on a task the host plays", () => {
    const box = named(key).cuboid as Cuboid;
    const at = { x: 0, y: 0 };
    const state = { opened: [], shown: null, way: false, supposed: null };
    const s = SIZES.phone;
    const own = layCuboid(box, state, s, 288, at, "en");
    const hosted = layCuboid(box, state, s, 288, at, "en", { hidden: [], hosted: true });
    expect(hosted.pairs).toEqual([]);
    expect(hosted.parts.map((p) => p.id)).toEqual(["cuboid"]);
    expect(hosted.box.height).toBeLessThan(own.box.height);
  });
});

describe("a tap", () => {
  const press = (moves: Move[]) => {
    const { l, state } = panelAfter(key, moves);
    const scene = named(key);
    return new Map(
      targets(scene, l, state).map((t) => [t.id, tapOn(scene, t, null).move] as const),
    );
  };

  test("on a pair lays it flat, on the button draws the line, dead until a pair lies flat", () => {
    const none = press([]);
    expect(layings.map((l) => none.get(`flat-${l}`))).toEqual(layings.map((flat) => ({ flat })));
    const scene = named(key);
    const on = (moves: Move[]) => {
      const { l, state } = panelAfter(key, moves);
      return layButtons(scene, state, l.buttons, "en").map((b) => [b.id, b.on, b.label]);
    };
    expect(on([])).toEqual([["way", false, "Straight over the edge"]]);
    expect(on([{ flat: "front-top" }])).toEqual([["way", true, "Straight over the edge"]]);
    expect(on(laid)).toEqual([["way", true, "Take the line away"]]);
    expect(press([{ flat: "front-top" }]).get("way")).toEqual({ way: true });
  });

  test("finds no pair a step hides", () => {
    const scene = named(key);
    const l = layout(scene, 288, "en", ["flat-front-top"]);
    const ids = targets(scene, l).map((t) => t.id);
    expect(ids).not.toContain("flat-front-top");
    expect(ids).toContain("flat-left-top");
  });
});

describe("the answer", () => {
  test("outlines the pair the shortest way goes over, with its card, or the pairs to lay flat", () => {
    const made = (name: string) => answerShown(named(name)) as Showing;
    expect(made(key)).toMatchObject({ things: ["box-10"], makers: ["flat-front-top"] });
    expect(made("views-6-key-others").makers).toEqual([...layings.map((l) => `flat-${l}`), "way"]);
    expect(made("views-6-riddle")).toMatchObject({ things: ["box-5"], makers: [] });
  });
});
