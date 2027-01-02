// The panel of tiles at the sizes of the lesson on dominoes: on a phone's sheet of 306 a half of
// 28 and a tile of 56 by 28, a chain of six at halves of 24, 288 wide, the five tiles to choose apart in
// one line, dots 4 px across; on an iPad a half of 44. A chain end to end, a ring round its
// rectangle, a row apart or upright; the joints' frames; each half's figures; and what a state
// shows of the tiles — the tile laid or tried in the gap, the box's tile faded, the joints a try
// breaks — in the parts' labels and looks.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { things as cards } from "../../kinds/cards/index.ts";
import type { Scene, State } from "../../kinds/cards/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { acted, layout, partBoxes, ROOM, TARGET } from "./layout.ts";
import { chosenOf, panelParts, tapped, tilesShown } from "./showing.ts";
import {
  DOT,
  halfFigures,
  halfSide,
  isTiles,
  ringSides,
  ringSquares,
  split,
  TILE_SIZES,
} from "./tiles.ts";

/** The sheet of a phone of 390 CSS px, beside the tool bar. */
const SHEET = 306;

const folder = new URL("../../kinds/cards/vectors/", import.meta.url);
const read = (scene: unknown): Scene => {
  const r = cards.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const scene = (file: string): Scene =>
  read((JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown }).scene);

/** The scenes of every vector of tiles the kind takes. */
const tiled = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const r = cards.read(
      (JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown }).scene,
    );
    return r.ok && r.scene.groups.some(isTiles) ? [{ file, scene: r.scene }] : [];
  });

const chain = (n: number) =>
  read({
    groups: [
      {
        id: "chain",
        layout: "chain",
        cards: Array.from({ length: n }, (_, i) => ({
          id: `t${i + 1}`,
          tile: [i % 7, (i + 1) % 7],
        })),
      },
    ],
  });

const boxOf = (l: ReturnType<typeof layout>, id: string) => partBoxes(l).get(id) as Box;

describe("the phone", () => {
  test("lays the riddle at halves of 28, each tile 56 by 28, the snake of three 168 wide", () => {
    const l = layout(scene("lesson-dominoes-riddle.json"), SHEET);
    expect(l.half).toBe(28);
    for (const id of ["t1", "gap", "t3", "A", "B", "C"]) {
      expect([boxOf(l, id).width, boxOf(l, id).height], id).toEqual([56, 28]);
    }
    expect(boxOf(l, "t3").x + 56 - boxOf(l, "t1").x).toBe(168);
    expect(boxOf(l, "half:t1:1")).toMatchObject({ width: 28, height: 28 });
  });

  test("lays the five tiles to choose apart in one line within the panel's sides, at the largest half that fits", () => {
    const l = layout(scene("lesson-dominoes-key.json"), SHEET);
    // 5 × 56 and four gaps of 6 pass the 294 between the panel's sides: the halves take 27.
    expect(l.half).toBe(27);
    const options = ["A", "B", "C", "D", "E"].map((id) => boxOf(l, id));
    expect(new Set(options.map((b) => b.y)).size).toBe(1);
    expect((options[1]?.x ?? 0) - (options[0]?.x ?? 0)).toBe(54 + TILE_SIZES.phone.apart);
    expect((options[0]?.x ?? 0) - ROOM.phone.side).toBeGreaterThanOrEqual(0);
    expect((options[4]?.x ?? 0) + 54).toBeLessThanOrEqual(SHEET - ROOM.phone.side);
    // The snake lies end to end, its tiles touching.
    expect(boxOf(l, "gap").x).toBe(boxOf(l, "t1").x + 54);
  });

  test("lays a chain of six at halves of 24, 288 wide", () => {
    const l = layout(chain(6), SHEET);
    expect(l.half).toBe(24);
    expect(boxOf(l, "t6").x + 48 - boxOf(l, "t1").x).toBe(288);
    expect(halfSide(chain(6), SHEET - 2 * ROOM.phone.side, "phone")).toBe(24);
  });

  test("keeps a chain of six within a widget narrower than a phone's sheet, below 24", () => {
    const l = layout(chain(6), 290);
    expect(l.half).toBe(23);
    expect(boxOf(l, "t1").x).toBeGreaterThanOrEqual(0);
    expect(boxOf(l, "t6").x + 2 * l.half).toBeLessThanOrEqual(290);
  });

  test("shrinks nothing for a row too long for one line even at 24, which goes on in lines", () => {
    const s = read({
      groups: [
        {
          id: "chain",
          layout: "chain",
          cards: [
            { id: "a", tile: [1, 2] },
            { id: "b", tile: [2, 3] },
          ],
        },
        {
          id: "row",
          cards: Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, tile: [i, i] })),
        },
      ],
    });
    const l = layout(s, SHEET);
    expect(l.half).toBe(28);
    expect(new Set(["r0", "r5"].map((id) => boxOf(l, id).y)).size).toBe(2);
  });

  test("draws a die's dots 4 px across on a half of 28", () => {
    const dots = halfFigures(5, { x: 0, y: 0, width: 28, height: 28 });
    expect(dots).toHaveLength(5);
    for (const dot of dots) {
      expect(dot.el === "circle" && Math.round(2 * dot.r)).toBe(4);
    }
    expect(DOT).toBe(7);
  });

  test("gives every tile a tap acts on a finger's size, on every vector of tiles", {
    timeout: 60_000,
  }, () => {
    for (const width of [SHEET, PHONE_WIDTH, PAGE_WIDTH]) {
      for (const { file, scene: s } of tiled) {
        const l = layout(s, width);
        for (const id of acted(s)) {
          const b = boxOf(l, id);
          expect(b.width, `${file} at ${width}: ${id}`).toBeGreaterThanOrEqual(TARGET);
          expect(b.height, `${file} at ${width}: ${id}`).toBeGreaterThanOrEqual(TARGET);
          expect(b.x + b.width, `${file} at ${width}: ${id}`).toBeLessThanOrEqual(width);
        }
      }
    }
  });
});

describe("an iPad", () => {
  test("lays a half of 44", () => {
    const l = layout(scene("lesson-dominoes-key.json"), PAGE_WIDTH);
    expect(l.half).toBe(44);
    expect(boxOf(l, "C")).toMatchObject({ width: 88, height: 44 });
  });
});

describe("the joints", () => {
  test("frame each pair of neighbours on the edges that touch, a half high and 12 across", {
    timeout: 60_000,
  }, () => {
    for (const width of [SHEET, PHONE_WIDTH, PAGE_WIDTH]) {
      for (const { file, scene: s } of tiled) {
        const l = layout(s, width);
        for (const joint of l.joints) {
          const [, a, b] = joint.id.split(":") as [string, string, string];
          const first = boxOf(l, `half:${a}:2`);
          const second = boxOf(l, `half:${b}:1`);
          const across = Math.min(joint.box.width, joint.box.height);
          const along = Math.max(joint.box.width, joint.box.height);
          expect(across, `${file}: ${joint.id}`).toBe(12);
          expect(along, `${file}: ${joint.id}`).toBe(l.half);
          const mx = joint.box.x + joint.box.width / 2;
          const my = joint.box.y + joint.box.height / 2;
          const between = (p: number, q: number, r: number) => (p + q) / 2 === r;
          expect(
            between(first.x + first.width / 2, second.x + second.width / 2, mx) &&
              between(first.y + first.height / 2, second.y + second.height / 2, my),
            `${file}: ${joint.id}`,
          ).toBe(true);
        }
      }
    }
  });

  test("close a ring from its last tile to its first", () => {
    const l = layout(scene("dominoes-ring-closes.json"), SHEET);
    expect(l.joints.map((j) => j.id)).toEqual([
      "join:t1:t2",
      "join:t2:t3",
      "join:t3:t4",
      "join:t4:t1",
    ]);
  });
});

describe("a ring", () => {
  test("goes round a rectangle as square as its count allows, clockwise from the top left", () => {
    expect([3, 4, 5, 6].map((n) => ringSides(n))).toEqual([
      { across: 3, down: 2 },
      { across: 3, down: 3 },
      { across: 4, down: 3 },
      { across: 4, down: 4 },
    ]);
    for (const n of [3, 4, 5, 6]) {
      const squares = ringSquares(n);
      expect(squares).toHaveLength(2 * n);
      // Each square touches the next, the last the first.
      squares.forEach((p, i) => {
        const q = squares[(i + 1) % squares.length] as { x: number; y: number };
        expect(Math.abs(p.x - q.x) + Math.abs(p.y - q.y), `${n}: ${i}`).toBe(1);
      });
    }
  });

  test("lays its bottom side right to left, each tile's first half the one met first", () => {
    const l = layout(scene("dominoes-ring-closes.json"), SHEET);
    const first = boxOf(l, "half:t3:1");
    const second = boxOf(l, "half:t3:2");
    expect(first.y).toBe(second.y);
    expect(first.x).toBeGreaterThan(second.x);
    // The left side goes up.
    expect(boxOf(l, "half:t4:1").y).toBeGreaterThan(boxOf(l, "half:t4:2").y);
  });
});

describe("a row of tiles", () => {
  test("stands them up where it is upright, each half over the other", () => {
    const l = layout(scene("dominoes-four-upright-nineteen.json"), SHEET);
    const t = boxOf(l, "t1");
    expect(t.height).toBe(2 * t.width);
    expect(boxOf(l, "half:t1:2").y).toBe(t.y + t.width);
  });

  test("writes each tile's ID under it, and a chain's none", () => {
    const l = layout(scene("lesson-dominoes-key.json"), SHEET);
    const card = (id: string) => l.cards.find((c) => c.id === id);
    expect(card("C")?.lines.map((t) => t.text)).toEqual(["C"]);
    expect(card("C")?.lines[0]?.y).toBeGreaterThan(boxOf(l, "C").y + boxOf(l, "C").height);
    expect(card("gap")?.lines).toEqual([]);
  });
});

describe("a half's figures and the hairline across a tile", () => {
  const box = { x: 10, y: 20, width: 40, height: 40 };

  test("are none for a blank, a dashed square with its ? for a hidden half, puffs for a cloud", () => {
    expect(halfFigures(0, box)).toEqual([]);
    expect(halfFigures("?", box).map((d) => d.look)).toEqual(["ask-half", "ask"]);
    const cloud = halfFigures("cloud", box);
    expect(cloud.every((d) => d.look === "cloud")).toBe(true);
    for (const d of cloud) {
      if (d.el === "circle") {
        expect(d.cx - d.r).toBeGreaterThanOrEqual(box.x);
        expect(d.cx + d.r).toBeLessThanOrEqual(box.x + box.width);
      }
    }
  });

  test("goes across where the halves meet, upright or flat", () => {
    const a = { x: 0, y: 0, width: 28, height: 28 };
    expect(split([a, { ...a, x: 28 }])).toEqual({ from: { x: 28, y: 0 }, to: { x: 28, y: 28 } });
    expect(split([{ ...a, x: 28 }, a])).toEqual({ from: { x: 28, y: 0 }, to: { x: 28, y: 28 } });
    expect(split([a, { ...a, y: 28 }])).toEqual({ from: { x: 0, y: 28 }, to: { x: 28, y: 28 } });
    expect(split([{ ...a, y: 28 }, a])).toEqual({ from: { x: 0, y: 28 }, to: { x: 28, y: 28 } });
  });
});

describe("what a state shows of the tiles", () => {
  const key = scene("lesson-dominoes-key.json");
  const fork = scene("lesson-dominoes-fork.json");
  const l = layout(key, SHEET);
  const said = (s: Scene, state: State, gap?: string) =>
    new Map(
      panelParts(s, state, layout(s, SHEET), "en", gap).map((p) => [p.id, [p.label, p.look]]),
    );

  test("says each tile's and half's dots, a joint's neighbours, and the gap chosen", () => {
    const parts = said(key, { chosen: [] }, "gap");
    expect(parts.get("t1")).toEqual(["t1: 3 dots, 5 dots", ""]);
    expect(parts.get("gap")).toEqual(["gap: ?, ?", "chosen"]);
    expect(parts.get("half:t4:2")).toEqual(["1 dot", ""]);
    expect(parts.get("join:t1:gap")).toEqual(["joint t1, gap", ""]);
    expect(said(key, { chosen: [] }, undefined).get("gap")?.[1]).toBe("");
    const blank = read({ groups: [{ id: "g", cards: [{ id: "A", tile: [0, "cloud"] }] }] });
    expect(said(blank, { chosen: [] }).get("A")?.[0]).toBe("A: blank, cloud");
  });

  test("lays the box's tile in the gap, turned or not, and fades it in its own place", () => {
    const state: State = { chosen: [], laid: { gap: { card: "C", turned: true } } };
    const parts = said(key, state);
    expect(parts.get("gap")?.[0]).toBe("gap, C: 5 dots, 2 dots");
    expect(parts.get("half:gap:1")?.[0]).toBe("5 dots");
    expect(parts.get("C")).toEqual(["C: 2 dots, 5 dots", "faded"]);
    expect(tilesShown(key, state).faded).toEqual(new Set(["C"]));
    // Nothing the state holds moves a tile: the layout is the scene's alone.
    expect(boxOf(l, "gap")).toEqual(boxOf(layout(key, SHEET), "gap"));
  });

  test("tries a tile in the gap, faded, rings the joints it breaks and shows its option chosen", () => {
    const state: State = { chosen: [], tried: "A" };
    const parts = said(fork, state);
    expect(parts.get("gap")).toEqual(["gap, A: 3 dots, 1 dot", "tried"]);
    expect(parts.get("join:gap:t3")?.[1]).toBe("halves differ");
    expect(parts.get("join:t1:gap")?.[1]).toBe("");
    expect(chosenOf(fork, state)).toEqual(new Set(["try-a"]));
    expect(said(fork, { chosen: [], tried: "C" }).get("join:gap:t3")?.[1]).toBe("");
  });

  test("marks the parts a step's next tap acts on: the gap and the tile, the gap, the option", () => {
    const on = tapped(key);
    expect(on({ move: { place: { at: "gap", card: "C" } } })).toEqual(["gap", "C"]);
    expect(on({ move: { turn: { at: "gap" } } })).toEqual(["gap"]);
    expect(tapped(fork)({ move: { try: { card: "B" } } })).toEqual(["try-b"]);
  });

  test("says the halves in Russian", () => {
    const state: State = { chosen: [], laid: { gap: { card: "A", turned: false } } };
    const parts = new Map(panelParts(key, state, l, "ru").map((p) => [p.id, p.label]));
    expect(parts.get("gap")).toBe("gap, A: 3 точки, 2 точки");
    expect(parts.get("half:t4:2")).toBe("1 точка");
    expect(parts.get("half:t3:2")).toBe("6 точек");
    expect(parts.get("join:t3:t4")).toBe("стык t3, t4");
  });
});
