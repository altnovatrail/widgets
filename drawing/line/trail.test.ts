// The jumps drawn round a ring, worked out in Node: an arc and a number for each, the mark of the
// start round the thing there, the hops a state shows one after another, and the bar under the
// stage of a ring that needs none over it.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { HOP_MS, JUMPER, layout, perch } from "./layout.ts";
import { barUnder, picture, raised, stageParts } from "./picture.ts";
import { ORDER } from "./round.ts";
import { hopNow, hopsOf, startMark, trailLaid } from "./trail.ts";

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const vector = (name: string): Scene => {
  const file = new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url);
  return read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
};
const fork = vector("round-2-fork");
const open = (at: number, scene = fork, width = 298) => {
  const shown = picture(scene, { posts: [], at });
  return { shown, l: layout(scene.line, width, raised(shown)) };
};
/** A frog that hops two stones at a time round nine, and no jump of it drawn. */
const frog = read({
  line: { places: 9, first: 1, closed: true },
  operations: { jump: { from: 7, step: 2, back: true } },
});

describe("the jumps made", () => {
  test("are an arc each, outside the ring from place to place, its number inside the stage", () => {
    for (const width of [298, 630]) {
      const { shown, l } = open(4, fork, width);
      const made = trailLaid(shown, l);
      expect(made.map(({ text }) => text)).toEqual(["1", "2", "3", "4", "5"]);
      made.forEach(({ path, at }, i) => {
        const from = perch(l, (8 + i) % 10);
        expect(path.startsWith(`M ${from.x} ${from.y} Q `)).toBe(true);
        const out = Math.hypot(at.x - l.centre.x, at.y - l.centre.y);
        expect(out - ORDER).toBeGreaterThan(l.radius + l.thing / 2);
        for (const [v, most] of [
          [at.x, l.width],
          [at.y, l.height],
        ] as const) {
          expect(v - ORDER).toBeGreaterThan(0);
          expect(v + ORDER).toBeLessThan(most);
        }
      });
    }
  });

  test("leave out those the jumper has yet to land, and are none where the scene draws none", () => {
    const { shown, l } = open(4);
    expect(trailLaid(shown, l, 3)).toHaveLength(2);
    expect(trailLaid(shown, l, 9)).toEqual([]);
    expect(trailLaid(open(9).shown, l)).toEqual([]);
    const plain = open(9, frog);
    expect(trailLaid(plain.shown, plain.l)).toEqual([]);
  });

  test("are said with the jumper, in both languages", () => {
    const { shown, l } = open(4);
    const label = (lang: "en" | "ru") =>
      stageParts(shown, l, lang).find(({ id }) => id === "jumper")?.label;
    expect(label("en")).toBe("The jumper, on place 4, jumps made: 5");
    expect(label("ru")).toBe("Прыгун на месте 4, прыжков: 5");
  });
});

describe("a jumper's start", () => {
  test("is marked round the thing on its place, clear of the place's number, small on a bare one", () => {
    const { shown, l } = open(3);
    const mark = startMark(shown, l);
    expect(mark.at).toEqual(l.spots[8]?.at);
    expect(mark.r).toBeGreaterThan(l.thing / 2);
    expect(mark.r).toBeLessThan(l.numberOff - 5);
    // The jumper stands outside the mark's thing.
    expect(JUMPER.lift + l.out).toBeGreaterThan(l.thing / 2);
    const bare = open(7, frog);
    expect(startMark(bare.shown, bare.l).r).toBe(7);
  });
});

describe("the hops of a new state", () => {
  test("are those of its move: one, from where the jumper stood, or several in a row", () => {
    const at4 = open(4).shown;
    expect(hopsOf(at4, 3, { jump: "forward" }, false)).toEqual([2, 3]);
    expect(hopsOf(at4, 9, { jump: { times: 5 } }, false)).toEqual([8, 9, 0, 1, 2, 3]);
    expect(hopsOf(open(9, frog).shown, 2, { jump: "back" }, false)).toEqual([1, 8]);
  });

  test("are every jump made where an option of a fork lays it, whatever stood before", () => {
    expect(hopsOf(open(10).shown, 3, undefined, true)).toEqual([8, 9]);
    expect(hopsOf(open(4).shown, 10, undefined, true)).toEqual([8, 9, 0, 1, 2, 3]);
  });

  test("are none of an undo, another move, no jumper or a jump that goes nowhere", () => {
    const at4 = open(4).shown;
    expect(hopsOf(at4, 3, undefined, false)).toEqual([]);
    expect(hopsOf(at4, 3, { choose: "n4" }, false)).toEqual([]);
    expect(hopsOf(at4, 4, { jump: "forward" }, false)).toEqual([]);
    expect(hopsOf(at4, undefined, { jump: "forward" }, false)).toEqual([]);
    const riddle = vector("round-2-riddle");
    expect(hopsOf(picture(riddle, line.start(riddle)), 3, undefined, true)).toEqual([]);
  });

  test("run one after another, each its own time", () => {
    const path = [8, 9, 0];
    expect(hopNow(path, 0)).toEqual({ hop: 0, share: 0 });
    expect(hopNow(path, HOP_MS * 1.5)).toEqual({ hop: 1, share: 0.5 });
    expect(hopNow(path, HOP_MS * 2)).toBeUndefined();
    expect(hopNow(path, -5)?.hop).toBe(0);
  });
});

describe("the bar", () => {
  test("lies under a line only looked at or chosen from and a ring with its jumps drawn, and over any other", () => {
    const under = (name: string) => {
      const scene = vector(name);
      return barUnder(picture(scene, line.start(scene)));
    };
    for (const name of ["2-riddle", "2-key", "2-fork", "big-wheel-cabins-seven-and-25"]) {
      expect(under(`round-${name}`), name).toBe(true);
    }
    // A row whose only move is the choice, one that plays nothing and a queue looked at.
    for (const name of ["ordering-2-riddle", "alternation-2-key", "ordering-fork-answer"]) {
      expect(under(name), name).toBe(true);
    }
    for (const name of ["ring-jump", "round-kite-game-fifth-to-go", "line-lesson-posts-key"]) {
      expect(under(name), name).toBe(false);
    }
  });
});
