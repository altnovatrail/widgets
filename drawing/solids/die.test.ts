// The dice of solids: a die in view drawn in depth 90 across on a phone and 140 on an iPad, its
// three faces in sight with their dots skewed with each face; a die seen from above alone, its top a
// square; a flat face of 44 with "?" or its dots, its caption under it; a supposition's dots faded
// on the flat face, rung with the faces in sight that break it as the fork asks — 3 and 6 on the
// top, 1 on none —; the solver's answer on a flat face of "?"; the dice and their flat faces in
// lines within the width; on every scene vector of dice.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/solids/kind.ts";
import { bounds } from "../line/shapes.ts";
import { DOT, dieEdge, dot, faceMap, layDice, layDie, layFlat, outset, ringOff } from "./die.ts";
import { SIZES } from "./sizes.ts";
import { named, SHEET, vectors, within } from "./vectors.fixture.ts";

const phone = SIZES.phone;
const origin = { x: 10, y: 20 };
const box = (f: Parameters<typeof bounds>[0]) => {
  const b = bounds(f);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};
const state = (supposed: State["supposed"] = null): State => ({
  painted: {},
  chosen: null,
  eye: null,
  supposed,
});

describe("a die", () => {
  const fork = named("solids-dice-fork");
  const die = fork.dice[0];
  if (die === undefined) throw new Error("no die");

  test("in view is 90 across on a phone and 140 on an iPad, its top, front and right in sight", () => {
    expect(dieEdge(phone)).toBe(60);
    const laid = layDie(die, phone, origin, "en");
    expect(laid.shape).toEqual({ x: 10, y: 20, width: 90, height: 90 });
    expect(laid.faces.map((f) => [f.id, f.dots])).toEqual([
      ["die-top", 6],
      ["die-front", 4],
      ["die-right", 5],
    ]);
    const front = laid.faces[1];
    expect(front?.box).toEqual({ x: 10, y: 50, width: 60, height: 60 });
    for (const f of laid.faces) {
      expect(f.outline).toHaveLength(4);
      expect(within({ ...f.middle, width: 0, height: 0 }, f.box)).toBe(true);
      expect(within(f.box, laid.shape)).toBe(true);
    }
    expect(laid.figures.filter((f) => f.look === "die-dot")).toHaveLength(15);
    expect(laid.label).toBe("Die");
    expect(laid.faces[0]?.label).toBe("Top face, 6 dots");
    const ipad = layDie(die, SIZES.ipad, origin, "ru");
    expect(ipad.shape.width).toBeCloseTo(140, 5);
    expect(ipad.faces[2]?.label).toBe("Правая грань, 5 точек");
  });

  test("lays its dots on each face as a die has them, skewed with the face", () => {
    const laid = layDie(die, phone, origin, "en");
    const top = laid.faces[0];
    if (top === undefined) throw new Error("no top");
    const map = faceMap(top.outline);
    expect(map(0, 0)).toEqual(top.outline[0]);
    expect(map(100, 0)).toEqual(top.outline[1]);
    expect(map(0, 100)).toEqual(top.outline[3]);
    // A dot of the front is a circle of 9 hundredths of the edge; of the top, as wide and half as high.
    const front = box(dot("die-dot", faceMap(laid.faces[1]?.outline ?? []), 50, 50));
    expect(front.width).toBeCloseTo((2 * DOT * 60) / 100, 0);
    expect(front.height).toBeCloseTo((2 * DOT * 60) / 100, 0);
    const onTop = box(dot("die-dot", map, 50, 50));
    expect(onTop.height).toBeCloseTo(front.height / 2, 0);
    for (const f of laid.figures) expect(within(box(f), laid.shape, 0.5)).toBe(true);
  });

  test("seen from above alone is its top, a square of its edge, its caption under it", () => {
    const two = named("cubes-and-dice-two-dice-on-top");
    const a = two.dice[0];
    if (a === undefined) throw new Error("no die");
    const laid = layDie({ ...a, label: "A" }, phone, origin, "en");
    expect(laid.shape).toEqual({ x: 10, y: 20, width: 60, height: 60 });
    expect(laid.faces.map((f) => f.id)).toEqual([`${a.id}-top`]);
    expect(laid.label).toBe("Die A");
    expect(layDie(a, phone, origin, "ru").label).toBe("Кубик");
    expect(laid.figures.filter((f) => f.look === "caption")).toHaveLength(1);
    expect(laid.box.height).toBeGreaterThan(laid.shape.height);
  });
});

describe("a flat face", () => {
  test('is a square of 44 with "?", or its dots, its caption under it', () => {
    const cases = named("solids-dice-cases");
    const die = cases.dice[0];
    const [bottom, back] = cases.faces;
    if (die === undefined || bottom === undefined || back === undefined) throw new Error("no face");
    const asked = layFlat(bottom, die, null, phone, origin, "en");
    expect(asked).toMatchObject({
      id: "face-bottom",
      dots: null,
      supposed: null,
      label: "bottom: ?",
    });
    expect(asked.shape).toEqual({ x: 10, y: 20, width: 44, height: 44 });
    expect(asked.figures.map((f) => f.look)).toEqual(["flat-face", "flat-ask", "caption"]);
    const shown = layFlat(back, die, 3, phone, origin, "ru");
    // The back is across from the front of 2: 5 dots, which no supposition covers.
    expect(shown).toMatchObject({ dots: 5, supposed: null, label: "back: 5 точек" });
    expect(shown.figures.filter((f) => f.look === "die-dot")).toHaveLength(5);
    const supposed = layFlat(bottom, die, 3, phone, origin, "en");
    expect(supposed.label).toBe("bottom: ?, supposed 3 dots");
    expect(supposed.figures.filter((f) => f.look === "die-dot faded")).toHaveLength(3);
    expect(supposed.figures.some((f) => f.look === "flat-ask")).toBe(false);
  });

  test('lays the answer\'s dots in place of "?" and of dots supposed, never over dots laid', () => {
    const cases = named("solids-dice-cases");
    const die = cases.dice[0];
    const [bottom, back] = cases.faces;
    if (die === undefined || bottom === undefined || back === undefined) throw new Error("no face");
    for (const supposed of [null, 3]) {
      const answered = layFlat(bottom, die, supposed, phone, origin, "en", 4);
      expect(answered.figures.map((f) => f.look)).toEqual([
        "flat-face",
        ...Array.from({ length: 4 }, () => "die-dot answer"),
        "caption",
      ]);
      // The part says what the state holds, not what the tutor shows.
      expect(answered.supposed).toBe(supposed);
    }
    const laid = layFlat(back, die, null, phone, origin, "en", 4);
    expect(laid.figures.filter((f) => f.look === "die-dot")).toHaveLength(5);
    expect(laid.figures.some((f) => f.look === "die-dot answer")).toBe(false);
    const line = layDice(cases, state(), phone, 298, 8, "en", { bottom: 4 });
    const dots = line.flats.flatMap((f) => f.figures).filter((f) => f.look === "die-dot answer");
    expect(dots).toHaveLength(4);
    expect(layDice(cases, state(), phone, 298, 8, "en").flats).toEqual(
      layDice(cases, state(), phone, 298, 8, "en", {}).flats,
    );
  });

  test("takes no member every object has for the answer of a face named as it", () => {
    const cases = named("solids-dice-cases");
    const scene = {
      ...cases,
      faces: cases.faces.map((f) => (f.id === "bottom" ? { ...f, id: "constructor" } : f)),
    };
    const [flat] = layDice(scene, state(), phone, 298, 8, "en").flats;
    expect(flat?.figures.map((f) => f.look)).toEqual(["flat-face", "flat-ask", "caption"]);
  });

  test("lays no ring of a supposition on a face that shows the answer", () => {
    const fork = named("solids-dice-fork");
    const supposed = state({ face: "bottom", dots: 6 });
    const rings = (answer?: Record<string, number>) =>
      layDice(fork, supposed, phone, 298, 8, "en", answer).figures.filter((f) => f.look === "ring");
    expect(rings()).toHaveLength(2);
    expect(rings({ other: 1 })).toHaveLength(2);
    expect(rings({ bottom: 1 })).toEqual([]);
  });
});

describe("the dice in a line", () => {
  const fork = named("solids-dice-fork");

  test("stand the die and its flat face on one middle, centred in the width", () => {
    const laid = layDice(fork, state(), phone, SHEET, 30, "en");
    const die = laid.dice[0];
    const flat = laid.flats[0];
    if (die === undefined || flat === undefined) throw new Error("not laid");
    expect(die.shape.y + die.shape.height / 2).toBeCloseTo(flat.shape.y + flat.shape.height / 2, 5);
    expect(flat.box.x).toBeCloseTo(die.box.x + die.box.width + phone.diceGap, 5);
    expect(flat.shape.x + flat.shape.width / 2).toBeCloseTo(flat.box.x + flat.box.width / 2, 5);
    expect(laid.box.x).toBeCloseTo((SHEET - laid.box.width) / 2, 5);
    // The box keeps room for a ring on every side.
    const off = ringOff(phone);
    expect(laid.box.width).toBeCloseTo(die.box.width + 16 + flat.box.width + 2 * off, 5);
    expect(die.box.width).toBe(90);
    expect(laid.box.y).toBe(30);
    expect(die.shape.y).toBeCloseTo(30 + off, 5);
    expect(laid.box.height).toBeCloseTo(die.box.height + 2 * off, 5);
    expect(laid.figures).toEqual([]);
  });

  test("ring the flat face and the top where 3 or 6 is supposed on the bottom, nothing for 1", () => {
    for (const [dots, rings] of [
      [3, 2],
      [6, 2],
      [1, 0],
    ] as const) {
      const laid = layDice(fork, state({ face: "bottom", dots }), phone, SHEET, 0, "en");
      expect(laid.flats[0]?.supposed).toBe(dots);
      expect(laid.figures.filter((f) => f.look === "ring")).toHaveLength(rings);
    }
    const top = layDice(fork, state({ face: "bottom", dots: 3 }), phone, SHEET, 0, "en");
    const face = top.dice[0]?.faces[0];
    const ring = top.figures[1];
    if (face === undefined || ring === undefined) throw new Error("no ring");
    expect(within(face.box, box(ring))).toBe(true);
    expect(outset(face.outline, 0)).toEqual(face.outline);
    // The flat face's caption keeps clear of its ring.
    const flatRing = box(top.figures[0] as Parameters<typeof bounds>[0]);
    const caption = top.flats[0]?.figures.find((f) => f.look === "caption");
    if (caption === undefined || caption.el !== "text") throw new Error("no caption");
    expect(caption.y - caption.size / 2).toBeGreaterThanOrEqual(flatRing.y + flatRing.height);
  });

  test("break where a figure would pass the width", () => {
    const narrow = layDice(fork, state(), phone, 100, 0, "en");
    const [die, flat] = [narrow.dice[0], narrow.flats[0]];
    expect((flat?.shape.y ?? 0) > (die?.shape.y ?? 0) + (die?.shape.height ?? 0)).toBe(true);
    expect(narrow.box.width).toBeCloseTo(90 + 2 * ringOff(phone), 5);
  });

  test("lay every scene vector's dice within the width, at a phone's size and an iPad's", {
    timeout: 60_000,
  }, () => {
    let laid = 0;
    for (const { scene } of vectors) {
      if (scene.dice.length === 0) continue;
      laid++;
      for (const [width, s] of [
        [SHEET, phone],
        [640, SIZES.ipad],
      ] as const) {
        const first = scene.faces.find((f) => !f.dots);
        const supposed = first === undefined ? null : { face: first.id, dots: 3 };
        const d = layDice(scene, state(supposed), s, width, 0, "en");
        for (const f of d.figures) expect(within(box(f), d.box, 0.5)).toBe(true);
        expect(d.box.x).toBeGreaterThanOrEqual(0);
        expect(d.box.x + d.box.width).toBeLessThanOrEqual(width);
        for (const one of [...d.dice, ...d.flats]) {
          expect(within(one.box, d.box)).toBe(true);
          for (const f of one.figures) expect(within(box(f), one.box, 0.5)).toBe(true);
        }
      }
    }
    expect(laid).toBeGreaterThanOrEqual(10);
  });
});
