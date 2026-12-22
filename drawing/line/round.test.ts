// What a ring draws of its own, worked out in Node: the sizes of its things and names, the places
// an unseen ring leaves out, the ring after its turn, the lines through its middle, the crosses,
// where a count starts and which way it goes, and the answer of each goal of a ring.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import type { RoundOptions } from "../../kinds/line/round.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import {
  beside,
  firstItem,
  isOmitted,
  type Layout,
  layout,
  type Point,
  pastOmitted,
} from "./layout.ts";
import { picture, placeLabel, stageParts } from "./picture.ts";
import { NAME_LINE, namedThing, thingsRing, unseenPitch } from "./ring.ts";
import { ORDER, roundAnswer, roundGoal, roundLaid, roundSaid, type Stroke } from "./round.ts";
import { moveParts, stageMarks } from "./showing.ts";
import { text } from "./text.ts";
import { boxFrames, boxOf } from "./told.ts";

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const vector = (name: string): Scene =>
  read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/round-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
const open = (scene: Scene, width = PAGE_WIDTH, state: State = line.start(scene)) => ({
  shown: picture(scene, state),
  l: layout(scene.line, width),
  goal: roundGoal(scene) as RoundOptions,
});
const answered = (scene: Scene, width?: number) => {
  const { shown, l, goal } = open(scene, width);
  return { ...roundAnswer(shown, l, goal), l };
};
const at = (l: Layout, place: number): Point =>
  l.spots.find((spot) => spot.number === place)?.at as Point;
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const lengthOf = ([a, b]: Stroke) => far(a, b);
const cross = (places: number, goal?: unknown, more: object = {}) =>
  read({
    line: { places, first: 1, closed: true, ...more },
    operations: { cross_out: {} },
    ...(goal === undefined ? {} : { goal }),
  });

describe("the first jump of grade 2's riddle", () => {
  const riddle = vector("2-riddle");

  test("goes clear of every number it passes, bowed on a phone and straight on an iPad", () => {
    for (const [width, form] of [
      [298, "Q"],
      [630, "L"],
    ] as const) {
      const { shown, l, goal } = open(riddle, width);
      const way = roundLaid(shown, l, goal).way;
      const drawn = way?.path ?? "";
      expect(drawn).toContain(form);
      const points = [...drawn.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({
        x: Number(x),
        y: Number(y),
      }));
      const [a, b, c = b] = points as [Point, Point, Point?];
      const by = form === "Q" ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const end = c as Point;
      for (let t = 0; t <= 1; t += 1 / 16) {
        const u = 1 - t;
        const on = {
          x: u * u * a.x + 2 * u * t * by.x + t * t * end.x,
          y: u * u * a.y + 2 * u * t * by.y + t * t * end.y,
        };
        for (const spot of l.spots) {
          expect(far(on, beside(spot, -l.numberOff)), `${width} ${spot.number}`).toBeGreaterThan(9);
        }
      }
    }
  });

  test("marks its start round the goat, off its number and off a name", () => {
    for (const width of [298, 630]) {
      const { shown, l, goal } = open(riddle, width);
      const start = roundLaid(shown, l, goal).start;
      expect(start?.at).toEqual(at(l, 6));
      expect(start?.r).toBeGreaterThan(l.thing / 2);
      expect(start?.r).toBeLessThan(l.numberOff - 5);
      const ball = open(vector("ball-passes-anticlockwise"), width);
      const named = roundLaid(ball.shown, ball.l, ball.goal).start;
      expect(named?.r).toBe(ball.l.thing / 2 + 1);
    }
  });
});

describe("a ring of things", () => {
  test("keeps every two neighbours' pictures and names apart, on a phone too", () => {
    for (const name of ["dance-ring-opposite-chen", "story-time-anticlockwise"]) {
      for (const width of [PHONE_WIDTH, PAGE_WIDTH]) {
        const l = layout(vector(name).line, width);
        const names = l.names as NonNullable<Layout["names"]>;
        l.spots.forEach(({ at: a }, i) => {
          const b = (l.spots[(i + 1) % l.spots.length] as { at: Point }).at;
          const beside = Math.abs(a.x - b.x) >= (l.thing + names.room) / 2;
          expect(beside || Math.abs(a.y - b.y) >= l.thing + NAME_LINE).toBe(true);
          expect(a.x - names.room / 2).toBeGreaterThanOrEqual(0);
          expect(a.x + names.room / 2).toBeLessThanOrEqual(width);
          expect(a.y + names.off).toBeLessThan(l.height);
        });
      }
    }
    // So many that no size keeps them apart: the least a picture is drawn at.
    expect(namedThing(40, 24)).toBe(16);
  });

  test("raised for a jumper keeps the room of a bare ring round it, its names under its pictures", () => {
    const four = { places: 4, first: 1, unseen: null, after: null };
    const raised = thingsRing(four, PAGE_WIDTH, true, true);
    const flat = thingsRing(four, PAGE_WIDTH, false, true);
    expect(raised.centre.y - raised.radius).toBeGreaterThan(flat.centre.y - flat.radius);
    expect(thingsRing(four, PAGE_WIDTH, false, false).names).toBeUndefined();
    expect(thingsRing(four, 0, false, false).radius).toBe(0);
  });
});

describe("an unseen ring", () => {
  const lake = vector("lake-boats-opposite-22");

  test("draws the places it shows alone, each with its number, as far apart as they lie", () => {
    const { l, shown } = open(lake);
    expect(l.labelled.flatMap((on, i) => (on ? [i + 1] : []))).toEqual([1, 22]);
    expect(l.spots.flatMap((spot, i) => (isOmitted(l, i) ? [] : [spot.number]))).toEqual([1, 22]);
    expect(l.pitch).toBeCloseTo(far(at(l, 1), at(l, 22)), 6);
    expect(unseenPitch({ unseen: [3], places: 30 }, 100)).toBe(200);
    const ids = stageParts(shown, l, "en").map((part) => part.id);
    expect(ids.slice(0, 3)).toEqual(["1", "22", "box"]);
  });

  test("takes the keys' cursor from one place shown to the next, either way round", () => {
    const { l } = open(lake);
    expect(firstItem(l)).toBe(0);
    expect(pastOmitted(l, 0, 1, "ArrowRight")).toBe(21);
    expect(pastOmitted(l, 21, 20, "ArrowLeft")).toBe(0);
    expect(pastOmitted(l, 21, 22, "ArrowRight")).toBe(0);
    expect(pastOmitted(l, 0, 29, "ArrowLeft")).toBe(21);
    // Home goes to the first place shown, End to the last.
    const wheel = open(vector("big-wheel-cabins-seven-and-25")).l;
    expect(firstItem(wheel)).toBe(6);
    expect(pastOmitted(wheel, 24, 0, "Home")).toBe(6);
    expect(pastOmitted(wheel, 6, 35, "End")).toBe(24);
    // A place shown beside the ring's first or last is left either way, and is Home's or End's.
    const near = (show: number[]) =>
      layout(
        read({
          line: { places: 30, first: 1, closed: true, unseen: { show } },
          operations: {},
        }).line,
        PAGE_WIDTH,
      );
    expect(pastOmitted(near([7, 29]), 28, 29, "ArrowRight")).toBe(6);
    expect(pastOmitted(near([2, 17]), 1, 0, "ArrowLeft")).toBe(16);
    expect(pastOmitted(near([2, 17]), 1, 0, "Home")).toBe(1);
    expect(pastOmitted(near([7, 29]), 28, 29, "End")).toBe(28);
  });

  test("draws a named child as large as the places it shows let it, not every place", () => {
    const { l } = open(
      read({
        line: {
          ...{ places: 30, first: 1, closed: true, unseen: { show: [1, 16] } },
          things: { ann: { picture: "girl", name: "Ann" }, bob: { picture: "boy", name: "Bob" } },
          holds: Array.from({ length: 30 }, (_, i) => (i === 0 ? "ann" : i === 15 ? "bob" : null)),
        },
        operations: {},
      }),
    );
    expect(l.thing).toBeGreaterThan(30);
  });

  test("lays no ring round an answer it does not draw, but frames its card", () => {
    const { rings, chord, numbers, l } = answered(lake);
    expect([rings, chord, numbers]).toEqual([[], undefined, []]);
    const { shown, goal } = open(lake);
    expect(goal.answer).toEqual({ place: 7 });
    expect(boxFrames(shown, l, boxOf(lake.line, 7))).toHaveLength(1);
  });
});

describe("a line through the middle", () => {
  test("stops short of the things and the numbers it joins", () => {
    const ring = open(vector("dance-ring-opposite-chen"));
    const [chord] = roundLaid(ring.shown, ring.l, ring.goal).chords as [Stroke];
    expect(lengthOf(chord)).toBeLessThan(2 * ring.l.radius - ring.l.thing);
    const wheel = open(vector("big-wheel-cabins-seven-and-25"));
    const [line] = roundLaid(wheel.shown, wheel.l, wheel.goal).chords as [Stroke];
    expect(far(line[0], at(wheel.l, 7))).toBeGreaterThan(wheel.l.numberOff);
  });

  test("is none on a ring too small for one", () => {
    const small = read({
      line: { places: 2, first: 1, closed: true, chords: [[1, 2]] },
      operations: {},
    });
    const { shown, l } = open(small, 60);
    expect(roundLaid(shown, l, undefined)).toEqual({ chords: [], crosses: [] });
  });
});

describe("the places crossed out", () => {
  test("have two strokes each over the thing, or over a bare place", () => {
    const farm = vector("farm-animals-every-third");
    const { shown, l } = open(farm, PAGE_WIDTH, { posts: [], chosen: null, out: [3, 6] });
    const { crosses } = roundLaid(shown, l, undefined);
    expect(crosses).toHaveLength(4);
    expect(lengthOf(crosses[0] as Stroke)).toBeCloseTo(0.88 * l.thing * Math.SQRT2, 6);
    expect(placeLabel(shown, 3, "ru")).toContain("зачёркнуто");
    expect(placeLabel(shown, 1, "en")).not.toContain("crossed out");
    expect(stageParts(shown, l, "en").find((part) => part.id === "6")?.look).toContain("out");
    const bare = open(cross(5), PAGE_WIDTH, { posts: [], out: [2] });
    expect(roundLaid(bare.shown, bare.l, undefined).crosses).toHaveLength(2);
    expect(moveParts(bare.shown, { move: { cross_out: { at: 2 } }, state: { posts: [] } })).toEqual(
      ["2"],
    );
  });
});

describe("where a count or a pass starts and its way", () => {
  const laidOf = (scene: Scene) => {
    const { shown, l, goal } = open(scene);
    return { ...roundLaid(shown, l, goal), l };
  };

  test("are the first place ringed, and an arrow round the middle or to where the first pass goes", () => {
    const counted = laidOf(vector("farm-animals-every-third"));
    expect(counted.start?.at).toEqual(at(counted.l, 1));
    expect(counted.way?.path).toMatch(/ 0 1 1 /);
    expect(laidOf(vector("story-time-anticlockwise")).way?.path).toMatch(/ 0 1 0 /);
    const passed = laidOf(vector("ball-passes-anticlockwise"));
    expect(passed.way?.path).toMatch(/^M \S+ \S+ L \S+ \S+$/);
    expect(passed.way?.head).toMatch(/Z$/);
  });

  test("are the way alone where the first pass goes to the next place, and none under a jumper", () => {
    const lands = (jump: object, step = 1) =>
      read({
        line: { places: 24, first: 1, closed: true },
        operations: jump,
        goal: { lands: { from: 1, step, jumps: 2 } },
      });
    expect(laidOf(lands({})).way?.path).toContain(" A ");
    expect(laidOf(lands({}, 9)).way?.path).toContain(" L ");
    const jumped = laidOf(lands({ jump: { from: 1, step: 1 } }));
    expect([jumped.start, jumped.way]).toEqual([undefined, undefined]);
  });
});

describe("the ring after its turn", () => {
  const plate = vector("fruit-plate-turned");

  test("stands beside the first where the stage is wide, and under it on a phone, all within", () => {
    for (const width of [PAGE_WIDTH, PHONE_WIDTH, 320]) {
      const { l, shown, goal } = open(plate, width);
      const after = l.after as NonNullable<Layout["after"]>;
      const wide = width >= 500;
      expect(after.centre.y === l.centre.y).toBe(wide);
      expect(after.centre.x === l.centre.x).toBe(!wide);
      expect(far(after.centre, l.centre)).toBeGreaterThan(2 * l.radius + l.thing);
      for (const { at: p } of after.spots) {
        expect(p.x - l.thing / 2).toBeGreaterThanOrEqual(0);
        expect(p.x + l.thing / 2).toBeLessThanOrEqual(width);
        expect(p.y + l.thing / 2).toBeLessThanOrEqual(l.height);
      }
      const laid = roundLaid(shown, l, goal).after;
      expect(laid?.things.map(({ held }) => held)).toEqual(["?", null, null, "pear", null, null]);
      expect(laid?.things[0]).not.toHaveProperty("number");
      const parts = stageParts(shown, l, "ru").filter(({ id }) => id.startsWith("after-"));
      expect(parts.map((part) => part.label)[1]).toBe("После поворота, место 2: не сказано");
      expect(parts.every(({ box }) => box.width >= 24 && box.height >= 24)).toBe(true);
    }
    expect(text("en").after(4, "a pear")).toBe("After the turn, place 4: a pear");
  });

  test("lays the thing the turn puts on the place asked, and takes a mark on its places", () => {
    const { thing, rings, l } = answered(plate);
    expect(thing).toMatchObject({ at: l.after?.spots[0]?.at, thing: { picture: "kiwi" } });
    expect(rings).toEqual([]);
    const { shown } = open(plate);
    expect(stageMarks(shown, l, [{ kind: "highlight", id: "after-4" }])).toEqual([
      { kind: "highlight", ring: { at: l.after?.spots[3]?.at, r: expect.any(Number) } },
    ]);
  });

  test("writes names and numbers as the first ring does", () => {
    const kid = (name: string) => ({ picture: "boy", name });
    const things = { a: kid("Ann"), b: kid("Bob"), c: kid("Cat") };
    const named = read({
      line: {
        ...{ places: 3, first: 1, closed: true, numbers: "front", things },
        ...{ holds: ["a", "b", "c"], box: ["a", "b", "c"], after: ["?", "a", null] },
      },
      operations: { choose: {} },
      goal: { turned: {} },
    });
    const { shown, l, goal } = open(named);
    const laid = roundLaid(shown, l, goal).after?.things ?? [];
    expect(laid.map((one) => one.name?.text)).toEqual([undefined, "Ann", undefined]);
    expect(laid.map((one) => one.number?.text)).toEqual(["1", "2", "3"]);
    expect(roundAnswer(shown, l, goal).thing?.name?.text).toBe("Cat");
  });
});

describe("the words of a ring for one who does not see it", () => {
  const said = (name: string, lang: "en" | "ru" = "en") => {
    const { shown, l, goal } = open(vector(name));
    return roundSaid(shown, l, goal, lang);
  };

  test("say what it draws beyond its places, and never the count the goal asks", () => {
    expect(said("big-wheel-cabins-seven-and-25")).toEqual([
      "A ring too long to draw: only these places are shown: 7, 25.",
      "A line joins places 7 and 25.",
    ]);
    expect(said("farm-animals-every-third")).toEqual(["The count starts on place 1, clockwise."]);
    expect(said("ball-passes-anticlockwise", "ru")).toEqual([
      "Счёт — с места 2, против часовой стрелки.",
      "Нарисованная стрелка показывает первый ход: с места 2 на место 7.",
    ]);
    // The jumper on the ring says its start itself.
    expect(said("rabbit-stones-three-hops")).toEqual([]);
  });

  test("name the place the first pass lands on where its arrow is drawn, and there alone", () => {
    const arrow = "The arrow drawn shows the first move: from place 6 to place 9.";
    for (const width of [298, 630]) {
      const { shown, l, goal } = open(vector("2-riddle"), width);
      expect(roundSaid(shown, l, goal, "en")).toEqual([
        "The count starts on place 6, clockwise.",
        arrow,
      ]);
    }
    // Next to the start there is no room for an arrow, nor on a ring too narrow to draw one, and a
    // place an unseen ring leaves out has none to go to: the picture shows the way alone.
    const lands = (step: number, places: number, more: object = {}, width = 298) => {
      const { shown, l, goal } = open(
        read({
          line: { places, first: 1, closed: true, ...more },
          operations: {},
          goal: { lands: { from: 1, step, jumps: 2 } },
        }),
        width,
      );
      const drawn = roundLaid(shown, l, goal).way?.path.includes(" A ") === false;
      const words = roundSaid(shown, l, goal, "en").some((line) =>
        line.startsWith("The arrow drawn"),
      );
      expect(words).toBe(drawn);
      return words;
    };
    expect(lands(4, 12)).toBe(true);
    expect(lands(1, 30)).toBe(false);
    expect(lands(4, 12, {}, 0)).toBe(false);
    expect(lands(4, 30, { unseen: { show: [1, 9] } })).toBe(false);
  });

  test("tell what the ring after its turn holds, the place asked too", () => {
    const [beside, asked, pear, ...more] = said("fruit-plate-turned");
    expect(beside).toBe("Beside it stands the same ring after a turn.");
    expect(asked).toMatch(/^After the turn, place 1: /);
    expect(pear).toMatch(/^After the turn, place 4: .*pear/i);
    expect(more).toEqual([]);
  });
});

describe("the answer of a ring", () => {
  const goal = (scene: Scene): RoundOptions | string => roundGoal(scene);

  test("is of a ring's goal alone", () => {
    expect(goal(cross(5))).toBe("no-goal");
    const posts = {
      line: { places: 5 },
      operations: { post: {} },
      goal: { counters: { max: "posts" } },
    };
    expect(goal(read(posts))).toBe("no-rule");
  });

  test("rings the place and joins it to the opposite one", () => {
    const { rings, chord, l } = answered(vector("twelve-seats-opposite-nine"));
    expect(rings).toEqual([{ at: at(l, 3), r: expect.any(Number) }]);
    expect(chord).toBeDefined();
  });

  test("numbers who left in order, the last left with none, and outside a bare ring", () => {
    const { numbers, rings, l } = answered(vector("farm-animals-every-third"));
    expect(numbers.map((number) => number.text)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(rings).toHaveLength(1);
    expect(far(numbers[0]?.at as Point, at(l, 3))).toBeCloseTo(l.thing / Math.SQRT2, 6);
    const bare = answered(vector("twelve-crossed"));
    for (const number of bare.numbers) {
      expect(far(number.at, bare.l.centre)).toBeCloseTo(bare.l.radius + ORDER + 4, 6);
    }
  });

  test("numbers no place a pass comes to again, nor one not drawn", () => {
    const again = read({
      line: { places: 4, first: 1, closed: true },
      operations: {},
      goal: { lands: { from: 1, step: 2, jumps: 3 } },
    });
    expect(answered(again).numbers).toEqual([]);
    const hidden = read({
      line: { places: 12, first: 1, closed: true, unseen: { show: [1, 5] } },
      operations: {},
      goal: { lands: { from: 1, step: 2, jumps: 3 } },
    });
    expect(answered(hidden).numbers.map(({ text: n }) => n)).toEqual(["2"]);
  });
});
